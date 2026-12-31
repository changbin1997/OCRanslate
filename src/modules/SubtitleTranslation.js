/**
 * @file 字幕分句翻译模块
 * @description 把多句字幕合并成一次请求，通过分隔符在译文中还原每句译文。
 * 该模块不依赖 Electron / Node 专有 API，可在渲染进程和测试脚本中直接使用。
 */

/**
 * 分隔符候选列表，按顺序尝试
 * - name：分隔符名称，用于区分和日志展示
 * - wrap：根据字幕序号生成成对分隔符
 * - markerRe：匹配译文中的分隔符，容忍接口插入空格或丢失少量括号
 * @type {Array<{name: string, wrap: function(number): string, markerRe: function(): RegExp}>}
 */
const DELIMITERS = [
  {
    name: '<<<S0>>>',
    wrap: index => `<<<S${index}>>>`,
    markerRe: () => /<(?:\s*<){0,2}\s*S(\d+)\s*>(?:\s*>){0,2}/gi
  },
  {
    name: '[[[SEG_0]]]',
    wrap: index => `[[[SEG_${index}]]]`,
    markerRe: () => /\[(?:\s*\[){0,4}\s*SEG_?(\d+)\s*\](?:\s*\]){0,4}/gi
  },
  {
    name: '##SEG0##',
    wrap: index => `##SEG${index}##`,
    markerRe: () => /#(?:\s*#){0,1}\s*SEG\s*(\d+)\s*#(?:\s*#){0,1}/gi
  }
];

/** @type {number} 每次请求最多合并的字幕条数 */
const MAX_BATCH_COUNT = 30;
/** @type {number} 每次请求最多提交的字符数（包含分隔符，所有字符都计数） */
const MAX_BATCH_CHARS = 3000;
/** @type {number} 失败后最多重试的次数（首次请求之外） */
const MAX_RETRIES = 5;
/** @type {number} 两次请求之间的最小间隔（毫秒），保证 QPS 不超过 1 */
const MIN_REQUEST_INTERVAL = 1100;
/** @type {number} Hy-MT3 字幕翻译使用的上下文大小 */
const HYMT3_CONTEXT_SIZE = 8192;
/** @type {number} Hy-MT3 字幕翻译生成时使用的最大输出 token 数 */
const HYMT3_MAX_TOKENS = 4096;

/**
 * 字幕分批翻译器
 * 按批串行提交翻译请求，负责合并字幕、限速、重试、分隔符还原以及暂停/继续时的位置保存。
 * @class SubtitleTranslation
 */
