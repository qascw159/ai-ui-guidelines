# 更新记录 · Changelog

版本号与 [package.json](package.json) 保持一致。下载时可用完整提交 SHA 固定版本。
Versions match [package.json](package.json). Use a full commit SHA for reproducible downloads.

## 1.4.0

- **平台适配**　前端设计规范补充了[各平台的复用与适配方式](README.md#各平台如何使用)。应用可读取 `tokens.json` 并适配本端单位。HTML、CSS 和 JavaScript 提供浏览器参考实现。
- **新增**　80 个组件均提供英文预览和可复制的英文 HTML。打开 `preview.en.html` 直接使用英文版，原有 `preview.html` 默认中文。两份文件均可离线使用，随 npm 包分发。
- **切换语言**　在任一预览或 `index.html` 右上角切换中英文，保留当前筛选和分组。`ui.json` 和 npm API 保留中文示例。

- **Platform guidance**　The front-end design guidelines now cover [reuse across platforms](README.en.md#choose-your-platform). Applications can read `tokens.json` and adapt units to their platform. HTML, CSS, and JavaScript provide the browser reference implementation.
- **Added**　All 80 components have English previews and copyable English HTML. Open `preview.en.html` for English or `preview.html` for Chinese. Both files work offline and ship in the npm package.
- **Language switching**　Switch languages in the upper right of either preview or `index.html` without losing filters or groups. The examples in `ui.json` and the npm API remain in Chinese.

## 1.3.0

- **修复**　数据表格的「全部状态」保留原生选择器，为箭头预留独立空间。窄屏换行时文字和图标仍在控件内。
- **新增**　中英文 README、贡献指南、轻量组件清单和跨浏览器回归测试。可从 npm 包读取 `ai-ui-guidelines/components/registry.json`。
- **维护**　每个组件独立存放，`index.html` 改由构建生成。原有组件 ID、npm 入口、离线预览和 `ui.json` 下载地址不变。

- **Fixed**　The data table keeps a native status picker with dedicated space for its arrow, including narrow layouts and enlarged text.
- **Added**　Bilingual documentation, a contribution guide, a compact registry and browser regression tests. Read the metadata from `ai-ui-guidelines/components/registry.json`.
- **Maintenance**　Each component has its own HTML source. The build generates `index.html`. Existing component IDs, package entry points and download URLs remain available.

## [1.2.0](https://github.com/qascw159/ai-ui-guidelines/commit/3ef771b15b99a3b17bc40c6aaf7c8fc5341dbdc9)

- 新增产品首屏与专题导读，更新桌面工作区，支持按场景收藏目录链接。
- Added product and editorial examples, refined the desktop workspace and introduced bookmarkable Web filters.

## [1.1.0](https://github.com/qascw159/ai-ui-guidelines/commit/b3bddb0ddf9e77baffea6b158f7865538b8919b3)

- 新增桌面 Web 组件、科研绘图和从 GitHub 安装的 npm 入口。
- Added desktop components, scientific charts and an npm entry point for installs from GitHub.
