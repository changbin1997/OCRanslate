<template>
  <div id="ocr-page">
    <div role="toolbar" class="toolbar px-1">
      <div class="btn-group btn-box">
        <button type="button" title="清除图片和识别结果" class="btn" @click="clear" :disabled="ocrText < 1">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="avcclose"><path id="stroke1" d="M16.9503 7.05029L12.0005 12M12.0005 12L7.05078 16.9498M12.0005 12L16.9503 16.9498M12.0005 12L7.05078 7.05029" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>清空</span>
        </button>
        <button type="button" title="朗读识别结果" class="btn" :disabled="ocrText < 1" @click="toggleVoice">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="cvtsound"><path id="fill1" d="M14.0002 21L5.99902 16.5V7.5L14.0002 3V21Z" fill="transparent" mask="url(#t-icon-sound-overlap-fill1)"/><path id="fill2" d="M2 16.5L2 7.5H5.99882L5.99882 16.5L2 16.5Z" fill="transparent" mask="url(#t-icon-sound-overlap-fill2)"/><path id="stroke1" d="M5.99882 16.5L2 16.5L2 7.5H5.99882M5.99882 16.5L14 21V3L5.99882 7.5M5.99882 16.5L5.99882 7.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M17.9902 13.5059C18.3184 13.0719 18.4961 12.5428 18.4963 11.9987C18.4965 11.4546 18.3192 10.9254 17.9913 10.4912M20.7813 15.618C21.5689 14.5765 21.9953 13.3066 21.9957 12.0008C21.9962 10.6951 21.5707 9.42481 20.7838 8.38281" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>朗读</span>
        </button>
        <button type="button" title="拷贝识别结果" class="btn" :disabled="ocrText < 1" @click="copyText">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="aydcopy"><path id="fill1" d="M10 10H21V21H10z" fill="transparent" mask="url(#t-icon-copy-overlap-fill1)"/><path id="stroke1" d="M10 10H21V21H10V10Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M14 6.5V3L3 3L3 14H6.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>拷贝</span>
        </button>
        <button type="button" title="把识别结果翻译为其它语言" class="btn" :disabled="ocrText < 1" @click="toTranslationPage">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="deitranslate"><path id="stroke1" d="M13 14H17M17 14H21M17 14V12.5M20 14C20 17.866 16.866 21 13 21M14.6736 17C15.7971 19.3649 18.2076 21 21 21M9 7.5V5C9 3.89543 8.10457 3 7 3H5C3.89543 3 3 3.89543 3 5V7.5M9 7.5V10M9 7.5H3M3 10V7.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M13 4.5H18C19.1046 4.5 20 5.39543 20 6.5V8M5 14V19C5 20.1046 5.89543 21 7 21H8.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>翻译</span>
        </button>
        <button type="button" title="把识别结果导出为 TXT 或 HTML" class="btn" id="export-btn" @click="exportMenu" :disabled="ocrText < 1">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="bgifile-export"><path id="stroke1" d="M20 11V7L15 2H4V22H10M14 2V8H20" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M19.0419 22.502L22.5021 19.0019L19.0419 15.502M21.3 19.002H13.998" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
          <span>导出</span>
        </button>
      </div>
      <div class="ocr-type-select">
        <label for="ocr-type-select" class="form-label me-2 mb-0">识别接口</label>
        <div>
          <select @change="changeTitle" v-model="ocrTypeSelectde" class="form-select-sm form-select" id="ocr-type-select" aria-label="识别接口">
            <option v-for="item of ocrType" :key="item.name" v-bind:value="item.name">{{item.name}}</option>
          </select>
        </div>
      </div>
    </div>
    <div class="ocr-box">
      <!--文件选择和图片显示区域-->
      <div class="ocr-img-box border-end">
        <!--图片加载完成后居中显示，支持滚轮缩放和鼠标拖动-->
        <img id="ocr-img" v-bind:src="imgOptions.url" v-bind:style="imageStyle" alt="用于识别的图片" v-if="imgOptions.show" draggable="false" @load="onImageLoad" @wheel.prevent="onImageWheel" @mousedown="onImageMouseDown" @dragstart.prevent>
        <div id="img-file-select-btn" tabindex="0" role="button" @click="showFileDialog" @dragover="preventDefault" @drop="dragFile" @keydown.enter="showFileDialog" v-show="showGuide">
          <div class="guide text-center">
            <svg class="mb-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512"><path d="M159 336l-39.5-39.5c-4.7-4.7-12.3-4.7-17 0l-39 39L63 448h256V304l-55.5-55.5c-4.7-4.7-12.3-4.7-17 0L159 336zm96-50.7l32 32V416H95.1l.3-67.2 15.6-15.6 48 48c20.3-20.3 77.7-77.6 96-95.9zM127 256c35.3 0 64-28.7 64-64s-28.7-64-64-64-64 28.7-64 64 28.7 64 64 64zm0-96c17.6 0 32 14.4 32 32s-14.4 32-32 32-32-14.4-32-32 14.4-32 32-32zm242.9-62.1L286 14C277 5 264.8-.1 252.1-.1H48C21.5 0 0 21.5 0 48v416c0 26.5 21.5 48 48 48h288c26.5 0 48-21.5 48-48V131.9c0-12.7-5.1-25-14.1-34zM256 32.5c2.8.7 5.3 2.1 7.4 4.2l83.9 83.9c2.1 2.1 3.5 4.6 4.2 7.4H256V32.5zM352 464c0 8.8-7.2 16-16 16H48c-8.8 0-16-7.2-16-16V48c0-8.8 7.2-16 16-16h176v104c0 13.3 10.7 24 24 24h104v304z"/></svg>
            <p class="mb-1">点击此处或把图片拖放到此处识别图片文字</p>
            <p>也可以使用 <b>Ctrl+V</b> 粘贴图片识别</p>
            <!--快捷键1相关的提示-->
            <div v-if="options.key1Enable">
              <p class="mb-1">
                快捷键
                <b>{{ options.key1Name }}</b>
                框选识别区域 + {{ options.key1Function }}
              </p>
              <p v-if="options.key1Auto !== '无'">{{ options.key1Auto }}</p>
            </div>
            <!--快捷键2相关的提示-->
            <div v-if="options.key2Enable">
              <p class="mb-1">
                快捷键
                <b>{{ options.key2Name }}</b>
                框选识别区域 + {{ options.key2Function }}
              </p>
              <p v-if="options.key2Auto !== '无'">{{ options.key2Auto }}</p>
            </div>
          </div>
        </div>
      </div>
      <div class="ocr-text-box">
        <textarea class="form-control border border-0" v-model="ocrText" aria-label="OCR识别结果" placeholder="此处会显示 OCR 识别结果" @contextmenu="contextMenu"></textarea>
      </div>
    </div>
    <div id="sr-live" aria-live="assertive" aria-atomic="true" v-html="announce"></div>
  </div>
