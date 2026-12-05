# 第三方声明 / Third-Party Notices

本项目（修真一世 · 修仙人生模拟器）在玩法结构与代码组织上参考了下面两个开源项目。
两者的许可证情况**并不相同**，分别说明：

---

## 1. lifeRestart（现仓库名 `VickScarlet/remake`）

- 仓库：https://github.com/VickScarlet/lifeRestart （已改名为 `VickScarlet/remake`）
- 许可证：**MIT License**（GitHub API 标注 `spdx_id: MIT`，仓库根目录有 `LICENSE`）
- 版权：Copyright (c) 2021-2026 神戸小鳥 and 神户小德

本项目借鉴的是它的**玩法骨架**（抽天赋 / 分配属性 / 逐年推进 / 结算结局这一套流程），
以及这种「单页、零依赖、可离线打开」的产品形态。没有复制其源代码文件。

按 MIT 的要求，其版权与许可声明全文附在下面：

```
MIT License

Copyright (c) 2021-2026 神戸小鳥 and 神户小德

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 2. jian-yu-dan

- 仓库：https://github.com/bt070512/jian-yu-dan
- 许可证：**无**。仓库根目录没有 `LICENSE` / `COPYING` 文件，
  GitHub API 返回 `"license": null`，即默认保留所有权利（All rights reserved），
  未授予复制、修改、再分发或商用的许可。

因此本项目：

- **没有复制、改写或移植它的任何源码**（其 `engine.js` / `events.js` / `ui.js` /
  `config-data.js` / `resources/` 等文件一律未使用）；
- 只借用了「单文件静态站点、双击即玩」这一**结构思路**——这是通用做法，不构成对其表达的使用；
- 人物、势力、事件、数值、文案均为本项目自行设定，美术素材为本项目自行生成。

如果将来要从该项目引入任何代码或素材，必须先取得作者授权，并在本文件中补充说明。

---

## 3. 美术素材

`assets/` 下的 131 张图（人物立绘、势力印记、大陆横幅、境界徽记、灵根图标、结局插画、界面贴图）
均由本项目通过图像生成模型产出，随本项目一同按 MIT 许可发布。
生成用的提示词台账在 `build/art_prompts.json`，可复现。

字体使用系统字体（Noto Serif SC / 宋体 / 思源宋体等），未内嵌任何字体文件，不涉及字体授权问题。

---

## 4. 本项目自身的许可

代码与素材按 **MIT License** 发布，全文见仓库根目录 `LICENSE`。
