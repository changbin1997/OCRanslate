<template>
  <div id="favorites-page" class="p-3">
    <h2 class="text-center py-3">共包含 {{count}} 条收藏</h2>
    <div id="favorites-list">
      <div v-for="(item, index) of list" :key="index" class="border-bottom mb-3">
        <div class="mb-2">
          <button class="btn btn-outline-primary btn-sm me-2 mb-2 language-name">
            <span>{{item.from}}</span>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="aeqarrow-right"><path id="stroke1" d="M13 17.5L18.5 12L13 6.5M17.25 12L4.25 12" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
            <span>{{item.to}}</span>
          </button>
          <span class="me-2">{{item.created}}</span>
          <span>来自{{providerName[item.provider]}}</span>
          <button class="btn btn-light btn-sm float-end" @click="deleteFavorite(index)">删除</button>
        </div>
        <div class="row">
          <div class="col-xl-6 col-lg-6 col-md-6 col-sm-12 col-12">
            <p class="mb-1" v-for="src of item.src" :key="src">{{src}}</p>
            <div class="mb-2">
              <button title="拷贝" aria-label="拷贝" type="button" class="btn btn-light btn-sm me-2" @click="copyText('src', index)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="aydcopy"><path id="fill1" d="M10 10H21V21H10z" fill="transparent" mask="url(#t-icon-copy-overlap-fill1)"/><path id="stroke1" d="M10 10H21V21H10V10Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M14 6.5V3L3 3L3 14H6.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
              </button>
            </div>
          </div>
          <div class="col-xl-6 col-lg-6 col-md-6 col-sm-12 col-12">
            <p class="mb-1" v-for="dst of item.dst" :key="dst">{{dst}}</p>
            <div class="mb-3">
              <button title="拷贝" aria-label="拷贝" type="button" class="btn btn-light btn-sm me-2" @click="copyText('dst', index)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="aydcopy"><path id="fill1" d="M10 10H21V21H10z" fill="transparent" mask="url(#t-icon-copy-overlap-fill1)"/><path id="stroke1" d="M10 10H21V21H10V10Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M14 6.5V3L3 3L3 14H6.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <nav class="page-nav-box text-center py-2" v-if="count > 0">
      <div class="btn-group btn-group-sm">
        <button type="button" class="btn btn-outline-primary" @click="previousPage" :disabled="page <= 1">上一页</button>
        <button type="button" class="btn btn-outline-primary">{{page}}/{{pageCount}}</button>
        <button type="button" class="btn btn-outline-primary" @click="nextPage" :disabled="page * 10 >= count">下一页</button>
      </div>
    </nav>
  </div>
</template>

<script>
import Voice from './../modules/voice';

export default {
  name: 'favorites-page',
  data() {
    return {
      count: 0,
      page: 1,
      list: [],
      btnDisabled: false,
      voice: null,
      providerName: {baidu: '百度翻译', tencent: '腾讯翻译', xunfei: '讯飞翻译', youdao: '有道翻译', ali: '阿里翻译', hymt3: 'Hy-MT3（离线翻译）'}
    }
  },
  computed: {
    // 总页数
    pageCount() {
      return Math.ceil(this.count / 10);
    }
  },
  methods: {
    /**
     * 删除指定索引的收藏记录，删除前有确认对话框
     * @param {number} index 要删除的收藏在列表中的索引
     * @returns {Promise<void|false>} 用户取消或删除失败返回 false，成功删除返回 void
     */
    async deleteFavorite(index) {
      const result = await window.electronAPI.ipcRenderer.invoke('dialog', {
        name: 'showMessageBox',
        options: {
          title: '删除确认',
          message: `您确定要删除 ${this.list[index].created} 的收藏吗，删除后无法恢复？`,
          buttons: ['取消', '确定删除'],
          type: 'warning',
          noLink: true
        }
      });
      if (result.response !== 1) return false;
      const deleteResult = await window.electronAPI.ipcRenderer.invoke('deleteFavorite', this.list[index].id);
      // 删除出错
      if (deleteResult.result !== 'success') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '删除数据错误',
            message: deleteResult.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }

      this.count --;
      this.list.splice(index, 1);

      if (this.page >= this.pageCount && this.list.length < 1) {
        // 如果本页已全部删完就往前跳一页
        this.previousPage();
      }else {
        // 如果不是最后一页就重新加载
        this.getFavorites();
      }
    },
    /**
     * 复制指定收藏的原文或译文到系统剪贴板
     * @param {string} type 复制类型，'src' 为原文，'dst' 为译文
     * @param {number} index 收藏在列表中的索引
     * @returns {void}
     */
    copyText(type, index) {
      // 获取拷贝的文本
      const text = this.list[index][type].join("\n");
      // 发送拷贝请求
      window.electronAPI.ipcRenderer.invoke('copy-text', text);
    },
    /**
     * 翻到上一页并重新加载收藏列表
     * @returns {void|false} 已在第一页返回 false，否则无返回值
     */
    previousPage() {
      if (this.page <= 1) return false;
      this.page --;
      this.getFavorites();
    },
    /**
     * 翻到下一页并重新加载收藏列表
     * @returns {void|false} 已在最后一页返回 false，否则无返回值
     */
    nextPage() {
      if (this.page * 10 >= this.count) return false;
      this.page ++;
      this.getFavorites();
    },
    /**
     * 从数据库获取收藏列表数据，根据当前页码加载对应页的数据
     * @returns {Promise<void|false>} 查询失败返回 false，成功返回 void
     */
    async getFavorites() {
      // 发送 IPC 请求
      const result = await window.electronAPI.ipcRenderer.invoke('getFavorites', this.page * 10 - 10);
      // 查询出错
      if (result.result !== 'success') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '查询数据出错',
            message: result.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }

      this.count = result.count;
      for (let i = 0;i < result.list.length;i ++) {
        // 把原文和译文拆分为数组
        result.list[i].src = result.list[i].src.split("\n");
        result.list[i].dst = result.list[i].dst.split("\n");
      }
      this.list = result.list;
    }
  },
  created() {
    document.title = '收藏 - OCRanslate';
    // 获取收藏
    this.getFavorites();
    // 初始化语音朗读
    this.voice = new Voice();
  }
}
</script>

<style scoped>
#favorites-page {
  height: 100%;
  overflow-y: auto;
  -webkit-user-select: none;
  user-select: none;
}
/*语言名称*/
.language-name {
  display: flex;
  align-items: center;
}
.language-name svg {
  width: 16px;
  height: 16px;
  margin: 0 4px;
}
</style>