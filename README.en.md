# AI UI Guidelines

[简体中文](README.md) · **English**　|　[Contributing](CONTRIBUTING.md#english) · [Changelog](CHANGELOG.md)

Web design guidelines and **80 HTML components in 9 categories** for developers and AI coding assistants. Each example includes reusable markup, usage notes, and a list of UI states.

The catalog, component copy, and design guidelines are in Chinese. Use component IDs such as `web-table` and `error-bar` to find examples in any language.

[Download the offline catalog](https://github.com/qascw159/ai-ui-guidelines/raw/refs/heads/main/preview.html) · [Download the AI bundle](https://github.com/qascw159/ai-ui-guidelines/raw/refs/heads/main/ui.json) · [Download the full ZIP](https://github.com/qascw159/ai-ui-guidelines/archive/refs/heads/main.zip)

![Component catalog with category filters, source code buttons, and a theme switcher](demo/preview.png)

## Start here

| Goal | First step |
| --- | --- |
| Explore the components | Open the downloaded `preview.html` in a browser. Search by name or ID, switch themes, and use the code icon to copy HTML. No installation required. |
| Generate a page with an AI assistant | Start with [llms.txt](https://raw.githubusercontent.com/qascw159/ai-ui-guidelines/main/llms.txt) if the assistant has web access, or provide `ui.json` alongside a [task prompt](#use-with-an-ai-assistant). |
| Find components with an AI assistant | Search the [component registry](components/registry.json) first. It lists metadata in display order and omits Base64 images. Fetch the HTML once you know the component ID. |
| Add a component to a project | [Install from GitHub with npm](#install-with-npm) or [use the source files directly](#use-the-source-files-directly). |
| Add or change a component | Read the [contributing guide](CONTRIBUTING.md#english), edit the sources, then [build and test](#build-and-test). |

After installation, use `require("ai-ui-guidelines/components/registry.json").components` in Node.js to read the ordered array. To retrieve a complete component by ID, use `require("ai-ui-guidelines").getComponent("web-table")`.

This independent web implementation draws primarily on the [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/). Product and editorial layouts give the subject room, while workspaces keep actions close to the data they affect. [CSS design tokens](styles/tokens.css) define the system font stack, spacing, colors, and corner radii. The [design guide](DESIGN.md) covers layout, typography, charts, and accessibility, and explains [where Material 3, Ant Design, Semi Design, ECharts, and TradingView Lightweight Charts informed the examples](DESIGN.md#官方资料与采用范围).

## Component catalog

| Category | Count | Examples |
| --- | ---: | --- |
| [Desktop web](#desktop-web) | 14 | Product hero, editorial feature, workspace, data table, command palette |
| Essentials | 6 | Buttons, badges, avatar groups, segmented controls |
| Forms | 12 | Switches, text fields, sliders, steppers, date pickers, star ratings |
| Typography | 6 | Type hierarchy, numeric text, article summaries, truncation, code blocks |
| Charts | 18 | Donut, column, progress ring, bar, heatmap, area, and [12 scientific figures](#scientific-figures) |
| Finance | 6 | Candlesticks, holdings, order book depth, account balance |
| Layout | 6 | Masonry, activity feeds, shortcut grids, grouped settings, carousels |
| Navigation | 6 | Tab bars, breadcrumbs, pagination, navigation bars, step indicators |
| Feedback | 6 | Notices, retry actions, loading skeletons, dialogs |

See [ui.json](ui.json) for the complete inventory. Financial examples use simulated data. Drag across the candlestick chart to inspect open, high, low, and close prices, or click a column heading in the holdings table to sort it.

### Desktop web

Open `preview.html#web` locally to filter by task. Bookmark a group to return to it directly.

| URL fragment | What to try |
| --- | --- |
| `#web/showcase` | Open the product specifications or read the featured story. |
| `#web/workspace` | Search projects, resize the inbox with the arrow keys, or move tasks across a kanban board. |
| `#web/data` | Filter the table by status, browse a file tree, or move fields between two lists. |
| `#web/forms` | Try drag-and-drop file selection, a drawer, a searchable multi-select, a date range, a command palette, and an action menu. The upload demo displays file names and sizes locally. |

The showcase draws on the product hierarchy of [Apple’s Mac page](https://www.apple.com.cn/mac/) and the editorial layouts of [Google Design](https://design.google/). The product and story are fictional. Both generated images are embedded in `preview.html` and `ui.json`. When copying either example from `index.html`, include the corresponding `demo/*.webp` asset or substitute your own image.

![Product hero with a button to view specifications](demo/web.png)

![Project workspace and resizable inbox](demo/workspace.png)

### Scientific figures

Open `index.html#research` or `preview.html#research` locally. Each example includes a table of simulated data and a standalone SVG download. Check units, sample sizes, missing values, and statistical definitions when working with your own data.

![Scientific figures with data tables and SVG export controls](demo/research.png)

| Question | Suggested figures |
| --- | --- |
| How do values, totals, or proportions compare across groups? | Grouped, stacked, or 100% stacked bars |
| How much do repeated measurements vary? | The error bar example shows individual values and the mean ± one sample standard deviation. The range band shows the mean and the minimum to maximum range. Each example uses five observations per group or time point. |
| How does a value change over time? | Single series, multiple series, or step lines |
| What share does each part represent? | Single or paired pie charts |
| How are two variables related, or how is one variable distributed? | Scatter plot or histogram |

Choose an ID from the [scientific plotting guide](DESIGN.md#科研绘图). Give the assistant the observations, units, grouping, and purpose of the comparison. Here is a sample prompt.

```text
Use error-bar from ui.json for the grouped observations I provide. Include the individual points and a data table.
Calculate each group's mean and sample standard deviation. Label the actual n and units for each group. Export a standalone SVG.
Keep missing values distinct from zero. Flag groups with too few observations to compute the statistic.
If I haven't provided raw observations, ask for them first.
```

## Use with an AI assistant

One file contains the guidelines, components, design tokens, CSS, and interaction scripts for the same version.

```sh
curl -fL https://raw.githubusercontent.com/qascw159/ai-ui-guidelines/main/ui.json -o ui.json
```

The `guidelines` field in `ui.json` includes [AGENTS.md](AGENTS.md) and [DESIGN.md](DESIGN.md). Merge the relevant guidance into an existing project while preserving its conventions. Replace the first line of this prompt with your own task.

```text
Build a holdings page where users can sort by percentage change and inspect intraday prices.
Read ui.json and its guidelines. Keep the existing framework and APIs.
Select components by usage. Preserve their HTML structure, class names, and accessible label associations.
Load tokens.css before components.css from styles. Adapt the event handlers from javascript.
Implement applicable states. Show the time, currency, and comparison baseline. Label simulated data.
Check light and dark themes, keyboard navigation, and long text at 360, 768, and 1440 px.
Report the component IDs used, any deviations and their reasons, and the checks you ran.
```

To keep the assistant's context small, filter by `id`, `group`, or `usage` before extracting `html`. This example prints only the holdings table. The rendered component also needs the corresponding styles and event handlers.

```python
import json
from pathlib import Path

kit = json.loads(Path("ui.json").read_text(encoding="utf-8"))
positions = next(item for item in kit["components"] if item["id"] == "positions")
print(positions["html"])
```

## Install with npm

Install `ai-ui-guidelines` directly from GitHub. The command below installs the current version of the main branch. For a reproducible build, replace `main` with a full commit SHA.

```sh
npm install https://codeload.github.com/qascw159/ai-ui-guidelines/tar.gz/main --ignore-scripts
```

The Node.js entry point works without a DOM, so you can use it in generators, servers, and build scripts. The package includes [TypeScript declarations](index.d.ts).

```js
import { getComponent, components, tokens, styles } from "ai-ui-guidelines";

console.log(components.map(({ id, name, group }) => [id, name, group]));
console.log(getComponent("web-table")?.html);
console.log(tokens.light["--ui-primary"], styles["tokens.css"]);
```

Unknown IDs return `undefined`. For CommonJS, use `const { getComponent } = require("ai-ui-guidelines")`. The full bundle is available at `ai-ui-guidelines/ui.json`. Open `node_modules/ai-ui-guidelines/preview.html` for the offline catalog.

If your client build tool supports CSS imports, load the styles in this order. Run the demo script once in the browser after the example elements are mounted.

```js
import "ai-ui-guidelines/styles/tokens.css";
import "ai-ui-guidelines/styles/components.css";

// Run after mounting the example elements
await import("ai-ui-guidelines/styles/behaviors.js");
```

## Use the source files directly

Extract the ZIP and open [index.html](index.html) to explore the examples. Copy `styles/` into your project, insert the component markup in the document body, and load these files from the same revision in the document head.

```html
<link rel="stylesheet" href="styles/tokens.css">
<link rel="stylesheet" href="styles/components.css">
<script defer src="styles/behaviors.js"></script>
```

- Set `data-theme="light"` or `data-theme="dark"` on the root element. Check text contrast in both themes after changing brand colors.
- The default `data-market="cn"` uses red for gains and green for losses. Set `data-market="global"` to reverse the colors. Keep signs or text labels to convey direction.
- In React, Vue, or other dynamically rendered applications, preserve the HTML semantics and CSS classes. Port interactions to framework events and avoid binding handlers twice. Connect your own APIs before shipping.

## Build and test

Choose the source file that matches your change.

| Source | What to edit |
| --- | --- |
| [components/registry.json](components/registry.json) | The `components` array sets display order. Maintain `id`, `name`, `label`, `category`, `usage`, and `states`. Web components also require a `group`. Set `wide` and `research` as needed. |
| `components/<directory>/<id>.html` | One plain HTML fragment per component, such as [components/web/web-table.html](components/web/web-table.html). |
| [demo/index.template.html](demo/index.template.html) | The catalog shell, including navigation, filters, and the component display area. |
| [styles/](styles/) | Design tokens, component styles, and demo interactions. |

After changing the sources or design guidelines, run the build and browser-free checks from the repository root. The build generates `index.html`, `ui.json`, and `preview.html`. Do not edit these files by hand.

```sh
npm run build
npm run check
```

To build with Python alone, run `python3 scripts/build.py`. Check for stale generated files with `python3 scripts/build.py --check` and test color contrast with `python3 tests/contrast.py`.

For the full suite, install the test dependencies in a Python virtual environment. The suite includes the checks above and Chromium interaction tests.

```sh
python3 -m pip install -r tests/requirements.txt
python3 -m playwright install chromium
npm test
```

Run `python3 tests/catalog.py` for browser tests alone. Before submitting changes, follow the [acceptance checklist](DESIGN.md#验收清单) to verify UI states, reading order, and keyboard operation. See the [contributing guide](CONTRIBUTING.md#english) for extension steps and the [changelog](CHANGELOG.md) for release notes.
