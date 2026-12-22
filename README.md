# AI UI Guidelines

一套给 AI 编程助手和前端开发者共用的中文视觉规范。用两份 CSS 统一配色、字号、间距、圆角和交互状态，用可运行的示例告诉 AI 如何组合组件。

![组件预览](demo/preview.png)

## 给 AI 的使用方法

1. 将 [AGENTS.md](AGENTS.md)、[DESIGN.md](DESIGN.md) 和 [styles](styles/) 放到目标项目。若已有项目指令，合并其中的界面规则，并保留原有约定。若需要 AI 参考完整示例，同时复制 `index.html` 和 `demo/` 或提供它们的路径。
2. 让 AI 读取上述文档。对于不会自动加载 AGENTS.md 的工具，显式附加文件。只复制提示词时，工具仍然需要访问这些文件。
3. 说明页面用途、使用者、主要操作与已有技术栈。例如：

> 按 AGENTS.md 和 DESIGN.md 修改现有的项目列表页。沿用 Vue 组件与数据接口，复用 styles 中的变量和组件。让项目负责人能搜索项目、查看发布状态并新建项目。补齐首次使用、无搜索结果、加载失败和重试状态。完成后验证深浅主题、键盘操作及手机布局。

## 预览和接入

下载后直接打开 [index.html](index.html)。选择「代码」查看并复制 HTML，选择「设计变量」复制 CSS 变量用法。示例页不连接服务器，按钮只演示反馈，表单校验逻辑位于 [demo/catalog.js](demo/catalog.js)。项目中需自行连接业务行为。

按顺序引入两份样式即可使用组件，无需构建或安装运行时依赖。React 中把 `class` 改为 `className`，把 `for` 改为 `htmlFor`。

```html
<link rel="stylesheet" href="styles/tokens.css">
<link rel="stylesheet" href="styles/components.css">

<section class="ui-card ui-stack" aria-labelledby="project-title">
  <div class="ui-row">
    <strong id="project-title">项目概览</strong>
    <span class="ui-badge ui-badge--success">已发布</span>
  </div>
  <p class="ui-hint">团队成员可以查看当前版本。</p>
  <div class="ui-row">
    <a class="ui-button" href="/projects">查看项目列表</a>
  </div>
</section>
```

| 文件 | 用途 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | AI 实现界面的步骤与交付要求 |
| [DESIGN.md](DESIGN.md) | 视觉层级、组合规则、表单实例与验收清单 |
| [styles/tokens.css](styles/tokens.css) | 颜色、字体、字号、间距、圆角 |
| [styles/components.css](styles/components.css) | 按钮、输入框、状态标签、提示、卡片和布局 |

在 `<html>` 上设置 `data-theme="dark"` 启用深色主题，移除属性或设置为 `light` 恢复浅色。品牌定制从覆盖两套主题的 `--ui-primary` 和 `--ui-on-primary` 开始。页面背景和正文可使用 `--ui-bg` 和 `--ui-text`，组件样式不重置全局标签。

## 验证

- 运行 `python3 tests/contrast.py` 检查两套主题中默认状态的 32 组文字、控件配色。仅需 Python 3 标准库。
- 如需测试示例页面，在 Python 虚拟环境运行以下命令。脚本优先使用系统的 Chromium，找不到时使用 Playwright 安装的版本。

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/catalog.py
```

自动检查覆盖三种视口下的横向溢出、主题切换、示例搜索、复制、弹窗焦点恢复和邮箱输入纠错。实际页面还需按 [验收清单](DESIGN.md#验收清单) 检查内容、业务状态和可访问性。
