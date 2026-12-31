const {dialog, BrowserWindow} = require('electron');
const DateTime = require('./Datetime');
const Subtitle = require('./Subtitle');
const fs = require('fs');
const path = require('path');

module.exports = class ExportResult {
  /**
   * 导出 OCR 识别结果为 HTML 文件
   * @param {Object} result OCR 识别结果对象，包含 img 和 text
   * @returns {boolean} 返回导出是否成功
   */
  ocrResultHTML(result) {
    // 生成默认的文件名
    const defaultFileName = `OCR${DateTime.timestampFormat2(
      'y-m-d-h-i-s',
      DateTime.timestamp()
    )}.html`;

    // 读取模板
    let html = '';
    try {
      html = fs.readFileSync(
        path.normalize(path.join(__dirname, '../templates/ocr-result.html')),
        'utf-8'
      );
    } catch (error) {
      dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
        type: 'error',
        message: '无法读取 HTML 模板文件！',
        buttons: ['关闭'],
        defaultId: 0,
        title: '出错了',
        noLink: true
      });
      return false;
    }

    // 传过来的图片 src 是否是 base64
    if (!/base64/.test(result.img)) {
      // 获取图片后缀
      const imgType = path.extname(result.img).replace('.', '');
      // 把图片转为 base64
      try {
        result.img = fs.readFileSync(result.img).toString('base64');
        result.img = `data:image/${imgType};base64,${result.img}`;
      } catch (error) {
        result.img = '';
        dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
          type: 'error',
          message: '无法获取识别图片，导出的 HTML 可能不包含图片！',
          buttons: ['关闭'],
          defaultId: 0,
          title: '出错了',
          noLink: true
        });
      }
    }

    // 生成和替换模板
    html = html.replace('{{title}}', defaultFileName).replace('{{img}}', result.img);
    const textArr = result.text.split('\n');
    let text = '';
    textArr.forEach(val => {
      text += `<p>${val}</p>`;
    });
    html = html.replace('{{text}}', text);

    // 显示文件保存对话框
    const fileName = dialog.showSaveDialogSync(BrowserWindow.getFocusedWindow(), {
      title: '导出位置选择',
      buttonLabel: '导出',
      defaultPath: path.join(process.cwd(), defaultFileName)
    });
    if (fileName === undefined) return false;

    // 保存文件
    fs.writeFile(fileName, html, 'utf-8', error => {
      if (error) {
        dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
          type: 'error',
          message: '导出文件出错，请检查导出目录是否有写入权限和足够的存储空间！',
          buttons: ['关闭'],
          defaultId: 0,
          title: '出错了',
          noLink: true
        });
      }
    });
  }

  /**
   * 导出 OCR 识别结果为 TXT 文件
   * @param {Object} result OCR 识别结果对象，包含 text
   * @returns {boolean} 返回导出是否成功
   */
  ocrResultTxt(result) {
    // 生成默认的文件名
    const defaultFileName = `OCR${DateTime.timestampFormat2(
      'y-m-d-h-i-s',
      DateTime.timestamp()
    )}.txt`;

    // 显示文件保存对话框
    const fileName = dialog.showSaveDialogSync(BrowserWindow.getFocusedWindow(), {
      title: '导出位置选择',
      buttonLabel: '导出',
      defaultPath: path.join(process.cwd(), defaultFileName)
    });
    if (fileName === undefined) return false;

    // 保存文件
    fs.writeFile(fileName, result.text, 'utf-8', error => {
      if (error) {
        dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
          type: 'error',
          message: '导出文件出错，请检查导出目录是否有写入权限和足够的存储空间！',
          buttons: ['关闭'],
          defaultId: 0,
          title: '出错了',
          noLink: true
        });
      }
    });
  }

  /**
   * 导出翻译结果为 HTML 文件
   * @param {Object} result 翻译结果对象，包含 from、to、trans_result
   * @returns {boolean} 返回导出是否成功
   */
  translationResultHTML(result) {
    // 生成默认的文件名
    const defaultFileName = `翻译${DateTime.timestampFormat2(
      'y-m-d-h-i-s',
      DateTime.timestamp()
    )}.html`;

    // 读取模板
    let html = '';
    try {
      html = fs.readFileSync(
        path.normalize(path.join(__dirname, '../templates/translation-result.html')),
        'utf-8'
      );
    } catch (error) {
      dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
        type: 'error',
        message: '无法读取 HTML 模板文件！',
        buttons: ['关闭'],
        defaultId: 0,
        title: '出错了',
        noLink: true
      });
      return false;
    }

    // 生成模板内容
    html = html
      .replace('{{title}}', defaultFileName)
      .replace('{{from}}', result.from)
      .replace('{{to}}', `${result.to} - 来自 ${result.providerName}`);
    let src = '';
    let dst = '';
    // 把翻译结果用换行符拆分为数组
    result.src = result.src.split('\n');
    result.dst = result.dst.split('\n');
    // 使用 p 包裹每一行
    result.src.forEach(val => {
      src += `<p>${val}</p>`;
    });
    result.dst.forEach(val => {
      dst += `<p>${val}</p>`;
    });
    html = html.replace('{{src}}', src).replace('{{dst}}', dst);

    // 显示文件保存对话框
    const fileName = dialog.showSaveDialogSync(BrowserWindow.getFocusedWindow(), {
      title: '导出位置选择',
      buttonLabel: '导出',
      defaultPath: path.join(process.cwd(), defaultFileName)
    });
    if (fileName === undefined) return false;

    // 保存文件
    fs.writeFile(fileName, html, 'utf-8', error => {
      if (error) {
        dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
          type: 'error',
          message: '导出文件出错，请检查导出目录是否有写入权限和足够的存储空间！',
          buttons: ['关闭'],
          defaultId: 0,
          title: '出错了',
          noLink: true
        });
      }
    });
  }

  /**
   * 提示暂不支持导出该格式的字幕
   * 目前字幕的 SRT/ASS/SSA 三种格式均已支持，保留此方法用于后续扩展格式时的提示。
   * @param {string} format 字幕格式名称
   * @returns {void}
   */
  subtitleFormatNotSupported(format) {
    dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
      type: 'info',
      message: `暂不支持导出 ${format} 格式的字幕文件！`,
      buttons: ['知道了'],
      defaultId: 0,
      title: '暂不支持',
      noLink: true
    });
  }

  /**
   * 导出字幕翻译结果为 SRT 文件
   * 直接使用译文列表生成标准 SRT 文本（序号行、时间行、内容行，条目之间空行分隔），
   * 时间会自动规范化为 HH:MM:SS,mmm 格式；导出成功不弹提示，取消保存或写入失败返回 false。
   * @param {Array<{num?: number, time?: string, content?: string}>} list 字幕译文列表
   * @returns {boolean} 返回导出是否成功，取消保存、无内容或写入失败时返回 false
   */
  subtitleResultSrt(list) {
    // 没有可导出的字幕
    if (!Array.isArray(list) || list.length === 0) {
      dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
        type: 'error',
        message: '没有可以导出的字幕内容！',
        buttons: ['关闭'],
        defaultId: 0,
        title: '出错了',
        noLink: true
      });
      return false;
    }

    // 生成 SRT 字幕内容，时间统一转换为标准 SRT 时间格式
    const content = list
      .map((item, index) => {
        const num = Number.isInteger(item.num) ? item.num : index + 1;
        const time = typeof item.time === 'string' ? Subtitle.normalizeSrtTime(item.time) : '';
        const text = typeof item.content === 'string' ? item.content : '';
        return `${num}\n${time}\n${text}`;
      })
      .join('\n\n') + '\n';

    // 生成默认的文件名
    const defaultFileName = `字幕翻译${DateTime.timestampFormat2(
      'y-m-d-h-i-s',
      DateTime.timestamp()
    )}.srt`;

    // 显示文件保存对话框
    const fileName = dialog.showSaveDialogSync(BrowserWindow.getFocusedWindow(), {
      title: '导出位置选择',
      buttonLabel: '导出',
      defaultPath: path.join(process.cwd(), defaultFileName),
      filters: [
        {
          name: 'SRT 字幕文件',
          extensions: ['srt']
        }
      ]
    });
    if (fileName === undefined || fileName === '') return false;

    // 确保文件后缀为 .srt
    const filePath = path.extname(fileName).toLowerCase() === '.srt' ? fileName : `${fileName}.srt`;

    // 保存文件
    try {
      fs.writeFileSync(filePath, content, 'utf-8');
      return true;
    } catch (error) {
      dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
        type: 'error',
        message: '导出文件出错，请检查导出目录是否有写入权限和足够的存储空间！',
        buttons: ['关闭'],
        defaultId: 0,
        title: '出错了',
        noLink: true
      });
      return false;
    }
  }

  /**
   * 导出字幕翻译结果为 ASS 文件
   * 原字幕为 ASS 时基于原文件替换译文，保留原有样式和特效；原字幕为其它格式（或没有源文件）时，
   * 使用默认 ASS 样式模板生成，具体处理见 _subtitleResultTimedScript。
   * @param {Array<{num: number, time: string, content: string}>} list 字幕译文列表
   * @param {string} [sourcePath] 原字幕文件路径，可为空
   * @returns {boolean} 返回导出是否成功
   */
  subtitleResultAss(list, sourcePath) {
    return this._subtitleResultTimedScript(
      list, sourcePath, 'ass', 'ASS', Subtitle.buildAss, Subtitle.buildAssDefault
    );
  }

  /**
   * 导出字幕翻译结果为 SSA 文件
   * 原字幕为 SSA 时基于原文件替换译文，保留原有样式和特效；原字幕为其它格式（或没有源文件）时，
   * 使用默认 SSA 样式模板生成，具体处理见 _subtitleResultTimedScript。
   * @param {Array<{num: number, time: string, content: string}>} list 字幕译文列表
   * @param {string} [sourcePath] 原字幕文件路径，可为空
   * @returns {boolean} 返回导出是否成功
   */
  subtitleResultSsa(list, sourcePath) {
    return this._subtitleResultTimedScript(
      list, sourcePath, 'ssa', 'SSA', Subtitle.buildSsa, Subtitle.buildSsaDefault
    );
  }

  /**
   * 基于原 ASS/SSA 字幕文件导出对应格式的字幕
   * 处理流程：
   * 1. 校验译文列表非空；
   * 2. 判断源字幕格式是否与导出格式一致：一致时读取原字幕文件并保留原样式和特效，
   *    不一致或没有源文件时使用默认样式模板生成，避免找不到原样式导致失败；
   * 3. 弹出保存位置对话框，自动补全对应扩展名后写入文件（默认模板导出带 UTF-8 BOM）；
   * 4. 失败或异常时弹出错误提示，成功不弹提示。
   * @param {Array<{num: number, time: string, content: string}>} list 字幕译文列表
   * @param {string} sourcePath 原字幕文件路径
   * @param {string} ext 字幕格式扩展名（ass 或 ssa）
   * @param {string} label 字幕格式名称（ASS 或 SSA）
   * @param {Function} build 基于原内容和译文生成新内容的函数，保留原有样式和特效
   * @param {Function} buildDefault 使用默认样式生成内容的函数
   * @returns {boolean} 返回导出是否成功，取消保存或发生错误时返回 false
   */
  _subtitleResultTimedScript(list, sourcePath, ext, label, build, buildDefault) {
    /**
     * 显示导出错误提示对话框
     * @param {string} message 错误信息
     * @returns {void}
     */
    const showError = message => {
      dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
        type: 'error',
        message: message,
        buttons: ['关闭'],
        defaultId: 0,
        title: '出错了',
        noLink: true
      });
    };

    // 没有译文时直接报错，不弹出保存对话框
    if (!Array.isArray(list) || list.length === 0) {
      showError('没有可以导出的字幕内容！');
      return false;
    }

    // 判断导入的字幕格式是否与导出格式一致
    const sourceExt = typeof sourcePath === 'string' ? path.extname(sourcePath).toLowerCase() : '';
    let hasBom = false;
    let built;

    if (sourceExt === `.${ext}`) {
      // 同格式：读取原字幕文件，保留原有 BOM、换行符、样式和特效
      let buffer;
      try {
        buffer = fs.readFileSync(sourcePath);
      } catch (error) {
        showError(`读取原 ${label} 字幕文件失败：${error.message}`);
        return false;
      }
      // 记录原文件是否带 UTF-8 BOM，导出时保持一致
      hasBom = buffer.length >= 3 &&
        buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF;
      let originalContent = buffer.toString('utf8');
      if (originalContent.charCodeAt(0) === 0xFEFF) {
        originalContent = originalContent.slice(1);
      }
      // 基于原文件替换译文，保留样式与特效
      built = build(originalContent, list);
    } else {
      // 不同格式或没有原字幕文件：使用默认样式模板生成，避免找不到原样式而失败
      built = buildDefault(list);
      // 默认模板生成的 UTF-8 字幕带 BOM，便于播放器正确识别编码
      hasBom = true;
    }

    if (built.result !== 'success') {
      showError(built.msg || `生成 ${label} 字幕失败！`);
      return false;
    }

    // 生成默认的文件名：字幕翻译+时间戳+扩展名
    const defaultFileName = `字幕翻译${DateTime.timestampFormat2(
      'y-m-d-h-i-s',
      DateTime.timestamp()
    )}.${ext}`;

    // 显示文件保存对话框
    const fileName = dialog.showSaveDialogSync(BrowserWindow.getFocusedWindow(), {
      title: '导出位置选择',
      buttonLabel: '导出',
      defaultPath: path.join(process.cwd(), defaultFileName),
      filters: [
        {
          name: `${label} 字幕文件`,
          extensions: [ext]
        }
      ]
    });
    if (fileName === undefined || fileName === '') return false;

    // 用户未填写对应后缀时自动补全，确保文件后缀与字幕格式一致
    const filePath = path.extname(fileName).toLowerCase() === `.${ext}` ? fileName : `${fileName}.${ext}`;

    // 保存文件，按需写入 UTF-8 BOM
    try {
      fs.writeFileSync(filePath, (hasBom ? '\uFEFF' : '') + built.content, 'utf-8');
      return true;
    } catch (error) {
      showError('导出文件出错，请检查导出目录是否有写入权限和足够的存储空间！');
      return false;
    }
  }

  /**
   * 导出翻译结果为 TXT 文件
   * @param {Object} result 翻译结果对象，包含 from、to、trans_result
   * @returns {boolean} 返回导出是否成功
   */
  translationResultTxt(result) {
    // 生成默认的文件名
    const defaultFileName = `翻译${DateTime.timestampFormat2(
      'y-m-d-h-i-s',
      DateTime.timestamp()
    )}.txt`;

    // 显示文件保存对话框
    const fileName = dialog.showSaveDialogSync(BrowserWindow.getFocusedWindow(), {
      title: '导出位置选择',
      buttonLabel: '导出',
      defaultPath: path.join(process.cwd(), defaultFileName)
    });
    if (fileName === undefined) return false;

    // 要导出的内容
    let resultContent = '原文 ' + result.from;
    resultContent += '\n' + result.src;
    resultContent += '\n\n译文 ' + result.to;
    resultContent += '\n' + result.dst;
    resultContent += `\n\n来自${result.providerName}`;

    // 保存文件
    fs.writeFile(fileName, resultContent, 'utf-8', error => {
      if (error) {
        dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow(), {
          type: 'error',
          message: '导出文件出错，请检查导出目录是否有写入权限和足够的存储空间！',
          buttons: ['关闭'],
          defaultId: 0,
          title: '出错了',
          noLink: true
        });
      }
    });
  }
};