module.exports = class SubtitleTranslation {
  /**
   * 统计字符串字符数（按 Unicode 字符计数，中英文、空格、符号都算一个字符）
   * @param {string} str 要统计的字符串
   * @returns {number} 字符数
   */
  static charLength(str) {
    return Array.from(String(str)).length;
  }

  /**
   * 规范化字幕内容：把多行内容合并为单行，避免换行影响翻译接口和分隔符解析
   * @param {string} content 字幕内容
   * @returns {string} 规范化后的内容
   */
  static normalizeContent(content) {
    return String(content === undefined || content === null ? '' : content)
      .replace(/\s*\r?\n\s*/g, ' ')
      .trim();
  }

  /**
   * 创建字幕翻译任务
   * @param {Object} config 配置对象
   * @param {Array<{num: number, time: string, content: string}>} config.srcList 原文字幕列表
   * @param {string} config.provider 翻译接口提供商（baidu/tencent/xunfei/ali/youdao/hymt3）
   * @param {string} config.from 原文语言
   * @param {string} config.to 译文语言
   * @param {Object} config.options 翻译接口配置选项
   * @param {Function} config.translate 翻译请求函数，接收 {q, from, to, options, provider}，返回翻译结果
   * @param {Function} [config.onStateChange] 状态变化回调 (state, msg)
   * @param {Function} [config.onProgress] 进度回调 ({done, total, percent})
   * @param {Function} [config.onResult] 每批翻译成功回调 (resultList)
   */
  constructor(config) {
    /** @type {Array<{num: number, time: string, content: string}>} 原文字幕列表 */
    this.srcList = Array.isArray(config.srcList) ? config.srcList : [];
    /** @type {string} 翻译接口提供商 */
    this.provider = config.provider;
    /** @type {string} 原文语言 */
    this.from = config.from;
    /** @type {string} 译文语言 */
    this.to = config.to;
    /** @type {Object} 翻译接口配置选项 */
    this.options = config.options;
    /** @type {Function} 翻译请求函数 */
    this.translate = config.translate;

    /** @type {Function} 状态变化回调，state 为 running/paused/completed/error/stopped */
    this.onStateChange = config.onStateChange || (() => {});
    /** @type {Function} 进度回调 */
    this.onProgress = config.onProgress || (() => {});
    /** @type {Function} 每批翻译成功回调 */
    this.onResult = config.onResult || (() => {});

    // 翻译状态（供外部读取，用于判断继续位置等）
    this.nextIndex = 0;  // 下一条待翻译字幕的索引，出错或暂停后从这里继续
    this.dstList = [];  // 已翻译的字幕结果，元素为 {num, time, content}
    this.delimiterIndex = 0;  // 当前使用的分隔符索引
    this.errorCount = 0;  // 连续请求失败次数，成功后重置
    this.delimiterFailCount = 0;  // 当前批次连续分隔符解析失败次数
    this.batchCount = MAX_BATCH_COUNT;  // 当前每批字幕条数，分隔符反复失效时自动减小
    this.running = false;  // 是否正在翻译（有请求在提交或等待中）
    this.paused = false;  // 是否处于暂停状态
    this.pauseRequested = false;  // 是否已请求暂停，等待当前请求返回后生效
    this.stopped = false;  // 是否已停止任务，停止后不再继续翻译
    this.lastRequestTime = 0;  // 上一次提交翻译请求的时间戳（毫秒），用于限速

    // 可覆盖的默认参数（测试时可调整）
    this.maxCount = MAX_BATCH_COUNT;  // 每批最多字幕条数
    this.maxChars = MAX_BATCH_CHARS;  // 每批最多字符数（含分隔符）
    this.maxRetries = MAX_RETRIES;  // 最多重试次数
    this.minInterval = MIN_REQUEST_INTERVAL;  // 两次请求最小间隔（毫秒）
  }

  /**
   * 开始或继续翻译
   * @returns {void}
   */
  start() {
    if (this.running) return;
    if (this.nextIndex >= this.srcList.length) return;
    this.running = true;
    this.paused = false;
    this.pauseRequested = false;
    this.stopped = false;
    // 手动继续翻译时重置连续错误次数和当前批次的分隔符失败计数
    this.errorCount = 0;
    this.delimiterFailCount = 0;
    this.onStateChange('running');
    this.loop();
  }

  /**
   * 请求暂停翻译：如果有请求正在等待返回，会等它返回并处理完当前批次后再暂停
   * @returns {void}
   */
  pause() {
    if (!this.running) return;
    this.pauseRequested = true;
  }

  /**
   * 停止并丢弃当前翻译任务（例如清空页面时调用）
   * @returns {void}
   */
  stop() {
    this.stopped = true;
    this.pauseRequested = false;
    this.running = false;
    this.paused = false;
  }

  /**
   * 翻译主循环：串行提交、限速、重试、错误处理
   * 每次循环只处理一批字幕，成功后推进 nextIndex；请求失败、分隔符失效时按规则重试，
   * 直到全部完成、被暂停或达到重试上限。
   * @returns {Promise<void>}
   */
  async loop() {
    while (this.nextIndex < this.srcList.length) {
      // 已停止或已请求暂停时立即结束循环
      if (this.stopped) return this.finishStop();
      if (this.pauseRequested) return this.finishPause();

      // 控制请求间隔，同时允许等待期间立即响应暂停
      await this.waitInterval();
      if (this.stopped) return this.finishStop();
      if (this.pauseRequested) return this.finishPause();

      // 构建当前批次
      const batch = this.buildBatch(this.nextIndex, this.delimiterIndex);
      if (batch.items.length === 0) return this.finishComplete();

      this.lastRequestTime = Date.now();
      const payload = {
        q: batch.text,
        from: this.from,
        to: this.to,
        options: this.options,
        provider: this.provider
      };
      // Hy-MT3 为本地大模型，使用字幕专用提示词并等待完整译文返回
      if (this.provider === 'hymt3') {
        payload.prompt = this.buildHyMT3Prompt(batch);
        payload.stream = false;
        payload.contextSize = HYMT3_CONTEXT_SIZE;
        payload.maxTokens = HYMT3_MAX_TOKENS;
      }
      let result;
      try {
        result = await this.translate(payload);
      } catch (error) {
        // 把请求异常统一转换为错误结果对象，交给下面的失败重试逻辑处理
        result = {
          result: 'error',
          msg: error && error.message ? error.message : String(error)
        };
      }
      if (this.stopped) return this.finishStop();

      // 接口返回错误：累计失败次数，超过上限则停止并报错
      if (!result || result.result !== 'success') {
        this.errorCount++;
        if (this.errorCount > this.maxRetries) {
          return this.finishError(result && result.msg ? result.msg : '翻译接口返回了未知错误');
        }
        if (this.pauseRequested) return this.finishPause();
        continue;
      }

      // 接口返回成功，重置连续请求错误次数
      this.errorCount = 0;

      // 从返回结果中提取译文并按分隔符拆分
      const translatedText = this.extractTranslatedText(result);
      const contents = this.parseTranslation(translatedText, batch.items.length, this.delimiterIndex);
      if (contents === null) {
        // 当前分隔符无法正确还原，换下一个分隔符重试
        this.delimiterFailCount++;
        this.delimiterIndex = (this.delimiterIndex + 1) % DELIMITERS.length;
        // 所有分隔符都无法还原时缩小每批字幕条数再试，直到单条翻译
        if (this.delimiterFailCount >= DELIMITERS.length) {
          if (this.batchCount <= 1) {
            return this.finishError('翻译接口返回的内容无法按分隔符还原为对应字幕，请尝试更换翻译接口！');
          }
          this.batchCount = Math.max(1, Math.floor(this.batchCount / 2));
          this.delimiterFailCount = 0;
        }
        if (this.pauseRequested) return this.finishPause();
        continue;
      }

      // 成功：重置连续错误次数和分隔符失败计数，保存译文并推进位置
      this.errorCount = 0;
      this.delimiterFailCount = 0;
      const resultList = batch.items.map((item, index) => ({
        num: item.num,
        time: item.time,
        content: contents[index]
      }));
      this.nextIndex += batch.items.length;
      this.dstList.push(...resultList);
      // 通知外部保存本批译文并更新进度
      this.onResult(resultList);
      this.onProgress({
        done: this.nextIndex,
        total: this.srcList.length,
        percent: this.nextIndex >= this.srcList.length ? 100 : Math.floor(this.nextIndex / this.srcList.length * 100)
      });

      if (this.pauseRequested) return this.finishPause();
    }

    return this.finishComplete();
  }

  /**
   * 等待到满足最小请求间隔，期间每 100ms 检查一次暂停或停止
   * @returns {Promise<void>}
   */
  async waitInterval() {
    while (!this.stopped && !this.pauseRequested) {
      if (this.lastRequestTime === 0) return;
      const elapsed = Date.now() - this.lastRequestTime;
      if (elapsed >= this.minInterval) return;
      const wait = Math.min(this.minInterval - elapsed, 100);
      await new Promise(resolve => setTimeout(resolve, wait));
    }
  }

  /**
   * 从当前索引开始构建一批字幕文本，确保条数不超过 30 且总字符数（含分隔符）不超过 3000
   * @param {number} startIndex 起始索引
   * @param {number} delimiterIndex 分隔符索引
   * @returns {{items: Array, text: string, length: number}} 批次数据
   */
  buildBatch(startIndex, delimiterIndex) {
    const delimiter = DELIMITERS[delimiterIndex];
    const items = [];
    let total = 0;

    for (let i = startIndex; i < this.srcList.length && items.length < this.batchCount; i++) {
      const item = this.srcList[i];
      const content = SubtitleTranslation.normalizeContent(item.content);
      const localIndex = items.length;
      // 计算包含分隔符在内的字符数
      const pieceLength = SubtitleTranslation.charLength(
        delimiter.wrap(localIndex) + content + delimiter.wrap(localIndex)
      );
      // 超出字符数时不再加入（至少保留一条，避免单条过长时无法推进）
      if (items.length > 0 && total + pieceLength > this.maxChars) break;
      items.push({num: item.num, time: item.time, content: content});
      total += pieceLength;
    }

    let text;
    if (items.length === 1) {
      // 只有一条时不需要分隔符
      text = items[0].content;
      total = SubtitleTranslation.charLength(text);
    } else {
      text = items
        .map((item, index) => delimiter.wrap(index) + item.content + delimiter.wrap(index))
        .join('');
    }

    return {items: items, text: text, length: total};
  }

  /**
   * 构建 Hy-MT3 的翻译提示词：多条字幕时使用官方推荐的分隔符保留提示词
   * @param {{items: Array, text: string}} batch 批次数据
   * @returns {string} 完整提示词
   */
  buildHyMT3Prompt(batch) {
    if (batch.items.length < 2) {
      return `将以下文本翻译为${this.to}，注意只需要输出翻译后的结果，不要额外解释：\n\n${batch.text}`;
    }
    return `请将以下文本准确翻译为${this.to}。\n你必须在译文中保留等量的分隔符，绝对不可遗漏、转义或翻译该符号，并注意分隔符的位置。\n\n${batch.text}`;
  }

  /**
   * 从各翻译接口的返回结果中提取完整译文文本
   * - Hy-MT3：结果直接放在 result.dst 中
   * - 在线接口：结果位于 result.data.trans_result，每项包含 dst 字段
   * @param {Object} result 翻译接口返回结果
   * @returns {string} 译文文本，无法提取时返回空字符串
   */
  extractTranslatedText(result) {
    if (this.provider === 'hymt3') {
      return typeof result.dst === 'string' ? result.dst : '';
    }
    const data = result.data;
    if (!data || !Array.isArray(data.trans_result)) return '';
    return data.trans_result
      .map(item => (item && typeof item.dst === 'string' ? item.dst : ''))
      .join('\n');
  }

  /**
   * 按分隔符把译文拆分为与原文一一对应的字幕内容
   * 每条字幕前后各有一个相同序号的分隔符，校验完整出现且顺序正确；
   * 条数为 1 时直接使用整段译文，不需要分隔符。
   * @param {string} text 译文文本
   * @param {number} count 批次字幕条数
   * @param {number} delimiterIndex 分隔符索引
   * @returns {Array<string>|null} 拆分结果，无法正确还原时返回 null
   */
  parseTranslation(text, count, delimiterIndex) {
    if (typeof text !== 'string') return null;
    if (count === 1) {
      const single = text.trim();
      return single === '' ? null : [single];
    }
    if (text.trim() === '') return null;

    const delimiter = DELIMITERS[delimiterIndex];
    const regex = delimiter.markerRe();
    const matches = [];
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.push({
        index: parseInt(match[1], 10),
        start: match.index,
        end: regex.lastIndex
      });
      // 防止零长度匹配导致死循环
      if (match[0].length === 0) regex.lastIndex++;
    }

    // 每条字幕前后各有一个分隔符，共需 2 * count 个，且顺序必须完全对应
    if (matches.length !== count * 2) return null;
    const contents = [];
    for (let i = 0; i < count; i++) {
      const open = matches[i * 2];
      const close = matches[i * 2 + 1];
      // 开始分隔符序号必须为 i，结束分隔符序号也必须为 i
      if (open.index !== i || close.index !== i) return null;
      const content = text.slice(open.end, close.start).trim();
      // 译文为空视为当前分隔符解析失败，触发重试
      if (content === '') return null;
      contents.push(content);
    }
    return contents;
  }

  /**
   * 判断是否已经全部翻译完成
   * @returns {boolean} 全部字幕已处理返回 true
   */
  isCompleted() {
    return this.nextIndex >= this.srcList.length;
  }

  /**
   * 进入暂停状态并通知外部（保留 nextIndex，继续时从同一条字幕开始）
   * @returns {void}
   */
  finishPause() {
    this.running = false;
    this.paused = true;
    this.pauseRequested = false;
    this.onStateChange('paused');
  }

  /**
   * 进入出错停止状态并通知外部（保留 nextIndex，点击翻译可从中断处继续）
   * @param {string} msg 错误信息
   * @returns {void}
   */
  finishError(msg) {
    this.running = false;
    this.paused = false;
    this.pauseRequested = false;
    this.onStateChange('error', msg);
  }

  /**
   * 进入完成状态并通知外部（仅在所有字幕都已翻译时触发 100% 进度）
   * @returns {void}
   */
  finishComplete() {
    this.running = false;
    this.paused = false;
    this.pauseRequested = false;
    if (this.nextIndex >= this.srcList.length) {
      this.onProgress({done: this.srcList.length, total: this.srcList.length, percent: 100});
    }
    this.onStateChange('completed');
  }

  /**
   * 进入停止状态并通知外部（任务被外部调用 stop 取消）
   * @returns {void}
   */
  finishStop() {
    this.running = false;
    this.paused = false;
    this.pauseRequested = false;
    this.onStateChange('stopped');
  }
};
