# 贡献指南 · Contributing

[中文](#中文) · [English](#english)

## 中文

### 构建与验证

在仓库根目录使用 Node.js 22 或更新版、npm 和 Python 3.11 或更新版。建议在 Python 虚拟环境中安装浏览器测试依赖。

```sh
npm run build
npm run check
python3 -m pip install -r tests/requirements.txt
python3 -m playwright install chromium
npm test
```

`npm run build` 调用 `python3 scripts/build.py`。只想构建时可直接运行这条 Python 命令。`npm run check` 检查构建产物同步、颜色对比度、单元测试和 npm 离线打包安装。`npm test` 还会运行 Chromium 测试。

修改表格筛选控件时，可额外验证 WebKit 和 Firefox 的原生控件布局。

```sh
python3 -m playwright install webkit firefox
python3 tests/table_filter.py --browser webkit
python3 tests/table_filter.py --browser firefox
```

### 新增组件

1. 在 [注册表](components/registry.json) 的 `components` 数组中，按预览顺序插入下方条目。选取唯一、稳定的小写短横线 ID。写清用途，列出实际支持的状态，英文名称放在 `label` 中。
2. 按 `categories` 查找分类目录。例如 `基础` 对应 `basic`，`Web` 对应 `web`。创建 `components/<目录>/<id>.html`，只写可复用的 HTML，省去目录外框和元数据注释。
3. Web 组件还需填写 `group`，值取自 `webGroups`。例如 `#web/data` 对应 `数据管理`，可参考 [数据表格](components/web/web-table.html)。其他分类省略 `group`。跨栏预览可加 `"wide": true`，科研绘图示例可加 `"research": true`。
4. 优先复用 [现有样式](styles/components.css) 和 [设计变量](styles/tokens.css)。新增选择器限定在组件内，[交互脚本](styles/behaviors.js) 按实例绑定事件。目录专用的标记、样式和行为分别放在 `demo/index.template.html`、`demo/catalog.css` 和 `demo/catalog.js`。
5. 重新构建，在目录和离线预览中搜索组件 ID，检查复制出的 HTML 能独立复用。将生成的 `index.html`、`ui.json`、`preview.html` 随源文件一起提交，避免直接修改产物。

### 注册示例 Registration example

`components/registry.json` → `components`

```json
{
  "id": "save-time",
  "name": "保存时间",
  "label": "Last saved",
  "category": "基础",
  "usage": "在编辑器中显示最近一次成功保存的本地时间。",
  "states": ["已保存"]
}
```

`components/basic/save-time.html`

```html
<p class="ui-hint">上次保存于 <time datetime="14:32">14:32</time></p>
```

### 提交变更

- 修复问题时附上复现步骤并补充回归测试。按[验收清单](DESIGN.md#验收清单)检查深浅主题、360 / 768 / 1440 px、长文本和缩放。交互控件保留可访问名称、可见焦点和键盘操作。
- 对外行为或组件清单变化时，同步 [中文说明](README.md)、[英文说明](README.en.md)、[AI 入口](llms.txt) 和 [更新记录](CHANGELOG.md)。发布版本号以 `package.json` 为准。
- 在 PR 中说明改动原因、涉及的组件 ID、兼容性影响和测试结果。视觉改动附截图，注明视口、主题和未验证项。

## English

### Build and verify

Use Node.js 22 or later, npm and Python 3.11 or later. Run the commands from the repository root. A Python virtual environment keeps the browser test dependencies isolated.

```sh
npm run build
npm run check
python3 -m pip install -r tests/requirements.txt
python3 -m playwright install chromium
npm test
```

`npm run build` runs `python3 scripts/build.py`, which also works without Node.js. `npm run check` checks for stale generated files, verifies color contrast, runs unit tests and installs the packed npm archive offline. `npm test` adds the Chromium suite.

For changes to the table filter, you can also check native control layout in WebKit and Firefox.

```sh
python3 -m playwright install webkit firefox
python3 tests/table_filter.py --browser webkit
python3 tests/table_filter.py --browser firefox
```

### Add a component

1. Insert the [example entry](#注册示例-registration-example) into the ordered `components` array in the [registry](components/registry.json). Choose a unique, stable, lowercase kebab-case ID. Describe the use case, list the supported states and put the English name in `label`.
2. Look up the directory in `categories`. For example, `基础` maps to `basic` and `Web` maps to `web`. Save the reusable markup in `components/<directory>/<id>.html`. Omit gallery wrappers and metadata comments.
3. Only Web components need a `group`. Use a value from `webGroups`, such as `数据管理` for `#web/data`. See the [data table](components/web/web-table.html). Set `"wide": true` to span the gallery grid or `"research": true` to include a scientific chart in the research view.
4. Reuse [component styles](styles/components.css) and [tokens](styles/tokens.css). Scope new selectors to the component and bind [event handlers](styles/behaviors.js) per instance. Keep gallery-specific markup, styles and behavior in `demo/index.template.html`, `demo/catalog.css` and `demo/catalog.js`.
5. Rebuild, search for the ID in both previews and verify the copied markup works outside the gallery. Commit the generated `index.html`, `ui.json` and `preview.html` with the source changes. Never edit them by hand.

### Submit a change

- Include reproduction steps and a regression test for fixes. Follow the [acceptance checklist](DESIGN.md#验收清单) in both themes at 360, 768 and 1440 px. Check long text, zoom, accessible names, visible focus and keyboard interaction.
- When the public behavior or catalog changes, update the [Chinese README](README.md), [English README](README.en.md), [AI entry point](llms.txt) and [changelog](CHANGELOG.md). Keep the release version in `package.json`.
- In the pull request, explain the motivation, affected component IDs, compatibility impact and test results. For visual changes, include screenshots with viewport and theme details. Note any gaps in verification.
