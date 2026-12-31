// node-llama-cpp 是纯 ESM 包，主进程使用 CommonJS，这里通过动态 import() 懒加载
let llamaCppPromise = null;
function loadLlamaCpp() {
  if (!llamaCppPromise) {
    llamaCppPromise = import('node-llama-cpp');
  }
  return llamaCppPromise;
}

function buildPrompt(text, targetLang) {
  return `将以下文本翻译为${targetLang}，注意只需要输出翻译后的结果，不要额外解释：${text}`;
}

class HyMT3Translator {
  /**
   * @param {Object} options
   * @param {'auto'|'cuda'|'vulkan'|'metal'|false} [options.gpu='auto']
   * @param {string} options.modelPath GGUF 模型文件路径
   * @param {number} [options.gpuLayers=28]
   * @param {number} [options.contextSize=1024]
   * @param {number} [options.maxTokens=2048]
   * @param {boolean} [options.stream=false] 默认是否流式输出
   * @param {number} [options.temperature=0.7]
   * @param {number} [options.topP=0.6]
   * @param {number} [options.topK=20]
   * @param {number} [options.repeatPunishment=1.05]
   */
  constructor(options = {}) {
    if (!options.modelPath) {
      throw new Error('缺少必需参数: modelPath');
    }

    this.config = {
      gpu: options.gpu ?? 'auto',
      modelPath: options.modelPath,
      gpuLayers: options.gpuLayers ?? 28,
      contextSize: options.contextSize ?? 1024,
      maxTokens: options.maxTokens ?? 2048,
      stream: options.stream ?? false,
      temperature: options.temperature ?? 0.7,
      topP: options.topP ?? 0.6,
      topK: options.topK ?? 20,
      repeatPunishment: options.repeatPunishment ?? 1.05,
    };

    this.llama = null;
    this.model = null;
    this.contexts = new Map();  // 按上下文大小缓存上下文，避免不同场景重复创建
    this._initPromise = null;
    this._queue = Promise.resolve();
    this._disposed = false;
  }

  async init() {
    if (this._disposed) {
      throw new Error('翻译器已销毁，请重新实例化');
    }
    if (this.model) return;
    if (this._initPromise) return this._initPromise;

    this._initPromise = (async () => {
      const { getLlama } = await loadLlamaCpp();
      const llamaOptions = this.config.gpu ? { gpu: this.config.gpu } : {};
      this.llama = await getLlama(llamaOptions);
      this.model = await this.llama.loadModel({
        modelPath: this.config.modelPath,
        gpuLayers: this.config.gpuLayers,
      });
      // 预先创建默认大小的上下文
      await this.getContext(this.config.contextSize);
    })();

    try {
      await this._initPromise;
    } finally {
      this._initPromise = null;
    }
  }

  /**
   * 获取指定大小的上下文，不存在时基于已加载的模型创建
   * @param {number} [contextSize] 上下文大小，默认使用初始化时的设置
   * @returns {Promise<Object>} 上下文对象
   */
  async getContext(contextSize) {
    const size = contextSize || this.config.contextSize;
    if (this.contexts.has(size)) return this.contexts.get(size);
    const context = await this.model.createContext({
      contextSize: size,
    });
    this.contexts.set(size, context);
    return context;
  }

  _enqueue(task) {
    const run = this._queue.then(task, task);
    this._queue = run.catch(() => {});
    return run;
  }

  /**
   * @param {Object} params
   * @param {string} params.text 要翻译的字符串
   * @param {string} [params.targetLang='简体中文'] 目标语言
   * @param {string} [params.prompt] 自定义完整提示词，传入时忽略 text 和 targetLang 自动构建的提示词
   * @param {boolean} [params.stream] 覆盖初始化时的 stream 设置
   * @param {number} [params.contextSize] 覆盖初始化时的上下文大小
   * @param {number} [params.maxTokens] 覆盖初始化时的最大输出 token 数
   * @param {(chunk: string) => void} [params.onChunk] 流式输出回调
   * @param {(payload: {result: 'success', src: string, dst?: string}) => void} [params.onComplete]
   * @param {(payload: {result: 'error', msg: string}) => void} [params.onError]
   */
  async translate(params = {}) {
    const {
      text = '',
      targetLang = '简体中文',
      prompt: customPrompt,
      stream = this.config.stream,
      contextSize,
      maxTokens = this.config.maxTokens,
      onChunk,
      onComplete,
      onError,
    } = params;

    const fail = (msg) => {
      const errPayload = { result: 'error', msg };
      if (typeof onError === 'function') onError(errPayload);
      return errPayload;
    };

    if (this._disposed) {
      return fail('翻译器已销毁');
    }
    if (!text.trim()) {
      return fail('待翻译文本不能为空');
    }

    return this._enqueue(async () => {
      let sequence = null;
      let session = null;

      try {
        await this.init();

        const { LlamaChatSession } = await loadLlamaCpp();
        const context = await this.getContext(contextSize);
        sequence = context.getSequence();
        session = new LlamaChatSession({
          contextSequence: sequence,
        });

        const prompt = typeof customPrompt === 'string' && customPrompt !== ''
          ? customPrompt
          : buildPrompt(text, targetLang);
        const rawResult = await session.prompt(prompt, {
          maxTokens: maxTokens,
          temperature: this.config.temperature,
          topP: this.config.topP,
          topK: this.config.topK,
          repeatPenalty: {
            punishment: this.config.repeatPunishment,
          },
          onTextChunk: stream
            ? (chunk) => {
                if (typeof onChunk === 'function') onChunk(chunk);
              }
            : undefined,
        });

        const dst = rawResult.trim();
        const successPayload = stream
          ? { result: 'success', src: text }
          : { result: 'success', src: text, dst };

        if (typeof onComplete === 'function') {
          onComplete(successPayload);
        }
        return successPayload;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return fail(msg);
      } finally {
        if (session) {
          try {
            session.dispose();
          } catch (_) {
            // 忽略释放会话时的异常
          }
        }
        if (sequence) {
          try {
            await sequence.dispose();
          } catch (_) {
            // 忽略释放序列时的异常
          }
        }
      }
    });
  }

  async dispose() {
    this._disposed = true;
    await this._queue.catch(() => {});

    for (const context of this.contexts.values()) {
      try {
        await context.dispose();
      } catch (_) {
        // 忽略释放上下文时的异常
      }
    }
    this.contexts.clear();
    if (this.model) {
      await this.model.dispose();
      this.model = null;
    }
    this.llama = null;
  }
}

module.exports = HyMT3Translator;