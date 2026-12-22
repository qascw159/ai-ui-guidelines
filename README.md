# AI UI Guidelines

**简体中文** · [English](README.en.md)　|　[贡献指南](CONTRIBUTING.md) · [更新记录](CHANGELOG.md)

一套供前端开发者和 AI 编程助手共同使用的 Web 设计规范，涵盖 **9 类、80 个组件**。每个组件都附有可复用的 HTML、使用说明和状态清单。

Web design guidelines and 80 HTML components for developers and AI coding assistants, with design tokens, working examples, and an offline catalog.

[下载离线预览](https://github.com/qascw159/ai-ui-guidelines/raw/refs/heads/main/preview.html) · [下载 AI 组件包](https://github.com/qascw159/ai-ui-guidelines/raw/refs/heads/main/ui.json) · [下载完整 ZIP](https://github.com/qascw159/ai-ui-guidelines/archive/refs/heads/main.zip)

![组件目录，含分类筛选、代码入口和深浅色切换](demo/preview.png)

## 从这里开始

| 我想做什么 | 使用方式 |
| --- | --- |
| 查看组件效果 | 用浏览器打开下载的 `preview.html`，无需安装。按名称或 ID 搜索，切换主题，点击代码图标复制 HTML。 |
| 让 AI 按规范生成页面 | 让联网助手从 [llms.txt](https://raw.githubusercontent.com/qascw159/ai-ui-guidelines/main/llms.txt) 开始，或把 `ui.json` 和[任务提示词](#交给-ai-使用)一起交给助手。 |
| 让 AI 快速查找组件 | 先检索[组件清单](components/registry.json)。清单按展示顺序列出元数据，不含 Base64 图片。确定 ID 后再取对应的 HTML。 |
| 在项目中复用组件 | [通过 npm 从 GitHub 安装](#通过-npm-安装)，或[直接引入源文件](#直接引入源文件)。 |
| 新增或修改组件 | 阅读[贡献指南](CONTRIBUTING.md)，编辑源文件后[重新构建并验证](#维护与验证)。 |

安装后，在 Node.js 中读取 `require("ai-ui-guidelines/components/registry.json").components` 即可获得有序清单。需要完整组件时，用 `require("ai-ui-guidelines").getComponent("web-table")` 按 ID 获取。

本库主要参考 [Apple 人机界面指南](https://developer.apple.com/design/human-interface-guidelines/)，独立实现适合浏览器的交互。官网页面突出产品和文章，工作区把操作放在数据旁。系统字体、间距、颜色和圆角由 [CSS 设计变量](styles/tokens.css) 统一管理。[视觉规范](DESIGN.md) 说明布局、文字、图表和可访问性要求，并记录 Material 3、Ant Design、Semi Design、ECharts、TradingView Lightweight Charts 等[参考资料的使用范围](DESIGN.md#官方资料与采用范围)。

## 组件目录

| 分类 | 数量 | 示例 |
| --- | ---: | --- |
| [桌面 Web](#桌面-web) | 14 | 产品首屏、专题导读、项目工作区、数据表格、命令面板 |
| 基础 | 6 | 按钮、状态标签、头像组、分段控制器 |
| 表单 | 12 | 开关、输入框、滑块、步进器、日期选择、星级评分 |
| 排版 | 6 | 文字层级、数字排版、文章摘要、文本省略、代码块 |
| 图表 | 18 | 环形图、柱状图、进度环、条形图、热力图、面积图及 [12 个科研绘图示例](#科研绘图) |
| 金融 | 6 | K 线图、持仓明细、盘口深度、资产余额 |
| 布局 | 6 | 瀑布流、动态列表、快捷网格、分组设置、轮播 |
| 导航 | 6 | 标签栏、面包屑、分页、导航栏、步骤条 |
| 反馈 | 6 | 提示信息、失败重试、骨架屏、对话框 |

完整清单见 [ui.json](ui.json)。金融示例均使用模拟数据。试试拖动 K 线图查看开盘价、最高价、最低价和收盘价，或点击持仓表头改变排序。

### 桌面 Web

打开本地 `preview.html#web`，按场景筛选。地址栏会保留当前分组，方便直接收藏。

| 分组地址 | 组件与操作 |
| --- | --- |
| `#web/showcase` | 在产品首屏查看技术规格，或从专题导读打开短文。 |
| `#web/workspace` | 在工作区搜索项目，用方向键调整邮件分栏，在看板中移动任务。 |
| `#web/data` | 按状态筛选数据表格，用文件树浏览目录，从穿梭框选择字段。 |
| `#web/forms` | 试用拖放上传、侧边抽屉、可搜索多选框、日期区间、命令面板和操作菜单。上传示例只显示本地文件名和大小。 |

官网示例参考 [Apple 中国 Mac 页面](https://www.apple.com.cn/mac/) 的产品层级和 [Google Design](https://design.google/) 的图文编排。产品与文章均为虚构。两张演示图已内嵌到 `preview.html` 和 `ui.json`。从 `index.html` 复制这两个示例时，请一并复制对应的 `demo/*.webp` 或换成自己的图片。

![产品首屏与规格入口](demo/web.png)

![项目工作区与可调邮件分栏](demo/workspace.png)

### 科研绘图

打开本地 `index.html#research` 或 `preview.html#research`。每个示例都提供模拟数据表和独立 SVG 下载。使用自己的数据时，请核对单位、样本量、缺失值和统计定义。

![科研绘图、数据表和 SVG 导出入口](demo/research.png)

| 要解决的问题 | 适用图形 |
| --- | --- |
| 比较各组数值、总量或构成 | 分组柱状图、堆叠柱状图、百分比堆叠柱状图 |
| 展示重复测量结果 | 误差棒柱状图展示原始值与均值 ± 1 个样本标准差。区间折线图展示均值和最小值至最大值的范围。示例中每组或每个时间点均有 5 次观测。 |
| 观察变化过程 | 单系列折线图、多系列折线图、阶梯折线图 |
| 比较整体中的份额 | 饼图、双饼图 |
| 探索变量关系或单变量分布 | 散点图、直方图 |

按[科研绘图规范](DESIGN.md#科研绘图)选好图形后，向 AI 提供原始观测数据、单位、分组和比较目的。例如可以直接使用这段提示词。

```text
使用 ui.json 中的 error-bar 展示我提供的分组观测值，保留原始点和数据表。
逐组计算均值与样本标准差，标明各组实际 n 和单位，并导出独立 SVG。
缺失值不补零，样本不足时说明无法计算。没有原始数据时请先向我索取。
```

## 交给 AI 使用

下载一个文件即可获得同一版本的规范、组件、设计变量、CSS 和交互脚本。

```sh
curl -fL https://raw.githubusercontent.com/qascw159/ai-ui-guidelines/main/ui.json -o ui.json
```

`ui.json` 的 `guidelines` 包含 [AGENTS.md](AGENTS.md) 与 [DESIGN.md](DESIGN.md)。接入现有项目时，请合并适用的规则，保留项目原有约定。将下面提示词的第一行换成自己的需求。

```text
请实现一个让用户查看持仓、按涨跌幅排序并查看分时价格的页面。
读取 ui.json 和随附的规范，保留现有框架与接口。
从 components 中按 usage 选择组件，沿用 html 的结构、类名和标签关联。
按顺序引入 styles 中的 tokens.css 和 components.css，参考 javascript 绑定交互。
按 states 补齐适用的状态。金融数据注明时间、币种和比较基准，示例标为模拟数据。
在 360、768、1440 px 下检查两种主题、键盘操作与长文本。
交付时列出复用的组件 ID、偏离规范的原因和实际验证结果。
```

为减少上下文用量，先按 `id`、`group` 和 `usage` 筛选，再提取所需的 `html`。例如下面的脚本只打印持仓明细。渲染时仍需配套样式和交互代码。

```python
import json
from pathlib import Path

kit = json.loads(Path("ui.json").read_text(encoding="utf-8"))
positions = next(item for item in kit["components"] if item["id"] == "positions")
print(positions["html"])
```

## 通过 npm 安装

使用 npm 直接从 GitHub 安装 `ai-ui-guidelines`。以下命令安装主分支当前版本，若需可重复构建，可将 `main` 换成完整提交 SHA。

```sh
npm install https://codeload.github.com/qascw159/ai-ui-guidelines/tar.gz/main --ignore-scripts
```

Node.js 入口无需 DOM，可供生成工具、服务端与构建脚本使用。包内附带 [TypeScript 类型声明](index.d.ts)。

```js
import { getComponent, components, tokens, styles } from "ai-ui-guidelines";

console.log(components.map(({ id, name, group }) => [id, name, group]));
console.log(getComponent("web-table")?.html);
console.log(tokens.light["--ui-primary"], styles["tokens.css"]);
```

未知 ID 返回 `undefined`。CommonJS 可用 `const { getComponent } = require("ai-ui-guidelines")`。完整规范位于 `ai-ui-guidelines/ui.json`，本地预览位于 `node_modules/ai-ui-guidelines/preview.html`。

若客户端构建工具支持导入 CSS，按下列顺序引入样式。演示脚本只需在浏览器中、组件挂载后执行一次。

```js
import "ai-ui-guidelines/styles/tokens.css";
import "ai-ui-guidelines/styles/components.css";

// 在示例节点挂载后执行
await import("ai-ui-guidelines/styles/behaviors.js");
```

## 直接引入源文件

解压 ZIP 后，打开 [index.html](index.html) 查看示例。将 `styles/` 复制到项目中，把组件 HTML 放入正文，并在文档头部引入同一版本的资源。

```html
<link rel="stylesheet" href="styles/tokens.css">
<link rel="stylesheet" href="styles/components.css">
<script defer src="styles/behaviors.js"></script>
```

- 在根元素设置 `data-theme="light"` 或 `data-theme="dark"`。修改品牌色后，请在两种主题下检查文字和背景的对比度。
- 默认 `data-market="cn"` 为红涨绿跌，`data-market="global"` 为绿涨红跌。用正负号或文字同时标明涨跌方向。
- 在 React、Vue 等动态渲染项目中，保留语义结构和 CSS 类名，将交互移植到框架事件中，避免重复绑定。上线前用实际业务接口替换演示逻辑。

## 维护与验证

按改动范围选择源文件。

| 源文件 | 负责内容 |
| --- | --- |
| [components/registry.json](components/registry.json) | `components` 数组决定展示顺序。维护 `id`、`name`、`label`、`category`、`usage`、`states`。Web 组件还需指定 `group`。按需设置 `wide`、`research`。 |
| `components/<目录>/<id>.html` | 每个组件一个纯 HTML 片段，例如 [components/web/web-table.html](components/web/web-table.html)。 |
| [demo/index.template.html](demo/index.template.html) | 预览目录的页面外壳，包含导航、筛选区和组件展示区。 |
| [styles/](styles/) | 设计变量、组件样式和示例交互。 |

修改源文件或规范文档后，在仓库根目录重新构建并运行无需浏览器的检查。`index.html`、`ui.json` 和 `preview.html` 均由构建生成，请勿手动编辑。

```sh
npm run build
npm run check
```

只需构建时可直接运行 `python3 scripts/build.py`。使用 `python3 scripts/build.py --check` 检查产物同步情况，使用 `python3 tests/contrast.py` 验证颜色对比度。

建议在 Python 虚拟环境中安装测试依赖。完整测试包括上述检查和 Chromium 交互测试。

```sh
python3 -m pip install -r tests/requirements.txt
python3 -m playwright install chromium
npm test
```

单独运行浏览器测试可用 `python3 tests/catalog.py`。提交前对照[验收清单](DESIGN.md#验收清单)核查业务状态、阅读顺序与键盘操作。扩展流程见[贡献指南](CONTRIBUTING.md)，版本变动见[更新记录](CHANGELOG.md)。
