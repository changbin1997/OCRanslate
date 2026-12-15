const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

/**
 * 从 Content-Disposition 响应头解析文件名
 * @param {string | null} disposition
 * @returns {string | null}
 */
function parseFilenameFromDisposition(disposition) {
  if (!disposition || typeof disposition !== 'string') {
    return null;
  }

  // 优先匹配 RFC 5987 格式：filename*=UTF-8''...
  const utf8Match = disposition.match(/filename\*\s*=\s*([^;]+)/i);
  if (utf8Match && utf8Match[1]) {
    let rawValue = utf8Match[1].trim();
    const parts = rawValue.split("''");
    const encodedName = parts.length === 2 ? parts[1] : rawValue;
    const cleaned = encodedName.replace(/^["']|["']$/g, '');
    try {
      const decoded = decodeURIComponent(cleaned);
      if (decoded) {
        return decoded;
      }
    } catch {
      if (cleaned) {
        return cleaned;
      }
    }
  }

  // 其次匹配普通格式：filename="..." 或 filename=...
  const asciiMatch = disposition.match(/filename\s*=\s*("([^"]*)"|([^;\s]+))/i);
  if (asciiMatch) {
    const name = (asciiMatch[2] ?? asciiMatch[3] ?? '').trim();
    if (name) {
      return name;
    }
  }

  return null;
}

/**
 * 从 URL 路径解析文件名
 * @param {string} urlStr
 * @returns {string | null}
 */
function parseFilenameFromUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length === 0) {
      return null;
    }
    const lastSegment = segments[segments.length - 1];
    try {
      return decodeURIComponent(lastSegment);
    } catch {
      return lastSegment;
    }
  } catch {
    return null;
  }
}

/**
 * 清洗文件名，防止路径穿越或非法字符
 * @param {string} rawName
 * @returns {string}
 */
function sanitizeFileName(rawName) {
  const base = path.basename(String(rawName || '').trim());
  // 替换路径分隔符与控制字符
  const safe = base.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim();
  if (!safe || safe === '.' || safe === '..') {
    return 'downloaded-file';
  }
  return safe;
}

/**
 * 安全删除文件（忽略不存在的文件）
 * @param {string} filePath
 */
async function safeUnlink(filePath) {
  if (!filePath) {
    return;
  }
  try {
    await fsp.unlink(filePath);
  } catch (err) {
    if (err && err.code !== 'ENOENT') {
      // 忽略清理阶段的次要错误，避免覆盖主错误
    }
  }
}

/**
 * 解析 Content-Length 为有效总字节数
 * @param {Headers} headers
 * @returns {number | null}
 */
function parseTotalBytes(headers) {
  const raw = headers.get('content-length');
  if (!raw) {
    return null;
  }
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num <= 0) {
    return null;
  }
  return num;
}

/**
 * 计算整数进度百分比（0 ~ 100）
 * @param {number} downloadedBytes
 * @param {number | null} totalBytes
 * @returns {{ hasProgress: boolean, percent: number | null }}
 */
function calcProgressInfo(downloadedBytes, totalBytes) {
  if (typeof totalBytes === 'number' && totalBytes > 0) {
    const rawPercent = Math.floor((downloadedBytes / totalBytes) * 100);
    const percent = Math.max(0, Math.min(100, rawPercent));
    return { hasProgress: true, percent };
  }
  return { hasProgress: false, percent: null };
}

class FileDownloader {
  /**
   * @param {object} [defaultOptions]
   */
  constructor(defaultOptions = {}) {
    this.defaultOptions = defaultOptions && typeof defaultOptions === 'object' ? defaultOptions : {};
  }

  /**
   * 流式下载文件到本地
   * @param {object} options
   * @param {string} options.url 文件 URL
   * @param {string} options.dir 存放目录路径
   * @param {string} [options.fileName] 新文件名（省略则使用服务器文件名）
   * @param {number} [options.timeout] 超时时间（毫秒）
   * @param {Record<string, string>} [options.headers] 自定义请求头
   * @param {(progress: { totalBytes: number | null, downloadedBytes: number, percent: number | null, hasProgress: boolean }) => void} [options.progress]
   * @param {(err: Error | null, result?: { filePath: string, fileName: string, downloadedBytes: number, totalBytes: number | null }) => void} [callback]
   * @returns {Promise<{ filePath: string, fileName: string, downloadedBytes: number, totalBytes: number | null }>}
   */
  download(options, callback) {
    const hasCallback = typeof callback === 'function';
    const promise = this._executeDownload(options);

    if (!hasCallback) {
      return promise;
    }

    // 兼容回调风格：始终通过 callback 返回结果或错误，同时返回 promise 防止未捕获拒绝
    promise.then(
      (result) => {
        callback(null, result);
      },
      (err) => {
        callback(err instanceof Error ? err : new Error(String(err)));
      }
    );

    return promise;
  }