</template>

<script>
import Voice from './../modules/voice';

export default {
  name: 'ocr-page',
  data() {
    return {
      ocrType: [
        {provider: 'baidu', name: '百度云通用文字识别（标准版）'},
        {provider: 'baidu', name: '百度云通用文字识别（高精度版）'},
        {provider: 'tencent', name: '腾讯云通用印刷体识别'},
        {provider: 'tencent', name: '腾讯云通用印刷体识别（高精度版）'},
        {provider: 'tencent', name: '腾讯云通用手写体识别'},
        {provider: 'tencent', name: '腾讯云广告文字识别'},
        {provider: 'tencent', name: '腾讯云通用印刷体识别（精简版）'},
        {provider: 'tencent', name: '腾讯云通用印刷体识别（高速版）'},
        {provider: 'xunfei', name: '科大讯飞通用文字识别'},
        {provider: 'youdao', name: '有道智云通用文字识别'},
        {provider: 'ali', name: '阿里云通用文字识别'},
        {provider: 'ali', name: '阿里云全文识别高精版'},
        {provider: 'tesseract', name: 'TesseractOCR（离线识别）'},
        {provider: 'paddle', name: 'PaddleOCR（离线识别）'}
      ],
      ocrTypeSelectde: '百度云通用文字识别（标准版）',
      showGuide: true,
      imgOptions: {show: false, url: ''},
      // 图片查看状态：默认尺寸、当前尺寸、位置、缩放比例及拖动记录
      imageView: {
        baseWidth: 0,
        baseHeight: 0,
        width: 0,
        height: 0,
        left: 0,
        top: 0,
        scale: 1,
        dragging: false,
        startX: 0,
        startY: 0,
        startLeft: 0,
        startTop: 0
      },
      ocrText: '',
      voice: null,
      voiceSpeaking: false,
      available: {
        baidu: false, 
        tencent: false, 
        detect: false, 
        xunfei: false, 
        youdao: false, 
        ali: false, 
        tesseract: true,
        tesseractSystem: true,
        paddle: true
      },
      announce: ''
    }
  },
  computed: {
    /**
     * 选项配置，主进程数据返回前 Vuex 中为 null，用空对象兜底避免模板读取属性报错
     * @returns {Object} 选项配置对象
     */
    options() {
      return this.$store.state.options || {};
    },
    /**
     * 图片的内联样式，由图片查看状态计算得到
     * @returns {Object} 包含宽、高和定位坐标（left/top）的样式对象
     */
    imageStyle() {
      return {
        width: this.imageView.width + 'px',
        height: this.imageView.height + 'px',
        left: this.imageView.left + 'px',
        top: this.imageView.top + 'px'
      };
    }
  },
  methods: {
    /**
     * 图片加载完成后计算默认显示尺寸并居中显示
     * 默认尺寸按父容器 94% 的区域等比缩放，作为缩放的最小尺寸
     * @param {Event} ev 图片 load 事件对象
     * @returns {void}
     */
    onImageLoad(ev) {
      const img = ev.target;
      const box = img.parentElement;
      // 图片加载异常时不做处理
      if (img.naturalWidth === 0 || img.naturalHeight === 0) return;
      // 父容器中用于显示图片的最大区域（宽高各占 94%）
      const maxWidth = box.clientWidth * 0.94;
      const maxHeight = box.clientHeight * 0.94;
      // 取较小的缩放比例，保证图片完整放入区域且不失真
      const ratio = Math.min(maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
      // 默认显示尺寸，同时作为缩小操作的下限
      this.imageView.baseWidth = img.naturalWidth * ratio;
      this.imageView.baseHeight = img.naturalHeight * ratio;
      // 每次加载都从默认尺寸和 1 倍缩放开始
      this.imageView.width = this.imageView.baseWidth;
      this.imageView.height = this.imageView.baseHeight;
      this.imageView.scale = 1;
      // 加载到新图片后重新居中
      this.centerImage(box);
    },
    /**
     * 将图片在父容器中上下左右居中，通过计算并设置 left 和 top 实现
     * @param {HTMLElement} box 图片父容器元素
     * @returns {void}
     */
    centerImage(box) {
      this.imageView.left = (box.clientWidth - this.imageView.width) / 2;
      this.imageView.top = (box.clientHeight - this.imageView.height) / 2;
    },
    /**
     * 鼠标滚轮缩放图片，以鼠标指针所在位置为锚点
     * 缩放不会低于默认显示尺寸，超出父容器的部分由 overflow 隐藏
     * @param {WheelEvent} ev 滚轮事件对象（默认滚动行为已由 .prevent 阻止）
     * @returns {void}
     */
    onImageWheel(ev) {
      const box = ev.currentTarget.parentElement;
      const rect = box.getBoundingClientRect();
      // 鼠标指针相对父容器的坐标
      const mouseX = ev.clientX - rect.left;
      const mouseY = ev.clientY - rect.top;
      // 缩放前鼠标在图片内的相对位置（0 到 1 之间）
      const offsetX = (mouseX - this.imageView.left) / this.imageView.width;
      const offsetY = (mouseY - this.imageView.top) / this.imageView.height;
      // 向上滚动放大，向下滚动缩小，最小比例为 1（即默认尺寸）
      const step = ev.deltaY < 0 ? 0.1 : -0.1;
      let scale = this.imageView.scale + step;
      if (scale < 1) scale = 1;
      // 限制最大缩放倍数，避免图片被放大到不可用
      if (scale > 10) scale = 10;
      this.imageView.scale = scale;
      this.imageView.width = this.imageView.baseWidth * scale;
      this.imageView.height = this.imageView.baseHeight * scale;
      // 保持鼠标指针仍指向图片上的同一位置
      this.imageView.left = mouseX - offsetX * this.imageView.width;
      this.imageView.top = mouseY - offsetY * this.imageView.height;
    },
    /**
     * 鼠标左键按下图片时开始拖动，记录起始坐标与起始位置
     * 在 document 上监听移动和抬起，避免鼠标移出图片后拖动中断
     * @param {MouseEvent} ev 鼠标事件对象
     * @returns {void}
     */
    onImageMouseDown(ev) {
      // 只响应鼠标左键
      if (ev.button !== 0) return;
      ev.preventDefault();
      this.imageView.dragging = true;
      this.imageView.startX = ev.clientX;
      this.imageView.startY = ev.clientY;
      this.imageView.startLeft = this.imageView.left;
      this.imageView.startTop = this.imageView.top;
      document.addEventListener('mousemove', this.onImageMouseMove);
      document.addEventListener('mouseup', this.onImageMouseUp);
    },
    /**
     * 鼠标移动时按位移量更新图片位置，不做边界限制
     * @param {MouseEvent} ev 鼠标事件对象
     * @returns {void}
     */
    onImageMouseMove(ev) {
      if (!this.imageView.dragging) return;
      this.imageView.left = this.imageView.startLeft + (ev.clientX - this.imageView.startX);
      this.imageView.top = this.imageView.startTop + (ev.clientY - this.imageView.startY);
    },
    /**
     * 鼠标抬起时结束拖动，并移除 document 上的临时监听
     * @returns {void}
     */
    onImageMouseUp() {
      this.imageView.dragging = false;
      document.removeEventListener('mousemove', this.onImageMouseMove);
      document.removeEventListener('mouseup', this.onImageMouseUp);
    },
    /**
     * 重置图片查看状态，便于下次加载图片时重新计算尺寸和位置
     * @returns {void}
     */
    resetImageView() {
      this.imageView.baseWidth = 0;
      this.imageView.baseHeight = 0;
      this.imageView.width = 0;
      this.imageView.height = 0;
      this.imageView.left = 0;
      this.imageView.top = 0;
      this.imageView.scale = 1;
      this.imageView.dragging = false;
      document.removeEventListener('mousemove', this.onImageMouseMove);
      document.removeEventListener('mouseup', this.onImageMouseUp);
    },
    /**
     * API 改变时，改变标题栏的标题
     */
    changeTitle() {
      document.title = `OCR文字识别 - ${this.ocrTypeSelectde} - OCRanslate`;
    },
    /**
     * 显示导出菜单
     * @description 如果有识别结果和图片，则获取导出按钮位置并发送导出菜单事件到主进程
     * @returns {void|false} 当没有识别结果或图片时返回 false，否则无返回值
     */
    exportMenu() {
      if (this.ocrText === '' || this.imgOptions.url === '') return false;

      const ocrResult = {text: this.ocrText, img: this.imgOptions.url};

      // 获取菜单弹出的位置
      const rect = document.querySelector('#export-btn').getBoundingClientRect();
      window.electronAPI.ipcRenderer.send('exportOcrMenu', {
        x: rect.left,
        y: rect.top + rect.height,
        result: ocrResult
      });
    },
    /**
     * 显示文件对话框并提交选中的图片文件进行识别
     * @description 若已选择文件则调用 `submit` 提交文件；若未填写 API 则返回 false
     * @returns {Promise<void|false>} 成功选择后返回 void，若 API 不可用则返回 false
     */
    showFileDialog() {
      // 清空内容
      if (!this.showGuide) this.clear();
      // 检查 API 是否可用
      if (!this.apiAvailable()) return false;
      // 请求显示文件对话框
      window.electronAPI.ipcRenderer.invoke('dialog', {
        name: 'showOpenDialog',
        options: {
          title: '图片文件选择',
          properties: ['openFile'],
          filters: [
            {name: '图片（image）', extensions: ['jpg', 'jpeg', 'png']}
          ]
        }
      }).then(result => {
        // 如果选择了文件
        if (result.filePaths.length) {
          this.submit(result.filePaths[0]);
        }
      })
    },
    /**
     * 处理文件拖拽事件并提交文件
     * @param {DragEvent} ev 拖拽事件对象
     * @returns {void|false} 如果 API 不可用返回 false，否则无返回值
     */
    dragFile(ev) {
      ev.preventDefault();
      ev.stopPropagation();
      // 清空内容
      if (!this.showGuide) this.clear();
      // 检查 API 是否可用
      if (!this.apiAvailable()) return false;
      // 获取拖拽进来的文件
      const file = ev.dataTransfer.files[0];
      if (file === undefined) return false;
      // 新版本 Electron 已移除 File.path，需要通过 preload 暴露的 getPathForFile 获取磁盘路径
      const fileName = window.electronAPI.getPathForFile(file);
      // 拿不到路径（例如拖进来的不是本地文件）就按不支持处理
      if (fileName === '') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '不支持的图片文件！',
            message: '无法读取该文件的路径，请使用文件选择或直接粘贴图片！',
            buttons: ['知道了'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }
      this.submit(fileName);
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
     * 提交图片文件并执行 OCR 识别流程
     * @param {string} fileName 要识别的图片文件路径
     * @returns {Promise<void|false>} 若文件非图片或识别出错则返回 false，否则返回 void
     */
    async submit(fileName) {
      // 记住当前使用的 API 接口,下次可以自动选中
      this.setLastOcrAPI();
      // 是否是图片
      const isImage = await window.electronAPI.ipcRenderer.invoke('isImage', fileName);
      // 如果不是图片就返回
      if (!isImage) {
        await window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '不支持的图片文件！',
            message: '您选择的图片文件暂不支持，目前只支持 jpg、jpeg、png 的图片！',
            buttons: ['知道了'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }
      // 显示图片
      this.showGuide = false;
      this.imgOptions.url = fileName;
      this.imgOptions.show = true;
      let base64 = fileName;
      // 如果不是 tesseractOCR
      if (this.ocrTypeSelectde !== 'TesseractOCR（离线识别）') {
        // 把图片转为 base64
        base64 = await window.electronAPI.ipcRenderer.invoke('fileToBase64', fileName);
      }
      // 获取图片后缀
      let imgType = fileName.match(/\.([^.]+)$/);
      imgType = imgType ? imgType[1] : 'png';
      // 要提交的数据
      const submitData = {
        type: this.ocrTypeSelectde,
        base64File: base64,
        options: this.$store.state.options,
        imgType: imgType.replace('.', '')
      };
      // 获取 OCR 提供商
      this.ocrType.forEach(item => {
        if (item.name === this.ocrTypeSelectde) submitData.provider = item.provider;
      });
      // 提交
      const result = await window.electronAPI.ipcRenderer.invoke('ocr', submitData);
      // 出错
      if (result.result !== 'success') {
        await window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: 'OCR识别错误',
            message: result.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        // 清除图片
        this.clear();
        return false;
      }
      // 把识别结果数组用换行符分隔转换为字符串
      this.ocrText = result.list.join("\n");
      this.announce = result.list.join('<br />');
    },
    /**
     * 处理页面粘贴事件，读取剪贴板中的图片并提交识别
     * @description 不区分元素和位置，只要在 OCR 页面内按 Ctrl+V 且剪贴板中有 png/jpeg/jpg 图片就触发识别
     * @param {ClipboardEvent} ev 剪贴板粘贴事件对象
     * @returns {boolean} 剪贴板中存在支持的图片并开始识别返回 true，否则返回 false
     */
    pasteImage(ev) {
      // 获取剪贴板数据
      const clipboardData = ev.clipboardData || window.clipboardData;
      // 无法获取剪贴板数据时直接忽略
      if (clipboardData === undefined || clipboardData === null) return false;
      // 从剪贴板中查找支持的图片
      const imageFile = this.getImageFileFromClipboard(clipboardData);
      // 剪贴板中没有支持的图片时忽略
      if (imageFile === null) return false;
      // 阻止默认粘贴行为，避免图片被粘贴到当前元素
      ev.preventDefault();
      ev.stopPropagation();
      // 清空当前识别内容
      if (!this.showGuide) this.clear();
      // 检查当前 OCR API 是否可用
      if (!this.apiAvailable()) return false;
      // 将图片读取为 base64 后提交识别
      const reader = new FileReader();
      reader.onload = () => {
        // 图片的 data URL，例如 data:image/png;base64,xxxx
        const dataUrl = reader.result;
        // 去掉 data URL 前缀，得到纯 base64 数据
        const base64 = dataUrl.split(',')[1];
        // 获取图片类型
        const imgType = this.getImageType(imageFile);
        // 提交识别
        this.submitBase64(base64, imgType, dataUrl);
      };
      reader.readAsDataURL(imageFile);
      return true;
    },
    /**
     * 从剪贴板数据中查找支持的图片文件
     * @param {DataTransfer} clipboardData 剪贴板数据对象
     * @returns {File|null} 找到的图片文件，未找到返回 null
     */
    getImageFileFromClipboard(clipboardData) {
      // 优先从剪贴板 items 中查找图片数据
      const items = clipboardData.items || [];
      for (let i = 0;i < items.length;i ++) {
        // 只处理文件类型的剪贴板项
        if (items[i].kind !== 'file') continue;
        const file = items[i].getAsFile();
        // 找到支持的图片
        if (file !== null && this.isSupportedImageFile(file)) return file;
      }
      // 兜底从剪贴板 files 中查找图片文件
      const files = clipboardData.files || [];
      for (let i = 0;i < files.length;i ++) {
        if (this.isSupportedImageFile(files[i])) return files[i];
      }
      return null;
    },
    /**
     * 判断文件是否为支持的图片（png、jpeg、jpg）
     * @param {File} file 要判断的文件对象
     * @returns {boolean} 是支持的图片返回 true，否则返回 false
     */
    isSupportedImageFile(file) {
      // 支持的图片 MIME 类型
      const mimeList = ['image/png', 'image/jpeg', 'image/jpg'];
      // 优先通过 MIME 类型判断
      if (file.type !== '' && mimeList.includes(file.type.toLowerCase())) return true;
      // MIME 类型为空时通过文件扩展名判断
      const ext = this.getFileExtension(file.name);
      return ['png', 'jpg', 'jpeg'].includes(ext);
    },
    /**
     * 获取图片文件类型
     * @param {File} file 图片文件对象
     * @returns {string} 图片类型（png、jpg 或 jpeg），无法识别时默认为 png
     */
    getImageType(file) {
      const mimeType = file.type.toLowerCase();
      // 根据 MIME 类型获取图片类型
      if (mimeType === 'image/png') return 'png';
      if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') return 'jpeg';
      // MIME 类型为空时通过文件扩展名获取图片类型
      const ext = this.getFileExtension(file.name);
      return ['png', 'jpg', 'jpeg'].includes(ext) ? ext : 'png';
    },
    /**
     * 获取文件名的小写扩展名（不包含点）
     * @param {string} fileName 文件名
     * @returns {string} 小写扩展名，没有扩展名时返回空字符串
     */
    getFileExtension(fileName) {
      if (fileName === '') return '';
      const index = fileName.lastIndexOf('.');
      return index < 0 ? '' : fileName.slice(index + 1).toLowerCase();
    },
    /**
     * 提交剪贴板图片的 base64 数据并执行 OCR 识别流程
     * @param {string} base64 图片的纯 base64 数据
     * @param {string} imgType 图片类型（png、jpg 或 jpeg）
     * @param {string} dataUrl 图片的 data URL，用于显示和离线识别
     * @returns {Promise<void|false>} 识别出错返回 false，否则无返回值
     */
    async submitBase64(base64, imgType, dataUrl) {
      // 记住当前使用的 API 接口，下次可以自动选中
      this.setLastOcrAPI();
      // 清除 vuex 存储的自动执行
      this.$store.commit('changeAuto', '');
      // 显示图片
      this.showGuide = false;
      this.imgOptions.url = dataUrl;
      this.imgOptions.show = true;
      // 要提交的数据
      const submitData = {
        type: this.ocrTypeSelectde,
        base64File: base64,
        options: this.$store.state.options,
        imgType: imgType
      };
      // 获取 OCR 提供商
      this.ocrType.forEach(item => {
        if (item.name === this.ocrTypeSelectde) submitData.provider = item.provider;
      });
      // TesseractOCR 需要传入完整的图片 data URL 才能识别
      if (submitData.provider === 'tesseract') {
        submitData.base64File = dataUrl;
      }
      // 提交
      const result = await window.electronAPI.ipcRenderer.invoke('ocr', submitData);
      // 出错
      if (result.result !== 'success') {
        await window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: 'OCR识别错误',
            message: result.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        // 清除图片
        this.clear();
        return false;
      }
      // 把识别结果数组用换行符分隔转换为字符串
      this.ocrText = result.list.join("\n");
      this.announce = result.list.join('<br />');
    },
    /**
     * 清除当前识别结果、图片显示与自动执行状态
     * @returns {void}
     */
    clear() {
      // 正在朗读时先停止朗读
      this.stopVoice();
      this.ocrText = '';
      this.imgOptions.url = '';
      this.imgOptions.show = false;
      // 重置图片的缩放、位置和拖动状态
      this.resetImageView();
      this.showGuide = true;
      this.$store.commit('changeAuto', '');
      this.announce = '';
    },
    /**
     * 将识别结果复制到系统剪贴板
     * @returns {void|false} 若无识别结果返回 false，否则无返回值
     */
    copyText() {
      if (this.ocrText === '') return false;
      // 发送拷贝请求
      window.electronAPI.ipcRenderer.invoke('copy-text', this.ocrText);
    },
    /**
     * 跳转到翻译页面并将当前识别文本保存到 Vuex
     * @returns {void|false} 若无识别结果返回 false，否则无返回值
     */
    toTranslationPage() {
      if (this.ocrText === '') return false;
      // 正在朗读时先停止朗读
      if (this.voiceSpeaking) this.stopVoice();
      // 把需要翻译的内容放到 Vuex
      this.$store.commit('changeTranslation', this.ocrText);
      // 转到翻译页
      this.$router.push({
        name: 'translationPage',
        query: {type: 'OCR翻译'}
      });
    },
    /**
     * 切换语音朗读状态：未朗读时开始朗读，正在朗读时停止朗读
     * @returns {void|false} 若无识别结果返回 false，否则无返回值
     */
    toggleVoice() {
      if (this.ocrText === '') return false;
      // 正在朗读时再次点击则停止朗读
      if (this.voiceSpeaking) {
        this.stopVoice();
        return;
      }
      this.startVoice();
    },
    /**
     * 使用语音模块朗读当前识别文本
     * @returns {void|false} 若无识别结果或语音模块未初始化返回 false，否则无返回值
     */
    startVoice() {
      if (this.ocrText === '') return false;
      // 语音实例未初始化时跳过，避免报错
      if (this.voice === null || this.voice === undefined) return false;
      const started = this.voice.start({
        text: this.ocrText,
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
     * 停止语音朗读并重置朗读状态
     * @returns {void}
     */
    stopVoice() {
      // 语音实例未初始化时跳过，避免报错
      if (this.voice !== null && this.voice !== undefined) this.voice.stop();
      this.voiceSpeaking = false;
    },
    /**
     * 初始化语音朗读实例，根据设置配置音量与速度
     * @returns {void}
     */
    voiceInit() {
      // 初始化语音朗读
      const config = {
        volume: this.$store.state.options.ocrVoiceVolume / 10,
        speed: this.$store.state.options.ocrVoiceSpeed
      }
      if (this.$store.state.options.ocrVoiceLibrarySelected !== '') {
        config.voiceLibrary = this.$store.state.options.ocrVoiceLibrarySelected;
      }
      this.voice = new Voice(config);
    },
    /**
     * 检查并设置各 OCR 提供商的 API 可用性状态
     * @returns {void}
     */
    apiInit() {
      // 检查百度 OCR API 密钥是否填写
      if (
        this.$store.state.options.baiduOcrAppID !== '' &&
        this.$store.state.options.baiduOcrApiKey !== '' &&
        this.$store.state.options.baiduOcrSecretKey !== ''
      ) {
        this.available.baidu = true;
      }
      // 检查腾讯 OCR 密钥是否填写
      if (
        this.$store.state.options.tencentOcrAppID !== '' &&
        this.$store.state.options.tencentOcrSecretID !== '' &&
        this.$store.state.options.tencentOcrSecretKey !== ''
      ) {
        this.available.tencent = true;
      }
      // 检查讯飞 OCR 密钥是否填写
      if (
        this.$store.state.options.xunfeiOcrAPPId !== "" &&
        this.$store.state.options.xunfeiOcrAPISecret !== '' &&
        this.$store.state.options.xunfeiOcrAPIKey !== ''
      ) {
        this.available.xunfei = true;
      }
      // 检查有道智云 OCR 密钥是否填写
      if (
        this.$store.state.options.youdaoOcrAppID !== '' &&
        this.$store.state.options.youdaoOcrAppKey !== ''
      ) {
        this.available.youdao = true;
      }
      // 检查阿里云 OCR API 信息是否填写
      if (
        this.$store.state.options.aliyunAccessKeyID !== '' &&
        this.$store.state.options.aliyunAccessKeySecret !== ''
      ) {
        this.available.ali = true;
      }
      // 把检测状态设置为 true
      this.available.detect = true;
      // 如果没有填写任何 API 信息就弹出提示
      if (
        !this.available.baidu && 
        !this.available.tencent && 
        !this.available.xunfei && 
        !this.available.youdao &&
        !this.available.ali
      ) {
        // 是否已经显示过 API 提示
        const ocrApiMessage = localStorage.getItem('ocr_api_message');
        if (ocrApiMessage === '已提示') return true;
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '没有填写 API 密钥',
            message: '您还没有填写任何 OCR API 的密钥信息，目前只能使用 TesseractOCR（离线识别），如果要使用在线识别，请在设置中填写需要使用的 OCR 服务密钥信息！',
            buttons: ['知道了'],
            type: 'info',
            noLink: true
          }
        });
        localStorage.setItem('ocr_api_message', '已提示');
      }
    },
    /**
     * 检查当前选择的 OCR 提供商是否已填写 API 密钥信息
     * @returns {boolean} 若当前选择的提供商可用则返回 true，否则返回 false
     */
    apiAvailable() {
      const providerName = {baidu: '百度', tencent: '腾讯', xunfei: '讯飞', youdao: '有道', ali: '阿里', tesseract: 'Tesseract', tesseractSystem: 'TesseractOCR', paddle: 'PaddleOCR'};
      let status = true;
      // 获取 OCR 提供商
      for (let i = 0;i < this.ocrType.length;i ++) {
        if (this.ocrType[i].name === this.ocrTypeSelectde && !this.available[this.ocrType[i].provider]) {
          window.electronAPI.ipcRenderer.invoke('dialog', {
            name: 'showMessageBox',
            options: {
              title: `没有填写${providerName[this.ocrType[i].provider]} API 密钥`,
              message: `您还没有填写${providerName[this.ocrType[i].provider]} API 密钥信息，${this.ocrTypeSelectde} 目前暂不可用！`,
              buttons: ['知道了'],
              type: 'info',
              noLink: true
            }
          });
          status = false;
          break;
        }
      }
      return status;
    },
    /**
     * 显示 Vuex 中存储的 OCR 识别结果（通常由快捷键触发）
     * @returns {void|false} 若 Vuex 中无结果返回 false，否则无返回值
     */
    showOcrResult() {
      // 如果 Vuex 中没有数据就直接返回
      if (this.$store.state.ocrResult === null) return false;
      this.showGuide = false;
      // 显示图片
      this.imgOptions.url = 'data:image/png;base64,' + this.$store.state.ocrResult.img;
      this.imgOptions.show = true;
      // 显示文字
      this.ocrText = this.$store.state.ocrResult.list.join("\n");
      this.announce = this.$store.state.ocrResult.list.join('<br />');
      // 清空 Vuex 中存储的 OCR 结果
      this.$store.commit('changeOcrResult', null);
      // 自动执行
      if (this.$store.state.auto === '识别完成后自动朗读识别文字') {
        this.startVoice();
      }
      // 清空 vuex 存储的自动执行
      this.$store.commit('changeAuto', null);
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
     * 保存上次使用的 API 接口信息
     */
    setLastOcrAPI() {
      // 保存上次使用的 API 接口名称
      const api = this.ocrType.find(item => item.name === this.ocrTypeSelectde);
      localStorage.setItem('lastOcrAPI', JSON.stringify(api));
    },
    /**
     * 获取上次使用的 API 信息
     */
    getLastOcrAPI() {
      let api = localStorage.getItem('lastOcrAPI');
      if (api === null || api === undefined) return false;
      api = JSON.parse(api);
      this.ocrTypeSelectde = api.name;
      // 设置标题栏
      this.changeTitle();
    }
  },
  created() {
    document.title = 'OCR文字识别 - OCRanslate';
    // 如果 Vuex 已经获取选项数据就初始化语音
    if (this.$store.state.options !== null) {
      // 初始化语音
      this.voiceInit();
      // 检查 API 密钥
      this.apiInit();
    }
    // 如果路由参数中包含 OCR 结果就显示 OCR 结果
    if (this.$route.query.ocrResult !== undefined && this.$route.query.time !== undefined) {
      this.showOcrResult();
    }
    // 设置上次使用的 OCR API
    this.getLastOcrAPI();
    // 监听页面粘贴事件，读取剪贴板中的图片进行识别
    document.addEventListener('paste', this.pasteImage);
  },
  /**
   * 页面销毁前移除粘贴事件监听，避免其它页面触发粘贴识别
   * @returns {void}
   */
  beforeDestroy() {
    document.removeEventListener('paste', this.pasteImage);
    // 移除拖动过程中注册的临时监听
    document.removeEventListener('mousemove', this.onImageMouseMove);
    document.removeEventListener('mouseup', this.onImageMouseUp);
  },
  watch: {
    // 等 App 获取选项数据并传到 Vuex 才会执行
    '$store.state.options': {
      handler() {
        // 如果还没有初始化语音就初始化语音
        if (this.voice === null) this.voiceInit();
        // 如果还没有检查 API 密钥就检查 API 密钥
        if (!this.available.detect) this.apiInit();
      }
    },
    // 监听路由变化
    $route() {
      // 如果路由参数中包含 OCR 结果就显示 OCR 结果
      if (this.$route.query.ocrResult !== undefined && this.$route.query.time !== undefined) {
        this.showOcrResult();
      }
    }
  }
}
</script>

<style scoped>
#ocr-page {
  height: 100%;
  flex-direction: column;
  display: flex;
}
/*工具栏区域*/
#ocr-page .toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #EEEEEE;
  -webkit-user-select: none;
  user-select: none;
}
/*工具栏的按钮*/
#ocr-page .toolbar button {
  transition: 0.3s;
  display: flex;
  align-items: center;
}
#ocr-page .toolbar button svg {
  width: 18px;
  height: 18px;
  margin-right: 4px;
}
#ocr-page .toolbar button:focus {
  box-shadow: none;
  color: #409EFF;
}
#ocr-page .toolbar button:hover {
  color: #409EFF;
}
/*工具栏的识别类型选择区域*/
.toolbar .ocr-type-select {
  width: 320px;
  display: flex;
  justify-content: flex-start;
  align-items: center;
}
.toolbar .ocr-type-select label {
  display: flex;
  flex: none;
}

