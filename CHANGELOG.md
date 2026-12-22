# 更新记录 · Changelog

版本号与 [package.json](package.json) 保持一致。下载时可用完整提交 SHA 固定版本。
Versions match [package.json](package.json). Use a full commit SHA for reproducible downloads.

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
