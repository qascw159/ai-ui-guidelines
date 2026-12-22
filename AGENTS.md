# AI 前端设计与实现指南

适用于使用本规范创建或修改前端界面的任务。保留用户指定的品牌、技术栈、路由、数据接口和业务行为。未指定的视觉细节按本库实现。

## 从任务到界面

先识别目标平台。浏览器和 WebView 可以复用 HTML、CSS 和 JavaScript。原生客户端、小程序、Flutter 与 React Native 使用平台控件。先读 [跨平台适配](DESIGN.md#跨平台适配)、[组件清单](components/registry.json) 和 [设计变量](tokens.json)，按相同的语义、状态与交互结果适配。已有项目沿用现有技术栈。仅收到 `ui.json` 时，使用其中的 `guidelines`、`components` 和 `tokens`。

1. 确定使用者、核心任务、主操作和可能失败的环节。选取 [DESIGN.md](DESIGN.md) 中最接近的页面模板，先排好窄屏阅读顺序。
   - 桌面浏览器先看 [Web 规范](DESIGN.md#桌面-web)，按 `group` 区分场景。官网首屏选 `web-product`，专题导读选 `web-editorial`，处理任务选 `web-workspace`、表格或分栏。目录导航与示例外框只用于预览。
   - 先确定首屏最重要的内容，给它留出完整空间。用短标题、真实图文、对齐和间距建立层次。去掉无业务依据的数字卡、重复的口号、装饰性渐变横幅和多层圆角外框。工作区将筛选与操作放在对应数据旁。
   - 科研图按 [绘图规范](DESIGN.md#科研绘图) 选择图形，从原始数据计算图形与明细，复核尺度、样本量、分母、缺失值和不确定性含义。
2. 读取 [ui.json](ui.json) 的 `components`。按 `usage` 选组件，记录 `id`，检查 `states`，Web 以 `html` 为起点，其他平台将其作为信息层级和交互参考。不要凭印象重画，也不要混用其他组件库的默认皮肤。先用 JSON 解析器按 ID 提取需要的字段。两个官网示例含内嵌图片，分析代码时省略 Base64 内容，输出页面时保留完整资源或替换为项目图片。
3. 在 Web 中依次加载 [tokens.css](styles/tokens.css) 和 [components.css](styles/components.css)。交互示例在 DOM 就绪后加载 [behaviors.js](styles/behaviors.js)，或移植到框架事件中。单文件接入可直接从清单的 `styles` 和 `javascript` 字段取出同版源代码，任选一种方式。主题设在根元素上。以 CSS 决定具体样式值，使用 `--ui-*` 变量编写页面布局，保留组件的 `.ui-*` 类和语义结构。
4. 替换示例数据并绑定真实业务事件。Web 重复渲染时生成唯一的 DOM ID，同步更新标签、说明和控件之间的引用。检查示例依赖的图标、资源路径和脚本。演示逻辑与实际提交分开。
   - 图表同步更新数值、单位、时间区间和文字摘要。演示数据标明「模拟数据」。
   - 金融界面按 [文字、图表与金融数据](DESIGN.md#文字图表与金融数据) 处理精度、比较基准与涨跌色。使用等宽数字，保留正负号和币种。
5. 在目标平台实测，对照 [index.html](index.html) 同主题、同状态下的组件，检查尺寸、排版、配色、键盘行为和状态反馈。执行 [验收清单](DESIGN.md#验收清单)。

需要的组件未收录时，先组合现有组件。仍有缺口时，复用现有变量定义局部样式，在交付说明中列明新增部分。

维护组件库时，先读 [贡献指南](CONTRIBUTING.md)。使用 [轻量清单](components/registry.json) 登记元数据，编辑 `components/<目录>/<id>.html` 片段。预览外壳在 `demo/index.template.html`。在 `locales/en/` 同步英文文案，检查两种语言下的交互和排版。更新样式、行为与文档后，运行 `npm run build` 生成 `index.html`、`tokens.json`、`ui.json`、`preview.html` 和 `preview.en.html`，用 `npm run check` 检查同步、清单、颜色和打包结果，用 `npm test` 完成交互测试。

## 交付说明

简列目标平台、控件映射、页面使用的组件 ID、例外及原因、实际验证的视口和主题、通过与未通过的行为。说明未验证项。若工具无法渲染页面，区分静态检查与实测结果。
