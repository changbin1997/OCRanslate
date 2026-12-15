<template>
  <div id="tessdata-page">
    <div class="tabs-box">
      <ul class="nav nav-tabs">
        <li class="nav-item">
          <router-link class="nav-link" :to="{name: 'optionsPage'}" v-bind:class="{'active': $route.name === 'optionsPage'}">常用设置</router-link>
        </li>
        <li class="nav-item">
          <router-link class="nav-link" :to="{name: 'tessdataPage'}" v-bind:class="{'active': $route.name === 'tessdataPage'}">Tesseract语言模型文件管理</router-link>
        </li>
      </ul>
    </div>
    <div class="table-box p-3">
      <div class="mb-3">
        <button type="button" class="btn btn-sm btn-primary me-2" @click="openDir">打开模型文件目录</button>
        <button type="button" class="btn btn-sm btn-primary me-2" @click="getFileList">刷新</button>
        <span>已下载 {{ downloadCount }} 个模型文件</span>
      </div>
      <table class="table table-bordered table-striped table-hover">
        <thead>
          <tr>
            <th style="width: 130px;">语言</th>
            <th>文件</th>
            <th style="width: 180px">状态</th>
            <th style="width: 310px;">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) of fileList" :key="index">
            <td>{{item.name}}</td>
            <td>{{item.file}}</td>
            <td>{{item.exists}}</td>
            <td>
              <button @click="downloadFile(index, 'fast')" :disabled="item.exists === '已下载'" type="button" class="btn btn-sm btn-success me-2">下载快速模型</button>
              <button @click="downloadFile(index, 'best')" :disabled="item.exists === '已下载'" type="button" class="btn btn-sm btn-success me-2">下载高精度模型</button>
              <button :disabled="item.exists !== '已下载'" type="button" class="btn btn-sm btn-danger" @click="deleteFile(index)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
      <p>你也可以访问下面的两个链接手动下载模型：</p>
      <ul>
        <li>
          <a href="https://github.com/tesseract-ocr/tessdata_fast" @click="openLink">极速版模型</a>
        </li>
        <li>
          <a href="https://github.com/tesseract-ocr/tessdata_best" @click="openLink">高精度版模型</a>
        </li>
      </ul>
      <p>极速版的识别速度较快，但准确率可能不如高精度版，高精度版的准确率更高，但识别速度也会更慢。</p>
      <p>下载完成后把 <b>.traineddata</b> 的模型文件放到软件目录下的 <b>tessdata</b> 目录。</p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'tessdata-page',
  data() {
    return {
      downloadCount: 0,
      fileList: [],
      downloadIndex: null
    }
  },
  methods: {
    /**
     * 下载模型文件
     * @param index 列表索引
     * @param type 模型类型
     * @returns {Promise<void>}
     */
    async downloadFile(index, type = 'fast') {
      // 是否有文件正在下载
      if (this.downloadIndex !== null) {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '请等待',
            message: `${this.fileList[this.downloadIndex].name} 的 ${this.fileList[this.downloadIndex].file} 还没有下载完成，请等待文件下载完成后再下载其它文件。`,
            buttons: ['关闭'],
            type: 'info',
            noLink: true
          }
        });
        return;
      }

      // 两种模型的 url
      const url = {
        fast: 'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/',
        best: 'https://raw.githubusercontent.com/tesseract-ocr/tessdata_best/main/'
      };
      // 根据选择的模型类型拼接下载 url
      const downloadUrl = url[type] + this.fileList[index].file;

      // 暂存列表索引
      this.downloadIndex = index;
      // 开始下载文件
      const result = await window.electronAPI.ipcRenderer.invoke('downloadTessdata', downloadUrl);
      // 删除列表索引
      this.downloadIndex = null;
      // 下载失败
      if (result.result !== 'success') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '下载文件出错',
            message: result.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        return;
      }

      // 刷新文件列表
      await this.getFileList();
    },
    /**
     * 删除模型文件
     * @param {Number} index 列表索引
     * @returns {Promise<boolean>}
     */
    async deleteFile(index) {
      const result = await window.electronAPI.ipcRenderer.invoke('dialog', {
        name: 'showMessageBox',
        options: {
          title: '删除确认',
          message: `'您确定要删除 ${this.fileList[index].name} ${this.fileList[index].file} 吗？`,
          buttons: ['取消', '确定删除'],
          type: 'warning',
          noLink: true
        }
      });
      if (result.response !== 1) return false;

      const deleteResult = await window.electronAPI.ipcRenderer.invoke('deleteTessdata', this.fileList[index].file);
      // 删除出错
      if (deleteResult.result !== 'success') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '删除文件出错',
            message: deleteResult.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        return;
      }
      // 刷新文件列表
      await this.getFileList();
    },
    /**
     * 打开 Tesseract OCR 语言模型文件所在的目录
     * @returns {Promise<void>} 无返回值，失败时打开错误消息框
     */
    async openDir() {
      const result = await window.electronAPI.ipcRenderer.invoke('openDir', '');
      if (result.result !== 'success') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '打开模型文件目录出错',
            message: result.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
      }
    },
    /**
     * 通过系统默认浏览器打开外部链接
     * @param {MouseEvent} ev 点击事件对象，含有目标 URL
     * @returns {void}
     */
    openLink(ev) {
      ev.preventDefault();
      const url = ev.target.href;
      window.electronAPI.ipcRenderer.send('openLink', url);
    },
    /**
     * 获取 Tesseract OCR 语言模型文件列表，并更新页面数据
     * @returns {Promise<void>}
     */
    async getFileList() {
      const result = await window.electronAPI.ipcRenderer.invoke('getTesseractOcrFileList', '');
      this.downloadCount = result.count;
      this.fileList = result.list;
    },
    /**
     * 文件大小格式化
     * @param bytes 字节数
     * @returns {string} 返回格式化后的文件大小
     */
    formatFileSize(bytes) {
      const units = ['B', 'KB', 'MB', 'GB'];
      let index = 0;
      let value = bytes;

      while (value >= 1024 && index < units.length - 1) {
        value /= 1024;
        index++;
      }

      return parseFloat(value.toFixed(1)) + units[index];
    }
  },
  created() {
    document.title = 'Tesseract语言模型文件管理 - OCRanslate';
    // 获取文件列表
    this.getFileList();
    // 注册下载进度监听，用于显示模型文件的下载进度
    window.electronAPI.onResponse('tessdataDownloadPress', (ev, args) => {
      if (this.downloadIndex !== null) {
        if (args.hasProgress) {
          this.fileList[this.downloadIndex].exists = `正在下载 ${args.percent}%`;
        } else {
          this.fileList[this.downloadIndex].exists = `正在下载 ${this.formatFileSize(args.downloadedBytes)}`;
        }
      }
    });
  },
  beforeDestroy() {
    // 组件销毁前取消监听，避免下次进入页面时重复注册
    // preload.js 中的 removeListener 按频道移除通过 on / onResponse 注册的监听
    window.electronAPI.ipcRenderer.removeListener('tessdataDownloadPress');
  }
}
</script>

<style scoped>
#tessdata-page .tabs-box {
  position: fixed;
  z-index: 100;
  background: #FFFFFF;
  width: 100%;
}

#tessdata-page {
  height: 100%;
  overflow-y: auto;
}
#tessdata-page .table-box {
  margin-top: 42px;
}
#tessdata-page * {
  -webkit-user-select: none;
  user-select: none;
}
</style>