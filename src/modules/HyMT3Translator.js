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
    this.context = null;
    this._initPromise = null;
    this._queue = Promise.resolve();
    this._disposed = false;
  }

  async init() {
    if (this._disposed) {
      throw new Error('翻译器已销毁，请重新实例化');
    }
    if (this.context) return;
    if (this._initPromise) return this._initPromise;

    this._initPromise = (async () => {
      const { getLlama } = await loadLlamaCpp();
      const llamaOptions = this.config.gpu ? { gpu: this.config.gpu } : {};
      this.llama = await getLlama(llamaOptions);
      this.model = await this.llama.loadModel({
        modelPath: this.config.modelPath,
        gpuLayers: this.config.gpuLayers,
      });
      this.context = await this.model.createContext({
        contextSize: this.config.contextSize,
      });
    })();

    try {
      await this._initPromise;
    } finally {
      this._initPromise = null;
    }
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
   * @param {boolean} [params.stream] 覆盖初始化时的 stream 设置
   * @param {(chunk: string) => void} [params.onChunk] 流式输出回调
   * @param {(payload: {result: 'success', src: string, dst?: string}) => void} [params.onComplete]
   * @param {(payload: {result: 'error', msg: string}) => void} [params.onError]
   */
  async translate(params = {}) {
    const {
      text = '',
      targetLang = '简体中文',
      stream = this.config.stream,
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
        sequence = this.context.getSequence();
        session = new LlamaChatSession({
          contextSequence: sequence,
        });

        const prompt = buildPrompt(text, targetLang);
        const rawResult = await session.prompt(prompt, {
          maxTokens: this.config.maxTokens,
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
          } catch (_) {}
        }
        if (sequence) {
          try {
            await sequence.dispose();
          } catch (_) {}
        }
      }
    });
  }

  async dispose() {
    this._disposed = true;
    await this._queue.catch(() => {});

    if (this.context) {
      await this.context.dispose();
      this.context = null;
    }
    if (this.model) {
      await this.model.dispose();
      this.model = null;
    }
    this.llama = null;
  }
}

module.exports = HyMT3Translator;