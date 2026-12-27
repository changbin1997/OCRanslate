<template>
  <div id="translation-page">
    <div role="toolbar" class="toolbar px-1">
      <!--原文操作区域-->
      <div class="btn-group btn-box">
        <button type="button" title="清空原文和译文" class="btn" :disabled="originalText.length < 1 && resultText.length < 1" @click="clear">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="avcclose"><path id="stroke1" d="M16.9503 7.05029L12.0005 12M12.0005 12L7.05078 16.9498M12.0005 12L16.9503 16.9498M12.0005 12L7.05078 7.05029" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>清空</span>
        </button>
        <button type="button" :class="{'text-primary': favorite}"  title="把本次翻译添加到收藏" class="btn" :disabled="translationResult === null" @click="addToFavorites">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="cwastar-1"><path id="fill1" d="M12 3L15.2292 8.52274L21.5 9.87539L17.225 14.6413L17.8713 21L12 18.4227L6.12868 21L6.775 14.6413L2.5 9.87539L8.77077 8.52274L12 3Z" fill="transparent" mask="url(#t-icon-star-1-overlap-fill1)"/><path id="stroke1" d="M12 3L15.2292 8.52274L21.5 9.87539L17.225 14.6413L17.8713 21L12 18.4227L6.12868 21L6.775 14.6413L2.5 9.87539L8.77077 8.52274L12 3Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>收藏</span>
        </button>
        <button type="button" title="API选择" class="btn" @click="showTranslationApiMenu" id="show-translation-api-menu-btn">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="adeapp"><g id="adefill1" mask="url(#t-icon-app-overlap-fill1)"><path d="M3 3H10V10H3V3ZM14 14H21V21H14V14ZM3 14H10V21H3V14Z" id="fill1" fill="transparent"/></g><path id="fill2" d="M21.5 6.5C21.5 8.70914 19.7091 10.5 17.5 10.5C15.2909 10.5 13.5 8.70914 13.5 6.5C13.5 4.29086 15.2909 2.5 17.5 2.5C19.7091 2.5 21.5 4.29086 21.5 6.5Z" fill="transparent" mask="url(#t-icon-app-overlap-fill2)"/><g id="adestroke1"><path d="M3 3H10V10H3V3ZM14 14H21V21H14V14ZM3 14H10V21H3V14Z" id="stroke1" stroke-width="2" stroke="currentColor"/></g><path id="stroke2" d="M21.5 6.5C21.5 8.70914 19.7091 10.5 17.5 10.5C15.2909 10.5 13.5 8.70914 13.5 6.5C13.5 4.29086 15.2909 2.5 17.5 2.5C19.7091 2.5 21.5 4.29086 21.5 6.5Z" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>接口</span>
        </button>
      </div>
      <!--翻译语言选择区域-->
      <div class="language-box">
        <select class="form-select form-select-sm" v-model="languageSelected1" aria-label="原文语言" title="原文语言">
          <option v-for="item of languageList1" :key="item.code" v-bind:value="item.code">{{item.name}}</option>
        </select>
        <button type="button" class="btn btn-sm" @click="swapLanguages" aria-label="调换原文语言和目标语言" title="调换原文语言和目标语言">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="adzarrow-left-right-1"><path id="stroke1" d="M15.5 4L19 7.5L15.5 11M17.75 7.5H5.5M8.5 20L5 16.5L8.5 13M6.25 16.5H18.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
        </button>
        <select class="form-select form-select-sm" v-model="languageSelected2" aria-label="译文语言" title="译文语言">
          <option v-for="item of languageList2" :key="item.code" v-bind:value="item.code">{{item.name}}</option>
        </select>
      </div>
      <!--译文操作区域-->
      <div class="btn-group btn-box">
        <button type="button" title="朗读译文" class="btn" :disabled="resultText.length < 1" @click="toggleVoice">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="cvtsound"><path id="fill1" d="M14.0002 21L5.99902 16.5V7.5L14.0002 3V21Z" fill="transparent" mask="url(#t-icon-sound-overlap-fill1)"/><path id="fill2" d="M2 16.5L2 7.5H5.99882L5.99882 16.5L2 16.5Z" fill="transparent" mask="url(#t-icon-sound-overlap-fill2)"/><path id="stroke1" d="M5.99882 16.5L2 16.5L2 7.5H5.99882M5.99882 16.5L14 21V3L5.99882 7.5M5.99882 16.5L5.99882 7.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M17.9902 13.5059C18.3184 13.0719 18.4961 12.5428 18.4963 11.9987C18.4965 11.4546 18.3192 10.9254 17.9913 10.4912M20.7813 15.618C21.5689 14.5765 21.9953 13.3066 21.9957 12.0008C21.9962 10.6951 21.5707 9.42481 20.7838 8.38281" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>朗读</span>
        </button>
        <button type="button" title="拷贝译文" class="btn" :disabled="resultText.length < 1" @click="copyText">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="aydcopy"><path id="fill1" d="M10 10H21V21H10z" fill="transparent" mask="url(#t-icon-copy-overlap-fill1)"/><path id="stroke1" d="M10 10H21V21H10V10Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M14 6.5V3L3 3L3 14H6.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>拷贝</span>
        </button>
        <button type="button" title="把本次翻译导出为 TXT 或 HTML" class="btn" @click="exportMenu" id="export-btn" :disabled="resultText.length < 1">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="bgifile-export"><path id="stroke1" d="M20 11V7L15 2H4V22H10M14 2V8H20" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M19.0419 22.502L22.5021 19.0019L19.0419 15.502M21.3 19.002H13.998" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>导出</span>
        </button>
      </div>
    </div>
    <!--输入和译文显示区域-->
    <div class="text-box">
      <div class="original-box">
        <textarea @drop="dragFile" @dragover="preventDefault"  class="form-control border-0" placeholder="请输入要翻译的内容" aria-label="原文" v-model="originalText" @contextmenu="contextMenu"></textarea>
        <button id="submit-translate-btn" class="shadow-sm border" title="翻译" aria-label="翻译" @click="submit" :disabled="disabledSubmitBtn">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="aeqarrow-right"><path id="stroke1" d="M13 17.5L18.5 12L13 6.5M17.25 12L4.25 12" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
        </button>
      </div>
      <div class="result-box">
        <textarea class="form-control border-top-0 border-bottom-0 border-end-0" aria-label="译文" v-model="resultText"  @contextmenu="contextMenu"></textarea>
      </div>
    </div>
    <div id="sr-live" aria-live="assertive" aria-atomic="true" v-html="announce"></div>
  </div>
