# AI UI Guidelines

一套面向 AI 编程助手和前端开发者的中文 Web 视觉规范。**8 类、54 个组件**，包含可复制的 HTML、深浅主题、交互示例和机器可读的设计变量。以 [Apple 人机界面指南](https://developer.apple.com/design/human-interface-guidelines/) 为主要参考，针对网页独立实现。

[下载离线预览](https://github.com/qascw159/ai-ui-guidelines/raw/refs/heads/main/preview.html) · [下载 AI 组件包](https://github.com/qascw159/ai-ui-guidelines/raw/refs/heads/main/ui.json) · [下载完整 ZIP](https://github.com/qascw159/ai-ui-guidelines/archive/refs/heads/main.zip)

用浏览器打开下载的 `preview.html` 即可离线体验组件，无需安装依赖。试试切换主题、拖动 K 线查看开高低收，或点击持仓表头改变排序。金融示例均为模拟数据。

![AI UI Guidelines 组件预览](demo/preview.png)

## 组件目录

| 分类 | 数量 | 示例 |
| --- | ---: | --- |
| 基础 | 6 | 按钮、状态标签、头像组、分段控制器 |
| 表单 | 12 | 开关、输入框、滑块、步进器、日期选择、星级评分 |
| 排版 | 6 | 文字层级、数字排版、文章摘要、文本省略、代码块 |
| 图表 | 6 | 趋势、分类对比、占比和进度展示 |
| 金融 | 6 | K 线图、持仓明细、盘口深度 |
| 布局 | 6 | 瀑布流、动态列表、快捷网格、分组设置、轮播 |
| 导航 | 6 | 标签栏、面包屑、分页、导航栏、步骤条 |
| 反馈 | 6 | 提示信息、失败重试、骨架屏、对话框 |

完整清单见 [ui.json](ui.json)。[DESIGN.md](DESIGN.md) 解释如何组合页面、组织文字和图表、处理行情涨跌色及验证可访问性。文中也列出了 Material 3、Ant Design、Semi Design、ECharts 和 TradingView Lightweight Charts 的参考范围。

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

修改 `index.html` 的组件片段、元数据或配套样式和脚本后，重新生成 `ui.json` 和 `preview.html`。以下命令在仓库根目录执行，仅需 Python 3 标准库。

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
