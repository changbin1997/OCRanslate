const {contextBridge, ipcRenderer, webUtils} = require('electron');

/**
 * 已注册到 ipcRenderer 上的监听函数，key 为频道名
 * 说明：contextBridge 每次跨桥传递渲染进程的函数都会创建新的代理对象，
 * 因此无法用渲染进程传进来的函数引用去做精确匹配，只能按频道登记、按频道移除。
 * @type {Map<string, Function[]>}
 */
const listenerMap = new Map();

/**
 * 监听主进程消息
 * @param {string} channel 频道名
 * @param {Function} listener 监听函数，参数为 (event, ...args)
 * @returns {void}
 */
const on = (channel, listener) => {
  // 包装一层，保证渲染进程收到的第一个参数仍然是 event
  const wrapped = (event, ...args) => listener(event, ...args);
  if (!listenerMap.has(channel)) listenerMap.set(channel, []);
  listenerMap.get(channel).push(wrapped);
  ipcRenderer.on(channel, wrapped);
};

/**
 * 只监听一次主进程消息
 * @param {string} channel 频道名
 * @param {Function} listener 监听函数，参数为 (event, ...args)
 * @returns {void}
 */
const once = (channel, listener) => {
  ipcRenderer.once(channel, (event, ...args) => listener(event, ...args));
};

/**
 * 移除指定频道上由渲染进程注册的监听
 * @param {string} channel 频道名
 * @returns {void}
 */
const removeListener = channel => {
  const wrappedList = listenerMap.get(channel);
  if (wrappedList === undefined) return false;
  wrappedList.forEach(wrapped => ipcRenderer.removeListener(channel, wrapped));
  listenerMap.delete(channel);
};

/**
 * 移除指定频道的全部监听（不传频道名则移除所有频道的监听）
 * @param {string} [channel] 频道名
 * @returns {void}
 */
const removeAllListeners = channel => {
  if (channel === undefined) {
    ipcRenderer.removeAllListeners();
    listenerMap.clear();
    return;
  }
  removeListener(channel);
  ipcRenderer.removeAllListeners(channel);
};

// 暴露给渲染进程的 API，保持原有的调用方式不变：
// window.electronAPI.ipcRenderer.invoke(...) / .send(...) / window.electronAPI.onResponse(...)
contextBridge.exposeInMainWorld('electronAPI', {
  ipcRenderer: {
    invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
    send: (channel, ...args) => ipcRenderer.send(channel, ...args),
    sendSync: (channel, ...args) => ipcRenderer.sendSync(channel, ...args),
    postMessage: (channel, message, transfer) => ipcRenderer.postMessage(channel, message, transfer),
    on: on,
    once: once,
    removeListener: removeListener,
    off: removeListener,
    removeAllListeners: removeAllListeners
  },
  // 兼容原有的写法
  onResponse: (channel, listener) => on(channel, listener),
  /**
   * 获取拖拽/选择得到的 File 对象在磁盘上的路径
   * 新版本 Electron 已经移除了非标准的 File.path 属性，必须通过 webUtils.getPathForFile 获取
   * @param {File} file 渲染进程中的 File 对象
   * @returns {string} 文件的绝对路径，无法获取时返回空字符串
   */
  getPathForFile: file => {
    if (file === undefined || file === null) return '';
    try {
      return webUtils.getPathForFile(file);
    } catch (err) {
      return '';
    }
  }
});