</template>

<script>
import Voice from './../modules/voice';
import languageList from './../modules/language-list';

export default {
  name: 'translation-page',
  data() {
    return {
      languageSelected1: 'auto',
      languageSelected2: 'zh',
      languageList1: [],
      languageList2: [],
      resultText: '',
      originalText: '',
      disabledSubmitBtn: false,
      voice: null,
      voiceSpeaking: false,
      available: {baidu: false, tencent: false, xunfei: false, ali: false, youdao: false, hymt3: true},
      translationResult: null,
      favorite: false,
      favoriteId: null,
      providerName: {baidu: '百度翻译', tencent: '腾讯翻译', xunfei: '讯飞翻译', youdao: '有道翻译', ali: '阿里翻译', hymt3: 'Hy-MT3（离线翻译）'},
      announce: '',
      provider: 'baidu'
    }
  },
  methods: {
    /**
     * 调换原文语言和目标语言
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
    },
    /**
     * 显示翻译 API 选择菜单
     */
    async showTranslationApiMenu() {
      // 获取菜单弹出的位置
      const rect = document.querySelector('#show-translation-api-menu-btn').getBoundingClientRect();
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
    },
    /**
     * 删除已收藏的翻译记录
     * @returns {Promise<void|false>} 若无收藏 ID 或删除出错则返回 false，否则返回 void
     */
    async deleteFavorite() {
      if (this.favoriteId === null) return false;
      const deleteResult = await window.electronAPI.ipcRenderer.invoke('deleteFavorite', this.favoriteId);
      // 删除出错
      if (deleteResult.result !== 'success') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '删除数据出错',
            message: deleteResult.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }

      await window.electronAPI.ipcRenderer.invoke('dialog', {
        name: 'showMessageBox',
        options: {
          title: '完成',
          message: '您刚才添加到收藏的翻译已成功移除。',
          buttons: ['关闭'],
          type: 'info',
          noLink: true
        }
      });

      this.favoriteId = null;
      this.favorite = false;
    },
    /**
     * 添加翻译结果到收藏或从收藏中移除
     * @returns {Promise<void|false>} 若无翻译结果则返回 false，否则返回 void
     */
    async addToFavorites() {
      if (this.translationResult === null) return false;
      // 如果已经收藏就移除收藏
      if (this.favorite) {
        this.deleteFavorite();
      }else {
        // 发送 IPC 请求
        const result = await window.electronAPI.ipcRenderer.invoke('addToFavorites', this.translationResult);
        // 是否添加成功
        if (result.result === 'success') {
          window.electronAPI.ipcRenderer.invoke('dialog', {
            name: 'showMessageBox',
            options: {
              title: '完成',
              message: '本次翻译已添加到收藏，您可以在左侧的收藏中查看翻译收藏。',
              buttons: ['关闭'],
              type: 'info',
              noLink: true
            }
          });
          this.favorite = true;
          this.favoriteId = result.id;
        }else {
          window.electronAPI.ipcRenderer.invoke('dialog', {
            name: 'showMessageBox',
            options: {
              title: '添加数据出错',
              message: result.msg,
              buttons: ['关闭'],
              type: 'error',
              noLink: true
            }
          });
        }
      }
    },
    /**
     * 显示翻译结果导出菜单
     * @param {MouseEvent} ev 事件对象（未实际使用）
     * @returns {void|false} 若无翻译结果则返回 false，否则无返回值
     */
    exportMenu() {
      if (this.translationResult === null) return false;
      // 获取翻译结果
      const exportResult = {
        to: this.translationResult.to,
        from: this.translationResult.from,
        trans_result: this.translationResult.trans_result
      };
      // 设置语言名称
      let from = this.languageList1.find(item => item.code === exportResult.from);
      // 如果找不到原文的语言名称
      if (from === undefined) from = {code: exportResult.from, name: exportResult.from};
      const to = this.languageList1.find(item => item.code === exportResult.to);
      exportResult.from = `${from.name}（${from.code}）`;
      exportResult.to = `${to.name}（${to.code}）`;
      // 获取菜单弹出的位置
      const rect = document.querySelector('#export-btn').getBoundingClientRect();
      window.electronAPI.ipcRenderer.send('exportTranslationMenu', {
        x: rect.left - 46,
        y: rect.top + rect.height,
        result: exportResult
      });
    },
    /**
     * 处理拖拽文件事件，将文件内容读取并作为原文
     * @param {DragEvent} ev 拖拽事件对象
     * @returns {void|false} 若文件过大或读取出错则返回 false，否则无返回值
     */
    dragFile(ev) {
      ev.preventDefault();
      ev.stopPropagation();
      // 清空内容
      this.clear();
      // 获取文件
      const file = ev.dataTransfer.files[0];

      // 如果文件大小达到 10K 就显示警告
      if (file.size >= 10240 && file.size < 51200) {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '文件过大',
            message: '您选择的文件大小已经达到 10KB，大多数翻译 API 的字符数上线是 5000，您的字符数可能会超出限制！',
            buttons: ['知道了'],
            type: 'warning',
            noLink: true
          }
        });
      }else if (file.size >= 51200) {
        // 文件达到 50K 就不再往下执行
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '文件过大',
            message: '您选择的文件已经达到 50KB，已经超出了大多数翻译 API 的字符数限制！',
            buttons: ['知道了'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }

      // 读取文件
      const reader = new FileReader();
      reader.readAsText(file);

      reader.addEventListener('load', fileEv => {
        this.originalText = fileEv.target.result;
      });
    },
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
     * 提交翻译请求并处理翻译结果
     * @returns {Promise<void|false>} 若出错或无翻译内容则返回 false，否则返回 void
     */
    async submit() {
      // 正在朗读时先停止朗读
      if (this.voiceSpeaking) this.stopVoice();
      // 记住本次使用的翻译选项
      this.setLastTranslationOptions();
      // 重置翻译结果和翻译收藏
      this.translationResult = null;
      this.favorite = false;
      this.favoriteId = null;
      // 清空翻译结果
      this.resultText = '';
      // 如果没有填写 API 密钥就弹出提示
      if (!this.available[this.provider]) {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '没有填写 API 密钥',
            message: `您还没有填写 ${this.providerName[this.provider]} 的 API 密钥信息，目前 ${this.providerName[this.provider]} 暂不可用，请在设置中填写 ${this.providerName[this.provider]} 的 API 密钥信息！`,
            buttons: ['知道了'],
            type: 'info',
            noLink: true
          }
        });
        return false;
      }
      // 翻译内容是否为空
      if (this.originalText === '') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '翻译内容为空！',
            message: '翻译内容不能为空，请输入要翻译的内容！',
            buttons: ['关闭'],
            type: 'error',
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
      // 需要提交翻译的内容
      const submitData = {
        q: this.originalText,
        from: this.languageSelected1,
        to: this.languageSelected2,
        options: this.$store.state.options,
        provider: this.provider
      };
      // 禁用翻译按钮
      this.disabledSubmitBtn = true;
      // 提交翻译请求
      const result = await window.electronAPI.ipcRenderer.invoke('translation', submitData);
      this.disabledSubmitBtn = false;
      // 是否翻译出错
      if (result.result !== 'success') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '翻译出错',
            message: result.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }
      // 显示译文
      if (this.provider === 'hymt3') {
        if (result.dst !== undefined) this.resultText = result.dst;
        // 让屏幕阅读器朗读译文
        this.announce = this.resultText.replace('\n', '<br />');
        // 暂存一份翻译结果，用于收藏
        this.translationResult = {
          src: this.originalText,
          dst: this.resultText,
          from: this.languageList1.find(val => val.code === this.languageSelected1).name,
          to: this.languageSelected2,
          provider: this.provider
        };
      }else {
        const resultList = [];
        result.data.trans_result.forEach(val => {
          resultList.push(val.dst);
        });
        this.resultText = resultList.join("\n");
        // 让屏幕阅读器朗读译文
        this.announce = resultList.join('<br />');
        // 暂存一份翻译结果，用于收藏
        this.translationResult = {
          src: this.originalText,
          dst: this.resultText,
          from: this.languageList1.find(val => val.code === result.data.from).name,
          to: this.languageList2.find(val =>  val.code === result.data.to).name,
          provider: this.provider
        };
      }
      // 如果开启了翻译完成后自动朗读就朗读译文
      if (this.$store.state.auto === '识别完成后自动翻译和朗读译文') {
        this.startVoice(this.resultText);
      }
      // 清除自动执行
      this.$store.commit('changeAuto', '');
    },
    /**
     * 清空翻译内容、结果、收藏状态和自动执行状态
     * @returns {void}
     */
    clear() {
      // 正在朗读时先停止朗读
      this.stopVoice();
      this.resultText = '';
      this.originalText = '';
      this.translationResult = null;
      this.favorite = false;
      this.favoriteId = null;
      this.$store.commit('changeAuto', '');
      this.announce = '';
    },
    /**
     * 切换译文朗读状态：未朗读时开始朗读，正在朗读时停止朗读
     * @returns {void|false} 若无译文返回 false，否则无返回值
     */
    toggleVoice() {
      if (this.resultText === '') return false;
      // 正在朗读时再次点击则停止朗读
      if (this.voiceSpeaking) {
        this.stopVoice();
        return;
      }
      this.startVoice(this.resultText);
    },
    /**
     * 停止语音朗读并重置朗读状态
     * @returns {void}
     */
    stopVoice() {
      // 语音实例未初始化时跳过，避免报错
      if (this.voice !== null && this.voice !== undefined) this.voice.stop();
      this.voiceSpeaking = false;
    },
    /**
     * 启动文本语音朗读，支持自动选择或指定语音库
     * @param {string} text 要朗读的文本内容
     * @param {string} type 朗读类型，'original' 为原文，'result' 为译文
     * @returns {void|false} 若无音频库或文本为空则返回 false，否则无返回值
     */
    startVoice(text) {
      if (text === '') return false;
      let language = '';

      // 如果设置了自动选择语音库
      if (this.$store.state.options.translationVoiceLibrarySelected === 'auto') {
        // 获取译文语言名称
        if (this.translationResult === null) return false;
        language = this.languageList1.find(item => {
          return item.code === this.translationResult.to;
        });

        // 寻找指定语言的语音库
        if (!this.voice.changeLanguage(language.code)) {
          window.electronAPI.ipcRenderer.invoke('dialog', {
            name: 'showMessageBox',
            options: {
              title: '没有适合的语音库',
              message: `您的电脑上缺少 ${language.name} 的语音库！`,
              buttons: ['关闭'],
              type: 'error',
              noLink: true
            }
          });
          return false;
        }
      }else {
        // 指定语音库
        if (!this.voice.changeVoiceLibrary(this.$store.state.options.translationVoiceLibrarySelected)) {
          window.electronAPI.ipcRenderer.invoke('dialog', {
            name: 'showMessageBox',
            options: {
              title: '没有适合的语音库',
              message: `您设置的语音库 ${this.$store.state.options.translationVoiceLibrarySelected} 在您的电脑上无法找到！`,
              buttons: ['关闭'],
              type: 'error',
              noLink: true
            }
          });
          return false;
        }
      }

      // 开始朗读
      const started = this.voice.start({
        text: text,
        start: () => {
          this.voiceSpeaking = true;
        },
        stop: () => {
          this.voiceSpeaking = false;
        }
      });
      // 开始朗读成功后立即标记为朗读中，避免开始事件触发前再次点击无法停止
      if (started) this.voiceSpeaking = true;
    },
    /**
     * 将译文复制到系统剪贴板
     * @returns {void|false} 若无译文则返回 false，否则无返回值
     */
    copyText() {
      if (this.resultText === '') return false;
      // 发送拷贝请求
      window.electronAPI.ipcRenderer.invoke('copy-text', this.resultText);
    },
    /**
     * 检查各翻译 API 提供商的密钥是否已填写
     * @returns {void}
     */
    apiInit() {
      // 检查百度 API 密钥
      if (
          this.$store.state.options.baiduTranslationAppID !== '' &&
          this.$store.state.options.baiduTranslationApiKey !== ''
      ) {
        this.available.baidu = true;
      }
      // 检查腾讯 API 密钥
      if (
          this.$store.state.options.tencentOcrAppID !== '' &&
          this.$store.state.options.tencentOcrSecretID !== '' &&
          this.$store.state.options.tencentOcrSecretKey !== ''
      ) {
        this.available.tencent = true;
      }
      // 检查讯飞 API 密钥
      if (
          this.$store.state.options.xunfeiOcrAPPId !== '' &&
          this.$store.state.options.xunfeiOcrAPISecret !== '' &&
          this.$store.state.options.xunfeiOcrAPIKey !== ''
      ) {
        this.available.xunfei = true;
      }
      // 检查有道 API 密钥
      if (
          this.$store.state.options.youdaoOcrAppID !== '' &&
          this.$store.state.options.youdaoOcrAppKey !== ''
      ) {
        this.available.youdao = true;
      }
      // 检查阿里 API 密钥
      if (
          this.$store.state.options.aliyunAccessKeyID !== '' &&
          this.$store.state.options.aliyunAccessKeySecret !== ''
      ) {
        this.available.ali = true;
      }
      // 如果当前使用的 API 还没有填写密钥就弹出提示
      if (!this.available[this.provider]) {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '没有填写 API 密钥',
            message: `您当前使用的翻译引擎是 ${this.providerName[this.provider]}，您还没有填写 ${this.providerName[this.provider]} 的 API 密钥信息，请在设置中填写 ${this.providerName[this.provider]} 的 API 密钥信息！`,
            buttons: ['知道了'],
            type: 'info',
            noLink: true
          }
        });
      }
    },
    /**
     * 检查并执行自动翻译，通常由 OCR 识别完成后触发
     * @returns {void}
     */
    autoTranslation() {
      if (this.$route.query.type !== 'OCR翻译') return;
      if (this.$store.state.translation === null || this.$store.state.translation === '') return;
      // 把 Vuex 中的需要翻译的内容添加到原文输入框
      this.originalText = this.$store.state.translation;
      // 清空 Vuex 中存储的需要翻译的内容
      this.$store.commit('changeTranslation', null);
      // 如果开启了自动翻译就提交翻译
      if (this.$store.state.auto === '识别完成后自动翻译和朗读译文') {
        this.submit();
      }
    },
    /**
     * 显示文本框的上下文菜单（右键菜单）
     * @param {MouseEvent} ev 鼠标事件对象
     * @returns {void}
     */
    contextMenu(ev) {
      ev.preventDefault();
      const client = {
        x: ev.clientX,
        y: ev.clientY
      };
      window.electronAPI.ipcRenderer.send('contextMenu', client);
    },
    /**
     * 记住上次使用的翻译选项
     */
    setLastTranslationOptions() {
     const options = {
       languageSelected1: this.languageSelected1,
       languageSelected2: this.languageSelected2,
       provider: this.provider
     };
     localStorage.setItem('translationOptions', JSON.stringify(options));
    },
    /**
     * 获取上次使用的翻译选项
     * @returns {boolean}
     */
    getLastTranslationOptions() {
      // 从 localStorage 读取翻译选项
      let options = localStorage.getItem('translationOptions');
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
      document.title = `翻译 - ${this.providerName[this.provider]} - OCRanslate`;
    },
  },
  created() {
    document.title = '翻译 - OCRanslate';

    // 初始化语音
    this.voice = new Voice({
      volume: this.$store.state.options.translationVoiceVolume / 10,
      speed: this.$store.state.options.translationVoiceSpeed
    });

    // 尝试获取和设置上次使用的翻译选项
    if (!this.getLastTranslationOptions()) {
      // 如果没有数据或出错就根据默认的提供商加载语言选择列表
      this.setLanguageList(this.provider);
    }
    
    // 检查 API 密钥
    this.apiInit();
    // 如果路由中包含 OCR 翻译
    if (this.$route.query.type === 'OCR翻译') {
      this.autoTranslation();
    }

    // 监听本地 HY-MT3 LLM 的流式输出
    window.electronAPI.onResponse('llmResult', (ev, args) => {
      if (typeof args === 'string') {
        this.resultText += args;
      }
    });
  },
  beforeDestroy() {
    // preload.js 中的 removeListener 按频道移除通过 on / onResponse 注册的监听
    window.electronAPI.ipcRenderer.removeListener('llmResult');
  },
  watch: {
    // 监听路由参数变化
    $route(to, from) {
      if (to.path === from.path && to.name === from.name) {
        if (to.query !== from.query) {
          // 检查路由是否有 OCR翻译
          if (to.query.type === 'OCR翻译') {
            this.autoTranslation();
          }
        }
      }
    }
  }
}
</script>