  /**
   * @private
   * @param {object} options
   */
  async _executeDownload(options) {
    if (!options || typeof options !== 'object') {
      throw new TypeError('下载参数必须是一个对象');
    }

    const url = options.url;
    const dir = options.dir;
    const customFileName = options.fileName ?? options.filename;
    const timeout = options.timeout ?? this.defaultOptions.timeout;
    const headers = {
      ...(this.defaultOptions.headers || {}),
      ...(options.headers || {})
    };
    const onProgress = typeof options.progress === 'function' ? options.progress : null;

    if (typeof url !== 'string' || !url.trim()) {
      throw new TypeError('必须提供有效的 url');
    }
    if (typeof dir !== 'string' || !dir.trim()) {
      throw new TypeError('必须提供有效的存放目录 dir');
    }
    if (timeout !== undefined && (typeof timeout !== 'number' || !Number.isFinite(timeout) || timeout <= 0)) {
      throw new TypeError('timeout 必须是正数（毫秒）');
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch {
      throw new TypeError(`无效的 URL: ${url}`);
    }
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      throw new TypeError(`不支持的协议: ${parsedUrl.protocol}`);
    }

    const resolvedDir = path.resolve(dir);
    await fsp.mkdir(resolvedDir, { recursive: true });

    const controller = new AbortController();
    let isTimedOut = false;
    let timerId = null;

    const armTimer = () => {
      if (typeof timeout !== 'number') {
        return;
      }
      if (timerId) {
        clearTimeout(timerId);
      }
      timerId = setTimeout(() => {
        isTimedOut = true;
        controller.abort(new Error(`下载超时（${timeout}ms）`));
      }, timeout);
      if (typeof timerId.unref === 'function') {
        timerId.unref();
      }
    };

    const clearTimer = () => {
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
    };

    const emitProgress = (totalBytes, downloadedBytes) => {
      if (!onProgress) {
        return;
      }
      const { hasProgress, percent } = calcProgressInfo(downloadedBytes, totalBytes);
      onProgress({
        totalBytes,
        downloadedBytes,
        percent,
        hasProgress
      });
    };

    let tempPath = null;
    let finalPath = null;
    let fileStream = null;
    let reader = null;

    try {
      armTimer();

      const response = await fetch(parsedUrl.toString(), {
        method: 'GET',
        headers,
        signal: controller.signal,
        redirect: 'follow'
      });

      if (!response.ok) {
        throw new Error(`下载失败，HTTP 状态码: ${response.status} ${response.statusText || ''}`.trim());
      }

      if (!response.body || typeof response.body.getReader !== 'function') {
        throw new Error('响应体不支持 ReadableStream 流式读取');
      }

      const dispositionName = parseFilenameFromDisposition(response.headers.get('content-disposition'));
      const urlName = parseFilenameFromUrl(response.url || parsedUrl.toString());
      const resolvedFileName = sanitizeFileName(customFileName || dispositionName || urlName || 'downloaded-file');

      finalPath = path.join(resolvedDir, resolvedFileName);
      const uniqueSuffix = `${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      tempPath = path.join(resolvedDir, `.${resolvedFileName}.${uniqueSuffix}.part`);

      const totalBytes = parseTotalBytes(response.headers);
      let downloadedBytes = 0;

      // 无论能否获取总大小/进度，开始读取前先触发一次进度回调
      emitProgress(totalBytes, downloadedBytes);

      fileStream = fs.createWriteStream(tempPath, { flags: 'wx' });
      reader = response.body.getReader();

      while (true) {
        // 每次读取块前刷新超时计时器（同时覆盖连接与传输停滞场景）
        armTimer();

        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        if (!value || value.byteLength === 0) {
          continue;
        }

        const chunk = Buffer.from(value.buffer, value.byteOffset, value.byteLength);
        const canContinue = fileStream.write(chunk);
        if (!canContinue) {
          await new Promise((resolve, reject) => {
            const onDrain = () => {
              cleanup();
              resolve();
            };
            const onError = (err) => {
              cleanup();
              reject(err);
            };
            const cleanup = () => {
              fileStream.off('drain', onDrain);
              fileStream.off('error', onError);
            };
            fileStream.on('drain', onDrain);
            fileStream.on('error', onError);
          });
        }

        downloadedBytes += chunk.length;
        emitProgress(totalBytes, downloadedBytes);
      }

      // 关闭写入流并等待刷盘完成
      await new Promise((resolve, reject) => {
        fileStream.on('error', reject);
        fileStream.end(() => {
          fileStream.off('error', reject);
          resolve();
        });
      });
      fileStream = null;

      // 若服务端声明了 Content-Length，校验实际下载字节数是否一致
      if (typeof totalBytes === 'number' && downloadedBytes !== totalBytes) {
        throw new Error(`文件大小不完整：期望 ${totalBytes} 字节，实际下载 ${downloadedBytes} 字节`);
      }

      // 若全程没有可计算进度（hasProgress 为 false），确保至少触发一次进度回调
      if (totalBytes === null) {
        emitProgress(null, downloadedBytes);
      }

      // 原子替换为目标文件
      await fsp.rename(tempPath, finalPath);
      tempPath = null;

      return {
        filePath: finalPath,
        fileName: resolvedFileName,
        downloadedBytes,
        totalBytes
      };
    } catch (err) {
      clearTimer();

      if (reader) {
        try {
          await reader.cancel();
        } catch {
          // 忽略取消读取时的错误
        }
      }

      if (fileStream && !fileStream.closed) {
        fileStream.destroy();
      }

      // 清理临时文件及可能已生成的目标文件，避免残留
      await safeUnlink(tempPath);
      await safeUnlink(finalPath);

      if (isTimedOut) {
        throw new Error(`下载超时（${timeout}ms）`);
      }

      if (err instanceof Error) {
        throw err;
      }
      throw new Error(String(err));
    } finally {
      clearTimer();
    }
  }
}

/**
 * 导出工厂函数：module.exports = () => {}
 * 返回可复用的下载器实例（同时兼容直接调用 downloader.download(...)）
 */
module.exports = function createDownloader(defaultOptions = {}) {
  return new FileDownloader(defaultOptions);
};