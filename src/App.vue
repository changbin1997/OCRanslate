<template>
  <div id="app">
    <sidebar />
    <div id="page">
      <router-view></router-view>
    </div>
  </div>
</template>

<script>
import sidebar from '@/components/sidebar';

export default {
  name: 'App',
  components: {
    sidebar
  },
  methods: {
    /**
     * 获取选项
     * @returns {Promise<void>}
     */
    async getOptions() {
      const options = await window.electronAPI.ipcRenderer.invoke('getOptions');
      if (options.result !== 'success') {
        window.electronAPI.ipcRenderer.invoke('dialog', {
          name: 'showMessageBox',
          options: {
            title: '查询数据出错',
            message: options.msg,
            buttons: ['关闭'],
            type: 'error',
            noLink: true
          }
        });
        return false;
      }
      this.$store.commit('changeOptions', options.options);
    },
    /**
     * 播放音效
     * @param {string} audioFilePath 音频文件路径
     */
    playSound(audioFilePath) {
      const audio = new Audio(audioFilePath);
      audio.volume = 0.7;
      audio.play();
    }
  },
  created() {
    this.getOptions();
  },
  mounted() {
    // 接收快捷键调用的 OCR 结果
    window.electronAPI.onResponse('ocrResult', (ev, args) => {
      if (args.result === 'success' && args.img !== undefined && args.list !== undefined) {
        // 更改 vuex 存储的自动执行
        this.$store.commit('changeAuto', args.auto);
        // 如果设置了识别完成后自动翻译和朗读译文
        if (args.auto === '识别完成后自动翻译和朗读译文') {
          // 把 OCR 结果保存到 vuex，翻译页面可以直接从 vuex 读取文字
          this.$store.commit('changeTranslation', args.list.join('\n'));
          // 跳转到翻译页面
          this.$router.push({
            name: 'translationPage',
            query: {type: 'OCR翻译', time: String(Date.parse(new Date()))},
          });
        }else {
          // 把 OCR 识别结果保存到 vuex
          this.$store.commit('changeOcrResult', args);
          // 跳转到 OCR 页面
          this.$router.push({
            name: 'ocrPage',
            query: {
              ocrResult: 'xxx',
              time: String(Date.parse(new Date()))
            }
          });
        }
      }
    });

    // 接收剪贴板读取的文本，用于快捷键触发的剪贴板翻译
    window.electronAPI.onResponse('clipboardTranslate', (ev, args) => {
      if (typeof args !== 'string' || args === '') return;
      // 把剪贴板读取的文字保存到 vuex，翻译页面可以直接读取使用
      this.$store.commit('changeTranslation', args);
      // 更改 vuex 存储的自动执行
      this.$store.commit('changeAuto', '识别完成后自动翻译和朗读译文');
      // 跳转到翻译页面
      this.$router.push({
        name: 'translationPage',
        query: {type: 'OCR翻译', time: String(Date.parse(new Date()))}
      });
    });

    // 跳转到指定页面
    window.electronAPI.onResponse('toPage', (ev, args) => {
      this.$router.push({name: args});
    });

    // 播放音效
    window.electronAPI.onResponse('playSound', (ev, args) => {
      this.playSound(args);
    });
  }
}
</script>

<style>
html {
  height: 100%;
}
body {
  height: 100%;
}
#app {
  height: 100%;
  display: flex;
  justify-content: flex-start;
}
#page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  height: 100%;
}
</style>