<style scoped>
#translation-page {
  height: 100%;
  flex-direction: column;
  display: flex;
}
/*顶部工具栏区域*/
#translation-page .toolbar {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid #EEEEEE;
  -webkit-user-select: none;
  user-select: none;
}
/*工具栏的按钮*/
#translation-page .toolbar button {
  transition: 0.3s;
  display: flex;
  align-items: center;
}
#translation-page .toolbar button svg {
  width: 18px;
  height: 18px;
  margin-right: 4px;
}
#translation-page .toolbar button:focus {
  box-shadow: none;
  color: #409EFF;
}
#translation-page .toolbar button:hover {
  color: #409EFF;
}
/*API选择的按钮图标需要稍微加大一些*/
#translation-page .toolbar .icon-app {
  font-size: 18px;
}
/*语言选择区域*/
#translation-page .toolbar .language-box {
  width: 360px;
  display: flex;
  justify-content: center;
  align-items: center;
}

/*输入和译文显示区域*/
#translation-page .text-box {
  display: flex;
  justify-content: flex-start;
  width: 100%;
  flex: 1;
  overflow: hidden;
}
#translation-page .original-box,#translation-page .result-box {
  width: 50%;
  height: 100%;
  display: block;
  position: relative;
}
#translation-page .text-box textarea {
  width: 100%;
  height: 100%;
  resize: none;
}
#translation-page .text-box textarea:focus {
  box-shadow: none;
}
/*用于屏幕阅读器朗读的元素*/
#sr-live {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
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
</style>