<template>
  <div id="subtitle-page">
    <div role="toolbar" class="toolbar px-1">
      <!--原文操作区域（靠左）-->
      <div class="btn-group btn-box btn-box-left">
        <!--清空按钮：正在翻译或没有任何字幕时禁用-->
        <button type="button" title="清空字幕和译文" class="btn" @click="clear" :disabled="isTranslating || (srcList.length < 1 && dstList.length < 1)">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="avcclose"><path id="stroke1" d="M16.9503 7.05029L12.0005 12M12.0005 12L7.05078 16.9498M12.0005 12L16.9503 16.9498M12.0005 12L7.05078 7.05029" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>清空</span>
        </button>
        <!--接口按钮：翻译中或暂停时禁用-->
        <button type="button" title="API选择" class="btn" @click="showSubtitleApiMenu" id="show-subtitle-api-menu-btn" :disabled="isTranslating || isPaused">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="adeapp"><g id="adefill1" mask="url(#t-icon-app-overlap-fill1)"><path d="M3 3H10V10H3V3ZM14 14H21V21H14V14ZM3 14H10V21H3V14Z" id="fill1" fill="transparent"/></g><path id="fill2" d="M21.5 6.5C21.5 8.70914 19.7091 10.5 17.5 10.5C15.2909 10.5 13.5 8.70914 13.5 6.5C13.5 4.29086 15.2909 2.5 17.5 2.5C19.7091 2.5 21.5 4.29086 21.5 6.5Z" fill="transparent" mask="url(#t-icon-app-overlap-fill2)"/><g id="adestroke1"><path d="M3 3H10V10H3V3ZM14 14H21V21H14V14ZM3 14H10V21H3V14Z" id="stroke1" stroke-width="2" stroke="currentColor"/></g><path id="stroke2" d="M21.5 6.5C21.5 8.70914 19.7091 10.5 17.5 10.5C15.2909 10.5 13.5 8.70914 13.5 6.5C13.5 4.29086 15.2909 2.5 17.5 2.5C19.7091 2.5 21.5 4.29086 21.5 6.5Z" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>接口</span>
        </button>
      </div>
      <!--翻译语言选择区域（居中）-->
      <div class="language-box">
        <select class="form-select form-select-sm" v-model="languageSelected1" aria-label="原文语言" title="原文语言" @change="onTranslationOptionsChange" :disabled="isTranslating || isPaused">
          <option v-for="item of languageList1" :key="item.code" v-bind:value="item.code">{{item.name}}</option>
        </select>
        <button type="button" class="btn btn-sm" @click="swapLanguages" aria-label="调换原文语言和目标语言" title="调换原文语言和目标语言" :disabled="isTranslating || isPaused">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="adzarrow-left-right-1"><path id="stroke1" d="M15.5 4L19 7.5L15.5 11M17.75 7.5H5.5M8.5 20L5 16.5L8.5 13M6.25 16.5H18.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
        </button>
        <select class="form-select form-select-sm" v-model="languageSelected2" aria-label="译文语言" title="译文语言" @change="onTranslationOptionsChange" :disabled="isTranslating || isPaused">
          <option v-for="item of languageList2" :key="item.code" v-bind:value="item.code">{{item.name}}</option>
        </select>
      </div>
      <!--译文操作区域（靠右）-->
      <div class="btn-group btn-box btn-box-right">
        <!--导出按钮：翻译中或还没有译文时禁用，暂停后可导出已翻译内容-->
        <button type="button" title="把字幕翻译结果导出为文件" class="btn" id="export-btn" @click="exportMenu" :disabled="isTranslating || dstList.length < 1">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="bgifile-export"><path id="stroke1" d="M20 11V7L15 2H4V22H10M14 2V8H20" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M19.0419 22.502L22.5021 19.0019L19.0419 15.502M21.3 19.002H13.998" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>导出</span>
        </button>
      </div>
    </div>
    <!--字幕文件选择和译文显示区域-->
    <div class="subtitle-box">
      <!--字幕文件选择区域-->
      <div class="original-box border-end">
        <div id="subtitle-file-select-btn" tabindex="0" role="button" @click="showFileDialog" @dragover="preventDefault" @drop="dragFile" @keydown.enter="showFileDialog" v-show="showGuide">
          <div class="guide text-center">
            <svg class="mb-3" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="cwusubtitle"><path id="fill1" d="M22 4L22 20L2 20L2 4L14 4L18 4L22 4Z" fill="transparent" mask="url(#t-icon-subtitle-overlap-fill1)"/><path id="stroke1" d="M22 4V20L2 20L2 4L22 4Z" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M10 15H7C6.44772 15 6 14.5523 6 14V10C6 9.44772 6.44772 9 7 9H10M18 15H15C14.4477 15 14 14.5523 14 14V10C14 9.44772 14.4477 9 15 9H18" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
            <p class="mb-1">点击选择字幕文件，支持 SRT ASS SSA</p>
            <p class="mb-0">也可以直接把字幕文件拖到这里</p>
          </div>
        </div>
        <!--字幕表格，默认隐藏，读取字幕后显示-->
        <div class="src-table-box" v-show="!showGuide">
          <table class="table table-bordered table-striped table-hover table-sm subtitle-table src-table">
            <thead>
              <tr>
                <th class="col-num">序号</th>
                <th class="col-time">时间</th>
                <th class="col-content">原文字幕内容</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item of srcList" :key="item.num">
                <td class="col-num">{{ item.num }}</td>
                <td class="col-time">{{ item.time }}</td>
                <td class="col-content">{{ item.content }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <button id="submit-translate-btn" class="shadow-sm border" :title="isTranslating ? '暂停翻译' : '翻译'" :aria-label="isTranslating ? '暂停翻译' : '翻译'" @click="toggleTranslation" v-show="!showGuide" v-bind:class="{'translating': isTranslating}">
          <!--翻译中显示暂停图标-->
          <svg v-if="isTranslating" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="clrpause"><path d="M11 17 11 7H8V17H11ZM16 17 16 7H13L13 17H16Z" fill="currentColor"/></g></svg>
          <svg v-else viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="aeqarrow-right"><path id="stroke1" d="M13 17.5L18.5 12L13 6.5M17.25 12L4.25 12" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
        </button>
      </div>
      <!--译文显示区域-->
      <div class="result-box">
        <div class="dst-table-box">
          <table class="table table-bordered table-striped table-hover table-sm subtitle-table dst-table">
            <thead>
              <tr>
                <th class="col-num">序号</th>
                <th class="col-time">时间</th>
                <th class="col-content">译文字幕内容</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item of dstList" :key="item.num">
                <td class="col-num">{{ item.num }}</td>
                <td class="col-time">{{ item.time }}</td>
                <td class="col-content">{{ item.content }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <!--翻译进度悬浮窗-->
      <div class="progress-float border" v-show="showProgress" role="status" aria-live="polite">
        <span class="progress-count">已翻译 {{ progress.done }} / {{ progress.total }} 条</span>
        <span class="progress-percent">{{ progressPercent }}%</span>
        <span class="progress-paused" v-if="isPaused">已暂停</span>
      </div>
    </div>
  </div>
</template>

<script>
import languageList from './../modules/language-list';
import SubtitleTranslation from './../modules/SubtitleTranslation';

export default {
  name: 'subtitle-page',
  /**
   * 页面响应式数据
   * @returns {Object} 页面状态数据
   */
  data() {
    return {
      /** @type {string} 原文语言代码 */
      languageSelected1: 'auto',
      /** @type {string} 译文语言代码 */
      languageSelected2: 'zh',
      /** @type {Array<{name: string, code: string}>} 原文语言选择列表 */
      languageList1: [],
      /** @type {Array<{name: string, code: string}>} 译文语言选择列表 */
      languageList2: [],
      /** @type {boolean} 是否显示文件选择引导（未加载字幕时显示，加载后显示表格） */
      showGuide: true,
      /** @type {Object<string, string>} 翻译接口标识与显示名称的映射 */
      providerName: {baidu: '百度翻译', tencent: '腾讯翻译', xunfei: '讯飞翻译', youdao: '有道翻译', ali: '阿里翻译', hymt3: 'Hy-MT3（离线翻译）'},
      /** @type {string} 当前选择的翻译接口标识 */
      provider: 'baidu',
      /** @type {Array<{num: number, time: string, content: string}>} 原文字幕列表 */
      srcList: [],
      /** @type {Array<{num: number, time: string, content: string}>} 译文字幕列表 */
      dstList: [],
      /** @type {string} 当前导入的字幕文件路径，导出时用于判断是否同格式并保留原样式 */
      subtitleFilePath: '',
      /** @type {boolean} 是否正在翻译（有请求在提交或等待中） */
      isTranslating: false,
      /** @type {boolean} 是否处于暂停状态（保留翻译进度，可导出已翻译内容） */
      isPaused: false,
      /** @type {{done: number, total: number}} 翻译进度：已完成条数和总条数 */
      progress: {done: 0, total: 0}
    }
  },
  computed: {
    /**
     * 翻译进度百分比，不保留小数
     * @returns {number} 0-100 的整数
     */
    progressPercent() {
      if (this.progress.total < 1) return 0;
      if (this.progress.done >= this.progress.total) return 100;
      return Math.floor(this.progress.done / this.progress.total * 100);
    },
    /**
     * 是否显示进度悬浮窗：提交翻译后显示，完成或出错后隐藏，暂停时保留
     * @returns {boolean}
     */
    showProgress() {
      return this.isTranslating || this.isPaused;
    }
  },
  methods: {
    /**
     * 阻止拖拽相关事件的默认行为和冒泡
     * @param {Event} ev 事件对象
     * @returns {void}
     */
    preventDefault(ev) {
      ev.preventDefault();
      ev.stopPropagation();
    },
    /**
     * 处理拖入字幕文件，根据文件路径读取并解析字幕
     * @param {DragEvent} ev 拖拽事件对象
     * @returns {Promise<boolean>} 无法读取时返回 false
     */
    async dragFile(ev) {
      ev.preventDefault();
      ev.stopPropagation();
      // 只有文件选择引导状态才能接收拖入，避免翻译过程中导入字幕
      if (!this.showGuide || this.isTranslating || this.isPaused) return false;
      const files = ev.dataTransfer ? ev.dataTransfer.files : null;
      if (!files || files.length < 1) return false;
      // 新版本 Electron 已移除 File.path，需要通过 preload 暴露的 getPathForFile 获取磁盘路径
      const filePath = window.electronAPI.getPathForFile(files[0]);
      if (filePath === '') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '无法读取字幕文件',
            message: '无法读取拖入字幕文件的路径，请点击本区域选择字幕文件！',
            buttons: ['知道了'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }
      await this.readSubtitleFile(filePath);
      return true;
    },
    /**
     * 显示字幕文件选择对话框，读取并解析选中的字幕文件
     * @returns {Promise<void|false>} 取消选择返回 false
     */
    async showFileDialog() {
      const result = await window.electronAPI.ipcRenderer.invoke('dialog', {
        name: 'showOpenDialog',
        options: {
          title: '字幕文件选择',
          properties: ['openFile'],
          filters: [
            {name: '字幕文件（srt、ass、ssa）', extensions: ['srt', 'ass', 'ssa']}
          ]
        }
      });
      // 没有选择文件或取消选择
      if (result.canceled || result.filePaths.length < 1) return false;
      await this.readSubtitleFile(result.filePaths[0]);
    },
    /**
     * 请求主进程读取和解析字幕文件，成功后显示字幕表格，出错则弹出错误提示
     * 读取成功后重置翻译任务、保存原字幕路径，并把解析出的列表交给原文表格显示。
     * @param {string} filePath 字幕文件路径
     * @returns {Promise<void|false>} 读取失败返回 false
     */
    async readSubtitleFile(filePath) {
      const result = await window.electronAPI.ipcRenderer.invoke('readSubtitleFile', filePath);
      // 读取或解析出错
      if (result.result !== 'success') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '字幕读取错误',
            message: result.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }
      // 显示字幕表格，隐藏文件选择引导
      this.resetTranslation();
      this.srcList = result.list;
      this.dstList = [];
      // 记录原字幕文件路径，导出 ASS/SSA 时用于判断是否同格式
      this.subtitleFilePath = filePath;
      this.progress = {done: 0, total: result.list.length};
      this.showGuide = false;
    },
    /**
     * 点击翻译按钮：未在翻译时开始/继续翻译，正在翻译时请求暂停
     * 暂停请求会在当前批次返回并保存译文后生效，翻译位置会保留到下一次继续。
     * @returns {void}
     */
    toggleTranslation() {
      if (this.showGuide) return;
      if (this.isTranslating) {
        if (this.translator) this.translator.pause();
        return;
      }
      this.startTranslation();
    },
    /**
     * 检查当前翻译接口是否已填写必要配置（API 密钥或 Hy-MT3 模型路径），未填写时弹出提示
     * @returns {boolean} 配置可用返回 true
     */
    providerAvailable() {
      const options = this.$store.state.options;
      if (!options) {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '配置尚未加载完成',
            message: '程序配置尚未加载完成，请稍后再试！',
            buttons: ['知道了'],
            type: 'info',
            noLink: true
          }
        });
        return false;
      }
      // Hy-MT3 离线翻译只需检查模型文件路径
      if (this.provider === 'hymt3') {
        if (typeof options.hymt3ModelPath !== 'string' || options.hymt3ModelPath === '') {
          window.electronAPI.ipcRenderer.invoke('dialog', {
            name: 'showMessageBox',
            options: {
              title: '没有设置模型文件',
              message: '您还没有设置 Hy-MT3 离线翻译的模型文件路径，请在设置中设置模型文件路径！',
              buttons: ['知道了'],
              type: 'info',
              noLink: true
            }
          });
          return false;
        }
        return true;
      }
      const keyMap = {
        baidu: ['baiduTranslationAppID', 'baiduTranslationApiKey'],
        tencent: ['tencentOcrSecretID', 'tencentOcrSecretKey'],
        xunfei: ['xunfeiOcrAPPId', 'xunfeiOcrAPISecret', 'xunfeiOcrAPIKey'],
        youdao: ['youdaoOcrAppID', 'youdaoOcrAppKey'],
        ali: ['aliyunAccessKeyID', 'aliyunAccessKeySecret']
      };
      const keys = keyMap[this.provider] || [];
      const available = keys.every(key => typeof options[key] === 'string' && options[key] !== '');
      if (!available) {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '没有填写 API 密钥',
            message: `您还没有填写 ${this.providerName[this.provider]} 的 API 密钥信息，请在设置中填写 ${this.providerName[this.provider]} 的 API 密钥信息！`,
            buttons: ['知道了'],
            type: 'info',
            noLink: true
          }
        });
      }
      return available;
    },
    /**
     * 开始或继续翻译字幕
     * @returns {boolean} 无法开始返回 false
     */
    startTranslation() {
      if (this.srcList.length < 1) return false;
      if (this.isTranslating) return false;
      // 全部翻译完成时提示
      if (this.dstList.length >= this.srcList.length) {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '翻译已完成',
            message: '全部字幕已经翻译完成！如需重新翻译，请切换翻译接口或语言，或者点击清空按钮。',
            buttons: ['关闭'],
            type: 'info',
            noLink: true
          }
        });
        return false;
      }
      // 原文语言和译文语言是否相同
      if (this.languageSelected1 === this.languageSelected2) {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '原文语言和译文语言相同',
            message: '原文语言和译文语言不能选择同一种语言！',
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }
      // 检查 API 密钥是否填写
      if (!this.providerAvailable()) return false;

      const options = this.$store.state.options;
      // 首次翻译时创建翻译任务，暂停或出错后继续使用同一个任务以记住翻译位置
      if (this.translator === null) {
        this.progress = {done: 0, total: this.srcList.length};
        this.translator = new SubtitleTranslation({
          srcList: this.srcList,
          provider: this.provider,
          from: this.languageSelected1,
          to: this.languageSelected2,
          options: options,
          translate: payload => window.electronAPI.ipcRenderer.invoke('translation', payload),
          onStateChange: (state, msg) => this.onTranslatorState(state, msg),
          onProgress: progress => {
            this.progress = {done: progress.done, total: progress.total};
          },
          onResult: list => {
            this.dstList.push(...list);
          }
        });
      }
      this.translator.start();
      return true;
    },
    /**
     * 处理字幕翻译任务的状态变化，更新按钮状态、进度并弹出完成/错误提示
     * - running：正在翻译，翻译按钮显示暂停图标
     * - paused：已暂停，保留进度悬浮窗，允许导出已有译文
     * - completed：翻译完成，弹出提示并隐藏进度悬浮窗
     * - error：出错停止，提示出错位置，点击翻译可继续
     * - stopped：任务被取消，重置按钮状态
     * @param {string} state 状态：running/paused/completed/error/stopped
     * @param {string} [msg] 出错信息
     * @returns {void}
     */
    onTranslatorState(state, msg) {
      if (state === 'running') {
        this.isTranslating = true;
        this.isPaused = false;
      } else if (state === 'paused') {
        this.isTranslating = false;
        this.isPaused = true;
      } else if (state === 'completed') {
        this.isTranslating = false;
        this.isPaused = false;
        const total = this.srcList.length;
        this.progress = {done: total, total: total};
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '翻译完成',
            message: `已完成全部 ${total} 条字幕的翻译。`,
            buttons: ['关闭'],
            type: 'info',
            noLink: true
          }
        });
      } else if (state === 'error') {
        this.isTranslating = false;
        this.isPaused = false;
        // translator.nextIndex 是下一条待翻译的索引，+1 显示为字幕序号
        const position = this.translator === null ? 1 : this.translator.nextIndex + 1;
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '字幕翻译出错',
            message: `第 ${position} 条字幕翻译失败：${msg}\n\n已翻译的内容已保留，点击翻译按钮可以从中断的位置继续翻译。`,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
      } else if (state === 'stopped') {
        // 任务被清空或页面销毁时停止
        this.isTranslating = false;
        this.isPaused = false;
      }
    },
    /**
     * 重置当前翻译任务和译文（切换接口、语言或重新选择字幕时调用）
     * 停止并丢弃当前任务，清空译文、进度与暂停状态，保留原文字幕列表。
     * @returns {void}
     */
    resetTranslation() {
      if (this.isTranslating) return;
      if (this.translator) {
        this.translator.stop();
        this.translator = null;
      }
      this.isPaused = false;
      this.dstList = [];
      this.progress = {done: 0, total: this.srcList.length};
    },
    /**
     * 翻译接口或语言改变后重置翻译进度
     * @returns {void}
     */
    onTranslationOptionsChange() {
      this.resetTranslation();
    },
    /**
     * 清空字幕和译文，停止当前翻译任务并重置为初始状态
     * 恢复文件选择引导，清空原字幕路径、译文、进度和暂停状态，效果与刚进入页面一致。
     * @returns {void}
     */
    clear() {
      if (this.isTranslating) return;
      if (this.translator) {
        this.translator.stop();
        this.translator = null;
      }
      this.srcList = [];
      this.dstList = [];
      this.subtitleFilePath = '';
      this.showGuide = true;
      this.isPaused = false;
      this.isTranslating = false;
      this.progress = {done: 0, total: 0};
    },
    /**
     * 显示字幕翻译结果导出菜单，把译文列表和原字幕路径传给主进程处理导出
     * @returns {boolean|void} 正在翻译或没有译文时返回 false
     */
    exportMenu() {
      if (this.isTranslating || this.dstList.length < 1) return false;
      // 获取菜单弹出的位置（导出按钮正下方）
      const rect = document.querySelector('#export-btn').getBoundingClientRect();
      window.electronAPI.ipcRenderer.send('exportSubtitleMenu', {
        x: rect.left - 46,
        y: rect.top + rect.height,
        list: this.dstList,
        filePath: this.subtitleFilePath
      });
    },
    /**
     * 调换原文语言和目标语言，调换后重置翻译进度
     * 原文语言为自动检测时无法调换。
     * @returns {boolean} 无法调换返回 false
     */
    swapLanguages() {
      if (this.languageSelected1 === 'auto') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '无法调换语言',
            message: '目标语言不能使用自动检测语言！',
            buttons: ['知道了'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }

      const srcLanguage = this.languageSelected1;
      const dstLanguage = this.languageSelected2;
      this.languageSelected1 = dstLanguage;
      this.languageSelected2 = srcLanguage;
      // 语言改变后清空旧译文，重新开始翻译
      this.onTranslationOptionsChange();
    },
    /**
     * 显示字幕翻译 API 选择菜单，切换接口后重新加载语言列表并重置翻译进度
     * @returns {Promise<void>}
     */
    async showSubtitleApiMenu() {
      // 获取菜单弹出的位置
      const rect = document.querySelector('#show-subtitle-api-menu-btn').getBoundingClientRect();
      const result = await window.electronAPI.ipcRenderer.invoke('showTranslationApiMenu', {
        x: rect.left,
        y: rect.top + rect.height,
        defaultLabel: this.providerName[this.provider]
      });
      // 如果直接关闭菜单，没有选择
      if (result === null) return;
      // 获取选择的提供商
      Object.keys(this.providerName).forEach(key => {
        if (this.providerName[key] === result) this.provider = key;
      });
      // 重新设置语言选择列表
      this.setLanguageList(this.provider);
      // 接口改变后清空旧的译文，重新开始翻译
      this.onTranslationOptionsChange();
      // 记住本次使用的 API 和语言
      this.setLastSubtitleOptions();
    },
    /**
     * 记住上次使用的字幕翻译选项
     * @returns {void}
     */
    setLastSubtitleOptions() {
      const options = {
        languageSelected1: this.languageSelected1,
        languageSelected2: this.languageSelected2,
        provider: this.provider
      };
      localStorage.setItem('subtitleTranslationOptions', JSON.stringify(options));
    },
    /**
     * 获取上次使用的字幕翻译选项
     * @returns {boolean}
     */
    getLastSubtitleOptions() {
      let options = localStorage.getItem('subtitleTranslationOptions');
      if (options === undefined || options === null) return false;
      options = JSON.parse(options);
      // 检查数据完整性
      if (
        options.languageSelected1 === undefined ||
        options.languageSelected2 === undefined ||
        options.provider === undefined
      ) {
        return false;
      }
      // 设置上次使用的提供商
      this.provider = options.provider;
      // 加载语言选择列表
      this.setLanguageList(this.provider);
      // 设置上次使用的语言
      this.languageSelected1 = options.languageSelected1;
      this.languageSelected2 = options.languageSelected2;
      return true;
    },
    /**
     * 根据 API 接口设置语言选择列表
     * @param {String} provider 提供商
     */
    setLanguageList(provider = 'baidu') {
      // 加载原文语言
      if (provider === 'hymt3') {
        // Hy-MT3 不需要选择原文语言
        this.languageList1 = [{name: '自动检测语言', code: 'auto'}];
      }else {
        this.languageList1 = languageList[provider];
      }
      // 加载译文语言，过滤自动检测语言
      this.languageList2 = languageList[provider].filter(item => item.code !== 'auto');
      // 根据提供商更改默认语言的选项
      if (provider === 'xunfei') {
        // 讯飞
        this.languageSelected1 = 'en';
        this.languageSelected2 = 'cn';
      }else if (provider === 'youdao') {
        // 有道
        this.languageSelected1 = 'auto';
        this.languageSelected2 = 'zh-CHS';
      }else if (provider === 'hymt3') {
        // Hy-MT3
        this.languageSelected1 = 'auto';
        this.languageSelected2 = '简体中文';
      }else {
        // 其它
        this.languageSelected1 = 'auto';
        this.languageSelected2 = 'zh';
      }
      // 设置标题栏
      document.title = `字幕翻译 - ${this.providerName[this.provider]} - OCRanslate`;
    }
  },
  created() {
    document.title = '字幕翻译 - OCRanslate';
    // 当前字幕翻译任务实例（不需要响应式，页面销毁前停止）
    this.translator = null;

    // 尝试获取和设置上次使用的字幕翻译选项
    if (!this.getLastSubtitleOptions()) {
      // 如果没有数据或出错就根据默认的提供商加载语言选择列表
      this.setLanguageList(this.provider);
    }
  },
  beforeDestroy() {
    // 页面销毁时停止正在进行的翻译任务，避免后台继续请求
    if (this.translator) {
      this.translator.stop();
      this.translator = null;
    }
  }
}
</script>

