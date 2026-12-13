const path = require('path');
const Datetime = require('./Datetime');

// 使用 Node.js 内置的 SQLite 模块（Electron 45 内置 Node 24，已自带 node:sqlite）
// 该模块属于同步 API，本文件统一用 async/await 包装，保证对外返回 Promise 的形状与原先一致
let DatabaseSync = null;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch (err) {
  // 当前运行时没有内置 SQLite 模块（例如 Electron 内置的 Node 版本过低）
  DatabaseSync = null;
}

module.exports = class Data {
  db = null;
  dbErr = null;

  /**
   * 初始化数据库
   */
  constructor() {
    // 运行时没有内置 SQLite 模块
    if (DatabaseSync === null) {
      this.dbErr = new Error('当前运行环境不支持 node:sqlite 模块，请升级 Electron 版本！');
      return;
    }

    const dbName = path.join(process.cwd(), 'data.db'); // 数据库名
    // 打开数据库（同步打开，打开失败直接抛出异常）
    try {
      this.db = new DatabaseSync(dbName, {
        // 数据库被其它进程占用时等待 5 秒，避免瞬间抛出 SQLITE_BUSY
        timeout: 5000
      });
    } catch (err) {
      this.dbErr = err;
    }
  }

  /**
   * 把 JS 值转换为 SQLite 可绑定的参数
   * - undefined 会被 node:sqlite 拒绝，统一转为 null
   * - undefined 之外的值原样返回
   * @param {Array} values 参数数组
   * @returns {Array} 可绑定到 SQLite 的参数数组
   */
  static _bind(values) {
    return values.map(value => (value === undefined ? null : value));
  }

  /**
   * 执行写入语句
   * @param {string} sql SQL 语句
   * @param {Array} [values=[]] 参数
   * @returns {Object} 返回 {changes, lastID}
   */
  _run(sql, values = []) {
    const statement = this.db.prepare(sql);
    const info = statement.run(...Data._bind(values));
    return { changes: info.changes, lastID: info.lastInsertRowid };
  }

  /**
   * 查询单条记录
   * @param {string} sql SQL 语句
   * @param {Array} [values=[]] 参数
   * @returns {Object|undefined} 返回单行数据，没有数据时返回 undefined
   */
  _get(sql, values = []) {
    const statement = this.db.prepare(sql);
    return statement.get(...Data._bind(values));
  }

  /**
   * 查询多条记录
   * @param {string} sql SQL 语句
   * @param {Array} [values=[]] 参数
   * @returns {Array} 返回数据行数组
   */
  _all(sql, values = []) {
    const statement = this.db.prepare(sql);
    return statement.all(...Data._bind(values));
  }

  /**
   * 执行多条 SQL 语句（不返回查询结果）
   * @param {string} sql SQL 语句
   * @returns {void}
   */
  _exec(sql) {
    this.db.exec(sql);
  }

  /**
   * 按名称统计使用量（OCR 总览数据的公共逻辑）
   * @param {Array} sqlList 包含 name、sql、values 的查询列表
   * @returns {Promise<Array>} 返回 [{name, count}] 数组的 Promise
   */
  _countOverview(sqlList) {
    const dataList = []; // 用来存储查询出的数据

    for (let i = 0; i < sqlList.length; i++) {
      const item = sqlList[i];
      let count = 0;
      try {
        const row = this._get(item.sql, item.values);
        // 统计结果没有别名，列名就是 COUNT(*)
        count = row === undefined ? 0 : row['COUNT(*)'];
      } catch (err) {
        // 单条统计出错不影响其它统计项，与旧实现保持一致（不中断整个总览）
        count = 0;
      }
      dataList.push({ name: item.name, count: count });
    }

    return Promise.resolve(dataList);
  }

  /**
   * 删除翻译收藏
   * @param {number} id 收藏记录 ID
   * @returns {Promise<Object>} 返回 {result, count/msg} 对象的 Promise
   */
  async deleteFavorite(id) {
    const sql = 'DELETE FROM favorites WHERE id = ?';
    try {
      const info = this._run(sql, [id]);
      return { result: 'success', count: info.changes };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 获取翻译收藏数量
   * @returns {Promise<number>} 返回收藏数量的 Promise
   */
  async favoritesCount() {
    const sql = 'SELECT COUNT(*) AS count FROM favorites';
    try {
      const row = this._get(sql);
      return row.count;
    } catch (err) {
      return 0;
    }
  }

  /**
   * 获取翻译收藏列表
   * @param {number} page 页码（用于分页查询，每页 10 条）
   * @returns {Promise<Object>} 返回 {result, count, list} 对象的 Promise
   */
  async getFavorites(page) {
    // 获取收藏数量
    const count = await this.favoritesCount();
    if (count < 1) return {result: 'success', list: [], count: 0};

    const sql = `
    SELECT id, language1 AS 'from', language2 AS 'to', src, dst, created, provider FROM favorites
    ORDER BY created DESC
    LIMIT ?, ?
    `;

    try {
      const rows = this._all(sql, [page, 10]);
      // 时间戳格式化
      for (let i = 0; i < rows.length; i++) {
        rows[i].created = Datetime.timestampFormat(rows[i].created);
      }

      return { result: 'success', count: count, list: rows };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 添加翻译收藏
   * @param {Object} result 翻译结果对象，包含 from、to、trans_result、provider
   * @returns {Promise<Object>} 返回 {result, count, id/msg} 对象的 Promise
   */
  async addToFavorites(result) {
    // 获取当前的时间戳
    const timestamp = Datetime.timestamp();

    // 获取原文和译文
    const src = [];
    const dst = [];
    result.trans_result.forEach(val => {
      src.push(val.src);
      dst.push(val.dst);
    });

    const sql = `
    INSERT INTO favorites
    (language1, language2, src, dst, created, provider)
    VALUES
    (?, ?, ?, ?, ?, ?)
    `;
    // 用于替换 SQL 占位符的数据
    const value = [result.from, result.to, src.join('\n'), dst.join('\n'), timestamp, result.provider];

    try {
      const info = this._run(sql, value);
      return { result: 'success', count: info.changes, id: info.lastID };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 保存选项配置
   * @param {Object} options 选项对象，key 为选项名，value 为选项值
   * @returns {Promise<Object>} 返回 {result, count/msg} 对象的 Promise
   */
  async updateOptions(options) {
    // 获取选项名
    const optionsName = Object.keys(options);
    let value = ''; // 用来存储选项值
    let count = 0; // 用来存储更改的行数

    for (let i = 0; i < optionsName.length; i++) {
      // 把 Number 类型的值转为 String
      if (typeof options[optionsName[i]] === 'number') {
        value = String(options[optionsName[i]]);
      }
      // 把 Boolean 类型的值转为 String
      if (typeof options[optionsName[i]] === 'boolean') {
        value = String(Number(options[optionsName[i]]));
      }
      // String 类型的值就直接传给 value
      if (typeof options[optionsName[i]] === 'string') {
        value = options[optionsName[i]];
      }
      // 更新数据
      const result = await this.updateOptionsData(optionsName[i], value);
      if (result.result !== 'success') return result;
      count += result.count;
    }

    return { result: 'success', count: count };
  }

  /**
   * 更新单个选项数据
   * @param {string} name 选项名
   * @param {string} value 选项值
   * @returns {Promise<Object>} 返回 {result, count/msg} 对象的 Promise
   */
  async updateOptionsData(name, value) {
    const sql = 'UPDATE ocr_options SET value = ? WHERE name = ?';
    try {
      const info = this._run(sql, [value, name]);
      return { result: 'success', count: info.changes };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 获取所有选项配置
   * @returns {Promise<Object>} 返回 {result, options/msg} 对象的 Promise
   */
  async getOptions() {
    let rows = [];
    try {
      rows = this._all('SELECT name, value FROM ocr_options');
    } catch (err) {
      this.dbErr = err;
      return { result: 'error', msg: err.message };
    }

    const options = {}; // 用来存储转换后的选项
    rows.forEach(item => {
      // 把选项名和选项值传给 options
      options[item.name] = item.value;
    });
    // 把 Boolean 类型的选项值转为 Boolean
    options.keyF1Enable = Boolean(Number(options.keyF1Enable));
    options.keyF2Enable = Boolean(Number(options.keyF2Enable));
    options.ocrAutoVoice = Boolean(Number(options.ocrAutoVoice));
    options.translationAutoVoice = Boolean(Number(options.translationAutoVoice));
    options.autoTranslation = Boolean(Number(options.autoTranslation));
    options.specificArea = Boolean(Number(options.specificArea));
    options.clipboardTranslation = Boolean(Number(options.clipboardTranslation));
    options.keySound = Boolean(Number(options.keySound));
    // 把 Number 类型的值转为 Number
    options.ocrVoiceSpeed = Number(options.ocrVoiceSpeed);
    options.ocrVoiceVolume = Number(options.ocrVoiceVolume);
    options.translationVoiceVolume = Number(options.translationVoiceVolume);
    options.translationVoiceSpeed = Number(options.translationVoiceSpeed);
    options.specificAreaLeft = Number(options.specificAreaLeft);
    options.specificAreaTop = Number(options.specificAreaTop);
    options.specificAreaWidth = Number(options.specificAreaWidth);
    options.specificAreaHeight = Number(options.specificAreaHeight);
    return { result: 'success', options: options };
  }

  /**
   * 初始化数据库表结构
   * - 使用 CREATE TABLE IF NOT EXISTS 建表，单条语句即可完成“存在检查 + 创建”，原子且高效
   * - 通过唯一索引保证选项名唯一，配合 INSERT OR IGNORE 自动补齐缺失的默认选项
   * @returns {Promise<Object>} 返回初始化结果 {result, msg}
   */
  async init() {
    const sql = `
    CREATE TABLE IF NOT EXISTS ocr_options (
    name VARCHAR (250) NOT NULL,
    value VARCHAR (300) NOT NULL DEFAULT ""
    );
    CREATE TABLE IF NOT EXISTS ocr_history (
    id INTEGER PRIMARY KEY,
    name VARCHAR (50) NOT NULL,
    provider VARCHAR (50) NOT NULL,
    ocr_time INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS translation_history (
    id INTEGER PRIMARY KEY,
    provider VARCHAR (50) NOT NULL,
    translation_time INTEGER NOT NULL DEFAULT 0,
    word_count INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY,
    language1 VARCHAR (10) NOT NULL,
    language2 VARCHAR (10) NOT NULL,
    src VARCHAR NOT NULL,
    dst VARCHAR NOT NULL,
    created INTEGER NOT NULL DEFAULT 0,
    provider VARCHAR (30) NOT NULL
    );
    -- 确保选项名唯一（兼容旧版数据库，其选项表没有唯一约束）
    CREATE UNIQUE INDEX IF NOT EXISTS idx_ocr_options_name ON ocr_options (name);
    `;

    // 一次性执行所有建表语句，避免多次往返查询
    try {
      this._exec(sql);
    } catch (err) {
      return { result: 'error', msg: err.message };
    }

    // 补齐缺失的默认选项，已有选项不会被覆盖或重复插入
    const insertResult = await this.insertOptions();
    if (insertResult.result !== 'success') return insertResult;

    return { result: 'success' };
  }

  /**
   * 写入默认选项数据
   * @returns {Promise<Object>} 返回 {result, count/msg} 对象的 Promise
   */
  async insertOptions() {
    // 默认选项
    const options = {
      tesseractOcrLanguageSelected: 'chi_sim',
      youdaoOcrAppID: '',
      youdaoOcrAppKey: '',
      youdaoOcrLanguageSelected: 'auto',
      xunfeiOcrAPPId: '',
      xunfeiOcrAPISecret: '',
      xunfeiOcrAPIKey: '',
      baiduOcrAppID: '',
      baiduOcrApiKey: '',
      baiduOcrSecretKey: '',
      baiduOcrLanguageSelected: 'CHN_ENG',
      tencentOcrAppID: '',
      tencentOcrSecretID: '',
      tencentOcrSecretKey: '',
      tencentOcrLanguageSelected: 'zh_rare',
      tencentOcrRegionSelected: 'ap-shanghai',
      aliyunAccessKeyID: '',
      aliyunAccessKeySecret: '',
      baiduTranslationAppID: '',
      baiduTranslationApiKey: '',
      ocrVoiceSpeed: 2,
      ocrVoiceVolume: 10,
      ocrVoiceLibrarySelected: '',
      translationVoiceVolume: 10,
      translationVoiceSpeed: 2,
      translationVoiceLibrarySelected: 'auto',
      key1Enable: false,
      key1Function: '百度云通用文字识别（标准版）',
      key1Provider: 'baidu',
      key1Auto: '无',
      key1Name: 'F1',
      key2Enable: false,
      key2Function: '腾讯云通用印刷体识别',
      key2Provider: 'tencent',
      key2Auto: '无',
      key2Name: 'F2',
      specificArea: false,
      specificAreaKeyName: 'F3',
      specificAreaLeft: 0,
      specificAreaTop: 0,
      specificAreaWidth: 300,
      specificAreaHeight: 300,
      specificAreaApi: '腾讯云通用印刷体识别',
      specificAreaProvider: 'tencent',
      specificAreaAuto: '无',
      ocrAutoVoice: false,
      translationAutoVoice: false,
      autoTranslation: false,
      clipboardTranslation: false,
      clipboardTranslationKeyName: 'F4',
      keySound: true,
      shortcutTranslationProvider: 'baidu',
      shortcutTranslationLanguageSelected1: 'auto',
      shortcutTranslationLanguageSelected2: 'zh'
    };

    // 获取选项的名称
    const optionsName = Object.keys(options);
    let values = []; // 用来存储要写入的 SQL VALUES
    let sqlPlaceholder = []; // 用来存储 SQL 占位符

    optionsName.forEach(item => {
      let value = '';
      // 把 Number 类型的值转为 String
      if (typeof options[item] === 'number') {
        value = String(options[item]);
      }
      // 把 Boolean 类型的值转为 String
      if (typeof options[item] === 'boolean') {
        value = String(Number(options[item]));
      }
      // 如果是 String 类型的就直接加入 value
      if (typeof options[item] === 'string') {
        value = options[item];
      }
      // 把选项名和选项值加入 values
      values.push(item);
      values.push(value);
      // 把 SQL 占位符加入 sqlPlaceholder
      sqlPlaceholder.push('(?, ?)');
    });

    const sql = `
    INSERT OR IGNORE INTO ocr_options
    (name, value)
    VALUES
    ${sqlPlaceholder.join(',')}
    `;
    try {
      const info = this._run(sql, values);
      return { result: 'success', count: info.changes };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 添加 OCR 历史记录
   * @param {string} provider OCR 服务提供商名称
   * @param {string} ocrType OCR 识别类型
   * @returns {Promise<Object>} 返回 {result, count/msg} 对象的 Promise
   */
  async addOcrHistory(provider, ocrType) {
    // 获取时间戳
    const time = Math.round(new Date().getTime() / 1000);
    // 添加数据
    const sql = `
    INSERT INTO ocr_history
    (name, provider, ocr_time)
    VALUES
    (?, ?, ?)
    `;
    try {
      const info = this._run(sql, [ocrType, provider, time]);
      return { result: 'success', count: info.changes };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 获取 OCR 历史记录的数量
   * @returns {Promise<number>} 返回记录数量的 Promise
   */
  async ocrHistoryCount() {
    const sql = 'SELECT COUNT(*) AS count FROM ocr_history';
    try {
      const row = this._get(sql);
      return row.count;
    } catch (err) {
      return 0;
    }
  }

  /**
   * 获取 OCR 历史记录列表
   * @param {number} [start=0] 起始位置
   * @param {number} [count=20] 获取数量
   * @returns {Promise<Object>} 返回 {result, count, list/msg} 对象的 Promise
   */
  async getOcrHistoryList(start = 0, count = 20) {
    // 获取 OCR 历史记录的总数量
    const ocrHistoryCount = await this.ocrHistoryCount();
    // 没有记录就返回
    if (ocrHistoryCount < 1) {
      return { result: 'success', count: 0, list: [] };
    }

    // 从 start 位置查询出 count 条 OCR 记录
    const sql = `
    SELECT id, name, provider, ocr_time
    FROM ocr_history
    ORDER BY ocr_time DESC
    LIMIT ?, ?
    `;

    try {
      const rows = this._all(sql, [start, count]);
      // 时间戳格式化
      for (let i = 0; i < rows.length; i++) {
        rows[i].ocr_time = Datetime.timestampFormat(rows[i].ocr_time);
      }

      return { result: 'success', count: ocrHistoryCount, list: rows };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 获取腾讯 OCR 记录总览数据
   * @returns {Promise<Array>} 返回包含使用量统计的数组
   */
  getTencentOcrHistoryOverview() {
    const monthFirstDay = Datetime.monthFirstDayTimestamp();
    // 要执行的 SQL
    const sqlList = [
      {
        name: '腾讯 OCR 总使用量',
        sql: `SELECT COUNT(*) FROM ocr_history WHERE provider = ?`,
        values: ['tencent']
      },
      {
        name: '本月腾讯 OCR 使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE provider = ? AND ocr_time > ?
        `,
        values: ['tencent', monthFirstDay]
      },
      {
        name: '本月腾讯云通用印刷体识别使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE name = ? AND ocr_time > ?
        `,
        values: ['腾讯云通用印刷体识别', monthFirstDay]
      },
      {
        name: '本月腾讯云通用印刷体识别（高精度版）使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE name = ? AND ocr_time > ?
        `,
        values: ['腾讯云通用印刷体识别（高精度版）', monthFirstDay]
      },
      {
        name: '本月腾讯云通用手写体识别使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE name = ? AND ocr_time > ?
        `,
        values: ['腾讯云通用手写体识别', monthFirstDay]
      },
      {
        name: '本月腾讯云广告文字识别使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE name = ? AND ocr_time > ?
        `,
        values: ['腾讯云广告文字识别', monthFirstDay]
      },
      {
        name: '本月腾讯云通用印刷体识别（精简版）使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE name = ? AND ocr_time > ?
        `,
        values: ['腾讯云通用印刷体识别（精简版）', monthFirstDay]
      },
      {
        name: '本月腾讯云通用印刷体识别（高速版）使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE name = ? AND ocr_time > ?
        `,
        values: ['腾讯云通用印刷体识别（高速版）', monthFirstDay]
      }
    ];

    return this._countOverview(sqlList);
  }

  /**
   * 清空指定提供商的 OCR 记录
   * @param {string} provider 服务提供商名称
   * @returns {Promise<Object>} 返回 {result, count/msg} 对象的 Promise
   */
  async deleteAllOcrHistory(provider) {
    const sql = 'DELETE FROM ocr_history WHERE provider = ?';
    try {
      const info = this._run(sql, [provider]);
      return { result: 'success', count: info.changes };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 获取有道 OCR 记录总览数据
   * @returns {Promise<Array>} 返回包含使用量统计的数组
   */
  getYoudaoOcrHistoryOverview() {
    const monthFirstDay = Datetime.monthFirstDayTimestamp();
    // 要执行的 SQL
    const sqlList = [
      {
        name: '有道通用文字识别总使用量',
        sql: `SELECT COUNT(*) FROM ocr_history WHERE provider = ?`,
        values: ['youdao']
      },
      {
        name: '本月有道通用文字识别使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE provider = ? AND ocr_time > ?
        `,
        values: ['youdao', monthFirstDay]
      }
    ];

    return this._countOverview(sqlList);
  }

  /**
   * 获取讯飞 OCR 记录总览数据
   * @returns {Promise<Array>} 返回包含使用量统计的数组
   */
  getXunfeiOcrHistoryOverview() {
    const monthFirstDay = Datetime.monthFirstDayTimestamp();
    // 要执行的 SQL
    const sqlList = [
      {
        name: '讯飞通用文字识别总使用量',
        sql: `SELECT COUNT(*) FROM ocr_history WHERE provider = ?`,
        values: ['xunfei']
      },
      {
        name: '本月讯飞通用文字识别使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE provider = ? AND ocr_time > ?
        `,
        values: ['xunfei', monthFirstDay]
      }
    ];

    return this._countOverview(sqlList);
  }

  /**
   * 获取阿里 OCR 总览数据
   * @returns {Promise<Array>} 返回包含使用量统计的数组
   */
  getAliOcrHistoryOverview() {
    const monthFirstDay = Datetime.monthFirstDayTimestamp();
    // 要执行的 SQL
    const sqlList = [
      {
        name: '阿里 OCR 总使用量',
        sql: `SELECT COUNT(*) FROM ocr_history WHERE provider = ?`,
        values: ['ali']
      },
      {
        name: '本月阿里 OCR 使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE provider = ? AND ocr_time > ?
        `,
        values: ['ali', monthFirstDay]
      },
      {
        name: '本月阿里云通用文字识别使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE name = ? AND ocr_time > ?
        `,
        values: ['阿里云通用文字识别', monthFirstDay]
      },
      {
        name: '本月阿里云全文识别高精版使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE name = ? AND ocr_time > ?
        `,
        values: ['阿里云全文识别高精版', monthFirstDay]
      }
    ];

    return this._countOverview(sqlList);
  }

  /**
   * 获取百度 OCR 记录总览数据
   * @returns {Promise<Array>} 返回包含使用量统计的数组
   */
  getBaiduOcrHistoryOverview() {
    const monthFirstDay = Datetime.monthFirstDayTimestamp();
    // 要执行的 SQL
    const sqlList = [
      {
        name: '百度 OCR 总使用量',
        sql: `SELECT COUNT(*) FROM ocr_history WHERE provider = ?`,
        values: ['baidu']
      },
      {
        name: '本月百度 OCR 使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE provider = ? AND ocr_time > ?
        `,
        values: ['baidu', monthFirstDay]
      },
      {
        name: '本月百度云通用文字识别（标准版）使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE name = ? AND ocr_time > ?
        `,
        values: ['百度云通用文字识别（标准版）', monthFirstDay]
      },
      {
        name: '本月百度云通用文字识别（高精度版）使用量',
        sql: `
        SELECT COUNT(*) FROM ocr_history
        WHERE name = ? AND ocr_time > ?
        `,
        values: ['百度云通用文字识别（高精度版）', monthFirstDay]
      }
    ];

    return this._countOverview(sqlList);
  }

  /**
   * 添加翻译历史记录
   * @param {string} provider 翻译服务提供商名称
   * @param {number} wordCount 翻译的字数
   * @returns {Promise<Object>} 返回 {result, count/msg} 对象的 Promise
   */
  async addTranslationHistory(provider, wordCount) {
    // 获取时间戳
    const time = Math.round(new Date().getTime() / 1000);
    // 添加数据
    const sql = `
    INSERT INTO translation_history
    (provider, translation_time, word_count)
    VALUES
    (?, ?, ?)
    `;
    try {
      const info = this._run(sql, [provider, time, wordCount]);

      if (info.changes < 1) {
        return { result: 'error', msg: '无法添加数据！' };
      }

      return { result: 'success', count: info.changes };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 清空指定提供商的翻译历史记录
   * @param {string} provider 服务提供商名称
   * @returns {Promise<Object>} 返回 {result, count/msg} 对象的 Promise
   */
  async deleteAllTranslationHistory(provider) {
    const sql = 'DELETE FROM translation_history WHERE provider = ?';
    try {
      const info = this._run(sql, [provider]);
      return { result: 'success', count: info.changes };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 获取翻译历史记录的数量
   * @returns {Promise<number>} 返回记录数量的 Promise
   */
  async getTranslationHistoryCount() {
    const sql = 'SELECT COUNT(*) AS count FROM translation_history';
    try {
      const row = this._get(sql);
      return row.count;
    } catch (err) {
      return 0;
    }
  }

  /**
   * 获取翻译历史记录列表
   * @param {number} [start=0] 起始位置
   * @param {number} [count=20] 获取数量
   * @returns {Promise<Object>} 返回 {result, count, list/msg} 对象的 Promise
   */
  async getTranslationHistoryList(start = 0, count = 20) {
    // 获取翻译记录数量
    const historyCount = await this.getTranslationHistoryCount();
    if (historyCount < 1) {
      return { result: 'success', count: 0, list: [] };
    }

    // 从 start 开始，查询出 count 条翻译记录
    const sql = `
    SELECT id, provider, translation_time, word_count
    FROM translation_history
    ORDER BY translation_time DESC
    LIMIT ?, ?
    `;
    try {
      const rows = this._all(sql, [start, count]);
      // 时间格式化
      for (let i = 0; i < rows.length; i++) {
        rows[i].translation_time = Datetime.timestampFormat(rows[i].translation_time);
      }

      return { result: 'success', count: historyCount, list: rows };
    } catch (err) {
      return { result: 'error', msg: err.message };
    }
  }

  /**
   * 获取翻译字数（用于总览数据统计）
   * @param {number} [start=0] 起始时间戳
   * @param {string} [provider='baidu'] 服务提供商名称
   * @returns {Promise<number>} 返回翻译字数的 Promise
   */
  async getTranslationwordCount(start = 0, provider = 'baidu') {
    const sql = `
    SELECT SUM(word_count) AS count FROM translation_history
    WHERE translation_time >= ? AND provider = ?
    `;

    try {
      const row = this._get(sql, [start, provider]);
      return row.count === null ? 0 : row.count;
    } catch (err) {
      return 0;
    }
  }

  /**
   * 获取翻译历史记录总览数据（包含所有提供商）
   * @returns {Promise<Object>} 返回包含百度、腾讯、讯飞、有道四个提供商的统计数据
   */
  async getTranslationHistoryOverview() {
    // 获取本月的时间戳
    const thisMonth = Datetime.monthFirstDayTimestamp();
    // 查询百度翻译字数
    const baidu = [
      {
        name: '百度翻译总字数',
        count: await this.getTranslationwordCount(0, 'baidu')
      },
      {
        name: '本月百度翻译字数',
        count: await this.getTranslationwordCount(thisMonth, 'baidu')
      }
    ];
    // 查询腾讯翻译字数
    const tencent = [
      {
        name: '腾讯翻译总字数',
        count: await this.getTranslationwordCount(0, 'tencent')
      },
      {
        name: '本月腾讯翻译字数',
        count: await this.getTranslationwordCount(thisMonth, 'tencent')
      }
    ];
    // 查询讯飞翻译字数
    const xunfei = [
      {
        name: '讯飞翻译总字数',
        count: await this.getTranslationwordCount(0, 'xunfei')
      },
      {
        name: '本月讯飞翻译字数',
        count: await this.getTranslationwordCount(thisMonth, 'xunfei')
      }
    ];
    // 查询有道翻译字数
    const youdao = [
      {
        name: '有道翻译总字数',
        count: await this.getTranslationwordCount(0, 'youdao')
      },
      {
        name: '本月有道翻译字数',
        count: await this.getTranslationwordCount(thisMonth, 'youdao')
      }
    ];
    // 查询阿里翻译字数
    const ali = [
      {
        name: '阿里翻译总字数',
        count: await this.getTranslationwordCount(0, 'ali')
      },
      {
        name: '本月阿里翻译字数',
        count: await this.getTranslationwordCount(thisMonth, 'ali')
      }
    ];

    return {baidu: baidu, tencent: tencent, xunfei: xunfei, youdao: youdao, ali: ali};
  }

  /**
   * 关闭数据库连接
   * @returns {void}
   */
  close() {
    if (this.db === null) return false;
    try {
      this.db.close();
      this.db = null;
    } catch (err) {
      this.dbErr = err;
    }
  }
};
