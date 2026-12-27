export default class Voice {
  synth = null;  // 合成器
  volume = 1;  // 音量
  speed = 1;  // 语速
  voiceLibrary = null;  // 语音库
  voiceLibraryName = '';  // 语音库名称
  utterThis = null;

  /**
   * 初始化语音合成
   * @param {Object} [config={}] 配置对象
   * @param {number} [config.volume] 音量（0-1）
   * @param {number} [config.speed] 语速（0-2）
   * @param {string} [config.voiceLibrary] 语音库名称
   */
  constructor(config = {}) {
    // 设置音量
    if (config.volume !== undefined) this.volume = config.volume;
    // 设置语速
    if (config.speed !== undefined) this.speed = config.speed;
    // 设置语音库名称
    if (config.voiceLibrary !== undefined) this.voiceLibraryName = config.voiceLibrary;
    // 初始化语音合成对象
    this.synth = window.speechSynthesis;
    // 延迟获取语音库（浏览器异步加载发音人列表）
    setTimeout(() => {
      this.resolveVoiceLibrary();
    }, 200);
    // 发音人列表加载完成时再次解析
    if (typeof this.synth.addEventListener === 'function') {
      this.synth.addEventListener('voiceschanged', () => {
        this.resolveVoiceLibrary();
      });
    }
  }

  /**
   * 解析语音库：优先使用指定发音人，否则自动查找支持中文的发音人
   * @returns {SpeechSynthesisVoice|undefined} 找到的发音人
   */
  resolveVoiceLibrary() {
    const voiceLibraryList = this.synth.getVoices();
    if (this.voiceLibraryName !== '') {
      // 找出设置的语音库
      this.voiceLibrary = voiceLibraryList.find(item => item.name === this.voiceLibraryName);
    } else {
      // 自动查找支持中文的语音库
      this.voiceLibrary = this.findChineseVoice(voiceLibraryList);
    }
    return this.voiceLibrary;
  }

  /**
   * 查找支持中文的发音人
   * @param {SpeechSynthesisVoice[]} voiceLibraryList 发音人列表
   * @returns {SpeechSynthesisVoice|undefined} 找到的中文发音人
   */
  findChineseVoice(voiceLibraryList) {
    const isChinese = (item) => /^(zh|cmn)([-_]|$)/i.test(item.lang || '');
    // 优先匹配简体中文
    return (
      voiceLibraryList.find(item => /^zh[-_]?CN$/i.test(item.lang || '')) ||
      voiceLibraryList.find(isChinese)
    );
  }

  /**
   * 寻找指定语言的语音库
   * @param {string} language 语言代码或名称
   * @returns {boolean} 返回是否找到指定语言的语音库
   */
  changeLanguage(language) {
    let exist = false;  // 如果找到指定语言的语音库就为 true
    const re = new RegExp(language, 'i');  // 匹配语音库的正则表达式
    const voiceLibraryList = this.synth.getVoices();  // 获取语音库列表
    this.voiceLibrary = voiceLibraryList.find(item => re.test(item.lang));
    if (this.voiceLibrary !== undefined) {
      this.voiceLibraryName = this.voiceLibrary.name;
      exist = true;
    }
    return exist;
  }

  /**
   * 更改语音库
   * @param {string} name 语音库名称
   * @returns {boolean} 返回是否更改成功
   */
  changeVoiceLibrary(name) {
    // 获取语音库列表
    const voiceLibraryList = this.synth.getVoices();
    this.voiceLibrary = voiceLibraryList.find(item => item.name === name);
    // 找不到语音库
    if (this.voiceLibrary === undefined) return false;
    this.voiceLibraryName = this.voiceLibrary.name;
    return true;
  }

  /**
   * 开始朗读文本
   * @param {Object} options 配置选项
   * @param {string} options.text 要朗读的文本内容
   * @param {Function} [options.start] 朗读开始的回调函数
   * @param {Function} [options.stop] 朗读停止的回调函数
   * @param {Function} [options.error] 出错时的回调函数
   * @returns {boolean} 返回是否开始朗读成功
   */
  start(options) {
    // 是否有合适的语音库
    if (this.voiceLibrary === undefined || this.voiceLibrary === null) {
      // 再尝试解析一次（防止 start 在延迟获取完成前被调用）
      this.resolveVoiceLibrary();
    }
    if (this.voiceLibrary === undefined || this.voiceLibrary === null) {
      if (typeof options.error === "function") {
        options.error('您的电脑上没有合适的语音库！');
      }
      return false;
    }
    // 如果正在朗读或队列中还有未播放的内容，先停止之前的朗读，避免重复播放
    if (this.synth.speaking || this.synth.pending) {
      this.stop();
    }
    // 创建本次朗读的语音实例
    this.utterThis = new SpeechSynthesisUtterance();
    // 设置合成的文本内容
    this.utterThis.text = options.text;
    // 设置语音库
    this.utterThis.voice = this.voiceLibrary;
    // 设置音量
    this.utterThis.volume = this.volume;
    // 设置语速
    this.utterThis.rate = this.speed;
    // 设置音调为中等
    this.utterThis.pitch = 1;
    // 朗读已开始
    this.utterThis.onstart = () => {
      if (typeof options.start === "function") {
        options.start();
      }
    }
    // 朗读已结束
    this.utterThis.onend = () => {
      if (typeof options.stop === "function") {
        options.stop();
      }
    }
    // 朗读出错（包括被浏览器中断）时也通知调用方已停止
    this.utterThis.onerror = () => {
      if (typeof options.stop === "function") {
        options.stop();
      }
    }
    // 开始朗读
    this.synth.speak(this.utterThis);
    return true;
  }

  /**
   * 停止朗读
   * @returns {void}
   */
  stop() {
    // 先移除回调，避免取消朗读时触发的 end / error 事件影响调用方的状态
    if (this.utterThis !== null) {
      this.utterThis.onstart = null;
      this.utterThis.onend = null;
      this.utterThis.onerror = null;
    }
    this.synth.cancel();
  }
}