<style scoped>
#subtitle-page {
  height: 100%;
  flex-direction: column;
  display: flex;
}
/*顶部工具栏区域*/
#subtitle-page .toolbar {
  /*左右两列等宽，保证中间的语言选择区域始终精确居中*/
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  border-bottom: 1px solid #EEEEEE;
  -webkit-user-select: none;
  user-select: none;
}
/*工具栏左侧按钮靠左，右侧按钮靠右*/
#subtitle-page .toolbar .btn-box-left {
  justify-self: start;
}
#subtitle-page .toolbar .btn-box-right {
  justify-self: end;
}
/*工具栏的按钮*/
#subtitle-page .toolbar button {
  transition: 0.3s;
  display: flex;
  align-items: center;
}
#subtitle-page .toolbar button svg {
  width: 18px;
  height: 18px;
  margin-right: 4px;
}
#subtitle-page .toolbar button:focus {
  box-shadow: none;
  color: #409EFF;
}
#subtitle-page .toolbar button:hover {
  color: #409EFF;
}
/*语言选择区域*/
#subtitle-page .toolbar .language-box {
  width: 360px;
  display: flex;
  justify-content: center;
  align-items: center;
}

/*字幕文件选择和译文显示区域*/
#subtitle-page .subtitle-box {
  display: flex;
  justify-content: flex-start;
  width: 100%;
  flex: 1;
  overflow: hidden;
  position: relative;
}
#subtitle-page .original-box,
#subtitle-page .result-box {
  width: 50%;
  height: 100%;
  display: block;
  position: relative;
}
#subtitle-page .result-box {
  overflow: hidden;
}
#subtitle-page .original-box {
  overflow: hidden;
  -webkit-user-select: none;
  user-select: none;
}
#subtitle-file-select-btn {
  width: 100%;
  height: 100%;
}
/*字幕文件选择指引*/
#subtitle-file-select-btn .guide {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 90%;
}
#subtitle-file-select-btn .guide svg {
  width: 100px;
  height: 100px;
  color: #9AA0A6;
}
#subtitle-file-select-btn .guide p {
  font-size: 16px;
}
/*原文字幕表格和译文字幕表格*/
#subtitle-page .src-table-box,
#subtitle-page .dst-table-box {
  width: 100%;
  height: 100%;
  overflow: auto;
}
#subtitle-page .subtitle-table {
  width: 100%;
  min-width: 480px;
  margin-bottom: 0;
  table-layout: fixed;
}
#subtitle-page .subtitle-table thead th {
  position: sticky;
  top: 0;
  background: #FFFFFF;
  z-index: 1;
  white-space: nowrap;
}
#subtitle-page .subtitle-table .col-num {
  width: 56px;
  min-width: 56px;
  text-align: center;
}
#subtitle-page .subtitle-table .col-time {
  width: 210px;
  min-width: 210px;
  white-space: nowrap;
  font-size: 13px;
  color: #636D7E;
}
#subtitle-page .subtitle-table .col-content {
  min-width: 214px;
  white-space: pre-line;
  word-break: break-word;
}
/*提交翻译按钮*/
#submit-translate-btn {
  position: absolute;
  right: 24px;
  bottom: 24px;
  border-radius: 50%;
  width: 38px;
  height: 38px;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #F9F9F9;
}
#submit-translate-btn svg {
  width: 24px;
  height: 24px;
}
#submit-translate-btn:disabled {
  opacity: 0.5;
}
/*翻译进度悬浮窗*/
#subtitle-page .progress-float {
  position: absolute;
  right: 24px;
  bottom: 74px;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 10px;
  background: #FFFFFF;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
  font-size: 13px;
  color: #636D7E;
  pointer-events: none;
  -webkit-user-select: none;
  user-select: none;
}
#subtitle-page .progress-float .progress-percent {
  font-size: 15px;
  font-weight: 700;
  color: #2780E3;
}
#subtitle-page .progress-float .progress-paused {
  padding: 1px 6px;
  border-radius: 4px;
  background: #F9F9F9;
  color: #9AA0A6;
  font-size: 12px;
}
</style>
