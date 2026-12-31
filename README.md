OCRanslate 是一个使用 Electron 开发的 OCR 文字识别 + 翻译 + 视频字幕翻译的程序，也是我为了解决个人需求开发的程序。

程序目前支持完全离线的 OCR 文字识别，可以使用 PaddleOCR 和 TesseractOCR 两个模型，也支持完全离线的翻译，离线翻译使用 Hy-MT3，这是一个 LLM 翻译模型，翻译质量比传统机器翻译更好。

程序也支持在线 API，在线翻译使用的是传统机器翻译，质量可能不如 LLM，但是速度很快，可以瞬间翻译全文。

## 支持的在线 API

下面是支持的在线 API：

* 百度通用文字识别 - 通用文字识别（标准版）
* 百度通用文字识别 - 通用文字识别（高精度版）
* 腾讯通用文字识别 - 通用印刷体识别（标准版）
* 腾讯通用文字识别 - 通用印刷体识别（高精度版）
* 腾讯通用文字识别 - 广告文字识别
* 腾讯通用文字识别 - 手写体识别
* 腾讯文字识别API2022 - 通用印刷体识别（精简版）
* 腾讯文字识别API2022 - 通用印刷体识别（高速版）
* 科大讯飞 - 通用文字识别
* 有道智云 - 通用文字识别
* 阿里云 - 通用文字识别 - 通用文字识别
* 阿里云 - 通用文字识别 - 全文识别高精版
* 百度翻译 - 通用文本翻译
* 腾讯机器翻译 - 文本翻译
* 讯飞机器翻译 - 机器翻译
* 阿里机器翻译 - 通用翻译
* 有道翻译 - 文字翻译

下面是 API 申请地址：