/*图片和 OCR 结果显示区域*/
.ocr-box {
  display: flex;
  justify-content: flex-start;
  width: 100%;
  flex: 1;
  overflow: hidden;
}
.ocr-img-box,.ocr-text-box {
  width: 50%;
  height: 100%;
  display: block;
}

/*图片显示区域*/
.ocr-img-box {
  position: relative;
  -webkit-user-select: none;
  user-select: none;
  /*图片放大或拖出后，超出父容器的区域不再显示*/
  overflow: hidden;
}

#img-file-select-btn {
  width: 100%;
  height: 100%;
}
/*上传指引*/
#img-file-select-btn .guide {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 90%;
}
#img-file-select-btn .guide svg {
  width: 100px;
  fill: #9AA0A6;
}
#img-file-select-btn .guide p {
  font-size: 16px;
}

/*图片：尺寸和定位由 JS 计算，支持滚轮缩放和鼠标拖动*/
.ocr-img-box #ocr-img {
  position: absolute;
  /*去掉 CSS 尺寸上限，避免放大时被截断，缩放下限由 JS 控制为默认尺寸*/
  max-width: none;
  max-height: none;
  /*提示用户图片可以拖动*/
  cursor: grab;
}
/*拖动过程中显示抓取状态*/
.ocr-img-box #ocr-img:active {
  cursor: grabbing;
}
/*OCR结果显示区域*/
.ocr-text-box textarea {
  resize: none;
  height: 100%;
}
.ocr-text-box textarea:focus {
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
</style>
