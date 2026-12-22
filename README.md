# AI UI Guidelines

一套面向 AI 编程助手和前端开发者的中文 Web 视觉规范。**9 类、80 个组件**，包含可复制的 HTML、深浅主题、交互示例和机器可读的设计变量。以 [Apple 人机界面指南](https://developer.apple.com/design/human-interface-guidelines/) 为主要参考，针对网页独立实现。

[下载离线预览](https://github.com/qascw159/ai-ui-guidelines/raw/refs/heads/main/preview.html) · [下载 AI 组件包](https://github.com/qascw159/ai-ui-guidelines/raw/refs/heads/main/ui.json) · [下载完整 ZIP](https://github.com/qascw159/ai-ui-guidelines/archive/refs/heads/main.zip)

用浏览器打开下载的 `preview.html` 即可离线体验组件，无需安装依赖。试试切换主题、拖动 K 线查看开高低收，或点击持仓表头改变排序。金融示例均为模拟数据。

![AI UI Guidelines 组件预览](demo/preview.png)

## 组件目录

| 分类 | 数量 | 示例 |
| --- | ---: | --- |
| 桌面 Web | 14 | 产品首屏、专题导读、工作区、数据表格、可调分栏、看板、文件树、穿梭框、上传、抽屉、多选、日期区间、命令面板、操作菜单 |
| 基础 | 6 | 按钮、状态标签、头像组、分段控制器 |
| 表单 | 12 | 开关、输入框、滑块、步进器、日期选择、星级评分 |
| 排版 | 6 | 文字层级、数字排版、文章摘要、文本省略、代码块 |
| 图表 | 18 | 环形图、柱状图、进度环、条形图、热力图、面积图及 [12 个科研绘图示例](#科研绘图) |
| 金融 | 6 | K 线图、持仓明细、盘口深度 |
| 布局 | 6 | 瀑布流、动态列表、快捷网格、分组设置、轮播 |
| 导航 | 6 | 标签栏、面包屑、分页、导航栏、步骤条 |
| 反馈 | 6 | 提示信息、失败重试、骨架屏、对话框 |

完整清单见 [ui.json](ui.json)。[DESIGN.md](DESIGN.md) 解释如何组合页面、组织文字和图表、处理行情涨跌色及验证可访问性。文中也列出了 Material 3、Ant Design、Semi Design、ECharts 和 TradingView Lightweight Charts 的参考范围。

## 桌面 Web

打开 `preview.html#web`，按场景筛选 14 个组件。切换场景后可直接收藏当前地址，例如 `#web/showcase`、`#web/workspace`、`#web/data` 和 `#web/forms`。

官网展示参考 [Apple 中国 Mac 页面](https://www.apple.com.cn/mac/) 的产品层级和 [Google Design](https://design.google/) 的图文编排。试试打开耳机技术规格、阅读海岸专题，或在「工作区」里搜索编辑项目、用方向键调整邮件分栏。

产品图与海岸图是为示例生成的素材，产品和文章均为虚构。图片已内嵌到 `preview.html` 和 `ui.json`，复制 `index.html` 源码片段时请同时复制对应的 `demo/*.webp` 或换成自己的图片。上传只显示本地文件名与大小，不会发往服务器。设计取舍与来源见 [桌面 Web](DESIGN.md#桌面-web) 和 [官方资料](DESIGN.md#官方资料与采用范围)。

![官网产品展示](demo/web.png)

![工作区与邮件分栏](demo/workspace.png)

## 科研绘图

![科研绘图](demo/research.png)

在浏览器中打开本地 `index.html#research` 或 `preview.html#research`，可直达图表分类下的 12 个科研示例。每张图都使用模拟数据，提供数据表和独立 SVG 下载。导出前请核对单位、样本量与统计定义。

| 要解决的问题 | 适用图形 |
| --- | --- |
| 比较各组数值、总量或构成 | 分组柱状图、堆叠柱状图、百分比堆叠柱状图 |
| 展示重复测量的结果 | 误差棒柱状图展示原始值与均值 ± 1 个样本标准差。区间折线图展示均值及最小值到最大值的范围。两例均为每组或每个时间点 5 次观测。 |
| 观察变化过程 | 单系列折线图、多系列折线图、阶梯折线图 |
| 比较整体中的份额 | 饼图、双饼图 |
| 探索变量关系或单变量分布 | 散点图、直方图 |

让 AI 绘图时，给出原始数据、观测单位、分组和比较目的。下面的提示词使用 [科研绘图规范](DESIGN.md#科研绘图) 中的组件 ID。

```text
使用 ui.json 中的 error-bar 展示我提供的分组观测值，保留原始点和数据表。
逐组计算均值与样本标准差，标明各组实际 n 和单位，并导出独立 SVG。
缺失值不补零，样本不足时说明无法计算。没有原始数据时请先向我索取。
```

## 通过 npm 安装

直接从 GitHub 安装，包名为 `ai-ui-guidelines`。下方命令获取当前主分支，可将 `main` 换成你要固定的提交 SHA。无需运行安装脚本。

```sh
npm install https://codeload.github.com/qascw159/ai-ui-guidelines/tar.gz/main --ignore-scripts
```

在 Node.js 中按 ID 读取示例。包入口无需 DOM，可同时供生成工具、服务端与构建脚本使用。

```js
import { getComponent, components, tokens, styles } from "ai-ui-guidelines";

console.log(components.map(({ id, name, group }) => [id, name, group]));
console.log(getComponent("button")?.html);
console.log(tokens.light["--ui-primary"], styles["tokens.css"]);
```

未知 ID 返回 `undefined`。CommonJS 同样支持 `const { getComponent } = require("ai-ui-guidelines")`。完整规范在 `ai-ui-guidelines/ui.json`，离线示例在 `node_modules/ai-ui-guidelines/preview.html`。

客户端项目可由支持 CSS 导入的构建工具按顺序加载样式。需要演示交互时，在组件已经挂载到 DOM 后执行最后一行且只执行一次。动态渲染的项目可以直接移植对应的事件处理逻辑。

```js
import "ai-ui-guidelines/styles/tokens.css";
import "ai-ui-guidelines/styles/components.css";

// 只在浏览器中、示例节点就绪后运行
await import("ai-ui-guidelines/styles/behaviors.js");
```

## 交给 AI 使用

联网助手从 [llms.txt](https://raw.githubusercontent.com/qascw159/ai-ui-guidelines/main/llms.txt) 开始。离线助手只需读取 `ui.json`，其中的 `guidelines` 已包含 [AGENTS.md](AGENTS.md) 和 [DESIGN.md](DESIGN.md)。接入已有项目时，先合并同名指令文件中的相关规则，保留原有项目约定。

**复制下面的提示词，将第一行换成你的需求。**

```text
请实现一个让用户查看持仓、按涨跌幅排序并查看分时价格的页面。
读取 ui.json 和随附的规范，保留现有框架与接口。
从 components 中按 usage 选择组件，沿用 html 的结构、类名和标签关联。
按顺序引入 styles 中的 tokens.css 和 components.css，参考 javascript 绑定交互。
按 states 补齐适用的状态。金融数据注明时间、币种和比较基准，示例标为模拟数据。
在 360、768、1440 px 下检查两种主题、键盘操作与长文本。
交付时列出复用的组件 ID、偏离规范的原因和实际验证结果。
```

### 只下载一个文件

```sh
curl -fL https://raw.githubusercontent.com/qascw159/ai-ui-guidelines/main/ui.json -o ui.json
```

`ui.json` 包含版本号、`guidelines`、`tokens`、`components`、`styles` 和 `javascript`。下面的示例只提取持仓明细的 HTML，便于将单个片段交给 AI。渲染时仍需配套样式和交互代码。

```python
import json
from pathlib import Path

kit = json.loads(Path("ui.json").read_text(encoding="utf-8"))
positions = next(item for item in kit["components"] if item["id"] == "positions")
print(positions["html"])
```

## 在项目中使用

完整 ZIP 解压后，可直接打开 [index.html](index.html)。将 `styles/` 复制到项目中，在页面引入下列文件，并把选中的片段放入正文。需要可重复构建时，固定同一 Git 提交的文件版本。

```html
<link rel="stylesheet" href="styles/tokens.css">
<link rel="stylesheet" href="styles/components.css">
<script defer src="styles/behaviors.js"></script>
```

- 在根元素上设置 `data-theme="light"` 或 `data-theme="dark"`。自定义品牌色时，同时检查主色和前景色在两套主题下的对比度。
- 默认 `data-market="cn"` 使用红涨绿跌。设置 `data-market="global"` 可切换到绿涨红跌。涨跌方向同时保留正负号或文字。
- 接入 React、Vue 等框架时，保留 HTML 语义和 CSS 类名，把示例交互改写为框架事件。已移植事件的组件无需重复加载示例脚本。接入生产环境前，用实际业务接口替换演示逻辑。

## 维护与验证

修改 `index.html` 的组件片段、元数据、配套样式、脚本或规范文档后，重新生成 `ui.json` 和 `preview.html`。以下命令在仓库根目录执行，仅需 Python 3 标准库。

```sh
python3 scripts/build.py
python3 scripts/build.py --check
python3 tests/contrast.py
```

如需运行浏览器测试，建议先创建 Python 虚拟环境，再安装 Playwright 和 Chromium。

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/catalog.py
```

实际页面的业务状态、阅读顺序和键盘操作，请按 [验收清单](DESIGN.md#验收清单) 逐项检查。