* 百度 OCR API [https://ai.baidu.com/tech/ocr_general](https://ai.baidu.com/tech/ocr_general)
* 腾讯 OCR API [https://cloud.tencent.com/product/ocr-catalog](https://cloud.tencent.com/product/ocr-catalog)
* 科大讯飞 OCR API [https://www.xfyun.cn/services/common-ocr](https://www.xfyun.cn/services/common-ocr)
* 有道智云 OCR API [https://ai.youdao.com/product-ocr-print.s](https://ai.youdao.com/product-ocr-print.s)
* 阿里云 OCR API [https://ai.aliyun.com/ocr](https://ai.aliyun.com/ocr)
* 百度翻译 API [https://fanyi-api.baidu.com/](https://fanyi-api.baidu.com/)
* 腾讯机器翻译 API [https://cloud.tencent.com/product/tmt](https://cloud.tencent.com/product/tmt)
* 有道翻译 API [https://ai.youdao.com/product-fanyi-text.s](https://ai.youdao.com/product-fanyi-text.s)
* 讯飞翻译 API [https://www.xfyun.cn/services/xftrans](https://www.xfyun.cn/services/xftrans)
* 阿里翻译 API [https://www.aliyun.com/product/ai/alimt](https://www.aliyun.com/product/ai/alimt)

腾讯、有道、讯飞、阿里的文字识别和翻译使用的是相同的密钥。

## PaddleOCR

PaddleOCR 是百度开源的 OCR 识别模型，中文的识别准确率比 TesseractOCR 高很多，速度也比 TesseractOCR 更快。

程序已经内置了 PP-OCRv6 的识别模型，离线识别，可无限次使用。

PaddleOCR 相比在线的高精度 OCR 识别服务的准确率可能会略差一些，但是用于一般的截图识别已经足够。

## TesseractOCR

Tesseract 是 Google 开源的 OCR 识别模型，支持全球 100 多种语言的识别，中文识别的准确率相比国内互联网公司提供的在线 OCR 服务来说会差一些，英文的准确率还可以。

如果你主要用来识别英文翻译的话，Tesseract 正好合适，英文识别准确率还可以，本地离线识别，不限次数。

软件内置了中文和英文的 Tesseract 识别模型，如果需要更多语言可以在软件的 Tesseract 语言模型管理页面下载。

## Hy-MT3

Hy-MT3 是腾讯开源的一个翻译模型，这是一个 LLM 的翻译模型，相比传统的机器翻译来说，准确率要更好，译文也更通顺。

目前可选 30B 7B 1.8B 三种参数。

## 使用说明

[Releases](https://github.com/changbin1997/OCRanslate/releases) 中提供了 Windows 安装包 `OCRanslate-win.exe` 和免安装的 `OCRanslate-win-portable.zip` ，安装包安装完成后在桌面会创建快捷方式，免安装的 zip 解压后找到 `OCRanslate.exe` 打开就可以使用。

OCR 识别界面如下：

![OCRanslate的OCR识别页面](screenshot/ocr-page.png)

右上方可以选择 API 接口，点击左侧选择图片文件，也可以直接把图片文件拖到左侧识别，识别后的文本内容会显示在右侧，如下：

![OCRanslate识别结果](screenshot/ocr-result.png)

默认只能使用离线识别，可以选择 PaddleOCR 或 TesseractOCR，PaddleOCR 的准确率更高，速度更快。

如果要使用在线 API，需要在设置填写 API 秘钥。

点击 **朗读** 可以朗读识别文本，语音在本地合成，无需等待，不限次数。

**导出** 功能可以把文字识别结果导出为 TXT 文件或包含图片和识别文字的 HTML 文件。

点击上方工具栏 **翻译** 会跳转到翻译页面，识别文本会自动传到原文输入框，点击右箭头就可以直接翻译了。

你也可以从左侧的侧边栏进入翻译页面，手动输入内容翻译，如下：

![OCRanslate的翻译页面](screenshot/translate-page.png)

上面使用的是 Hy-MT3-1.8B，这是参数最小的模型，不同参数的模型翻译质量也会不一样。

翻译页面的语音也是在本地合成的。

翻译的 **导出** 可以把翻译原文和译文导出为 TXT 或 HTML 文件。

**收藏** 可以把本次翻译的原文和译文保存到软件的 SQLite 数据库中，在左侧侧边栏的 **收藏**可以查看保存的翻译。

## 视频字幕翻译

视频字幕可以导入 SRT、ASS、SSA 字幕，可以使用本地 Hy-MT3 离线翻译，也可以使用在线翻译服务。

翻译完成后可以导出 SRT、ASS、SSA 字幕，如果导入的是 ASS SSA 特效字幕，导出时如果选择的格式不变，导出的字幕还是可以保持原字幕的样式。

![字幕翻译](./screenshot/subtitle-page.png)

## 选择屏幕区域识别

除了选择图片识别外，你也可以通过快捷键来选择屏幕区域识别，在 **设置** 中开启 **全局快捷键**，快捷键的按键可以自定义，使用的 API 接口也可以自定义，你还可以设置识别完成后自动翻译和朗读之类的。

在软件运行的情况下，你只需要按下设置的快捷键就会弹出一个类似于截图的界面，你可以选择要识别的区域，选择完成后按下 **完成** 就可以识别选择的屏幕区域。

![选择屏幕区域识别](screenshot/screenshot-ocr.png)

如果你设置了识别完成后翻译的话，识别完成后就会自动翻译，翻译语言默认使用上次的翻译设置，你也可以不开启自动翻译，识别完成后手动点击翻译可以选择语言。

软件最小化或在其它窗口也可以按快捷键识别翻译。

如果你在玩游戏或看视频的时候，遇到需要翻译的文字也可以按快捷键选择屏幕区域识别翻译，翻译完成后也可以选择自动朗读，无需切换窗口查看翻译结果。

## 固定屏幕区域识别

固定屏幕区域识别就是预先设置一个屏幕区域，按下快捷键后软件可以自动截取设置的区域识别翻译，不需要每次都选择区域识别翻译。

如果你需要翻译视频或游戏的字幕就可以使用固定区域识别翻译，在字幕变换的时候，你只需要按下快捷键就能翻译朗读。

## 剪贴板翻译

你可以设置一个快捷键，按下快捷键后，软件可以读取剪贴板的文本翻译，翻译完成后可以自动朗读。

软件最小化或在其它窗口也能使用。

## 使用统计

为了避免额度用完导致扣费，OCRanslate 还提供了一个历史记录页面来查看使用统计，如下：

![OCRanslate的记录总览页面](screenshot/history-page.png)

你还可以查看更详细的 OCR 或翻译历史记录：

![OCRanslate的OCR历史记录表格](screenshot/ocr-table.png)

只有成功识别才会加入历史记录，失败或出错不会加入记录，离线识别和翻译不会加入记录。

## 注意事项

语音合成功能需要你的电脑上安装了语音库才能使用，一般的 Windows 10 以上的系统都会有语音库，只有一些修改过的精简版或 GHOST 的系统才会删除语音库。

软件没有服务器，不会联网，只有在线 OCR 识别和翻译会连接到 API 服务器，在线服务是直连 API 服务器的，不会经过我的服务器。

软件的数据保存使用的是 SQLite 数据库，第一次进入软件后会在软件目录生成一个 `data.db` 的数据文件，软件设置和历史记录就保存在 `data.db` 中。