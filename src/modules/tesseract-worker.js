/**
 * tesseract.js 的工作线程入口（通过 workerPath 选项指定）。
 *
 * 为什么需要这个文件：
 * tesseract.js 会根据运行时的 wasm 能力自动挑选 tesseract.js-core 的构建版本，
 * 优先级是 relaxed SIMD → SIMD → 普通版本。tesseract.js-core@7.0.0 的 relaxed SIMD 版本
 * （tesseract-core-relaxedsimd.js / tesseract-core-relaxedsimd-lstm.js）在编译时缺失了部分
 * C++ 符号（例如 tesseract::DotProductSSE、tesseract::OSResults::print_score），
 * 这些符号在生成的胶水代码里被替换成了直接 abort 的桩函数，一旦被调用就会抛出：
 *   RuntimeError: Aborted(missing function: _ZN9tesseract13DotProductSSEEPKfS1_i)
 *
 * 旧版本 Electron（内置的 V8 不认识 relaxed SIMD）不会选中这个版本，所以以前能正常识别；
 * 升级后 V8 支持 relaxed SIMD，wasm-feature-detect 返回 true，于是就选中了这个坏掉的构建。
 *
 * 解决办法：在 worker 线程里拦截 tesseract.js-core 的加载，把 relaxedsimd 版本重定向到
 * 功能等价、构建正常的 simd 版本。等上游修复后可以直接删掉本文件与 TesseractOcr 中的 workerPath。
 */
const Module = require('module');

const originalLoad = Module._load;

Module._load = function (request, ...rest) {
  // 只处理 tesseract.js-core 的 relaxedsimd 变体，其它模块不受影响
  if (typeof request === 'string' && request.startsWith('tesseract.js-core/') && request.includes('relaxedsimd')) {
    request = request.replace('relaxedsimd', 'simd');
  }
  return originalLoad.call(this, request, ...rest);
};

// 加载 tesseract.js 自带的工作线程脚本，后续逻辑与默认行为完全一致
require('tesseract.js/src/worker-script/node/index.js');
