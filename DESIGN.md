# 页面视觉规范

先让用户看清当前任务、判断状态，再找到下一步。以下规则适用于原生 HTML，也可以把同样的标签结构和类名移入框架组件。

## 视觉层级

| 用途 | CSS 变量 | 使用建议 |
| --- | --- | --- |
| 页面与内容区 | `--ui-bg`、`--ui-surface`、`--ui-border` | 用留白划分段落。独立内容区才使用卡片或边框，避免卡片逐层嵌套。 |
| 正文与说明 | `--ui-text`、`--ui-muted` | 标题、数据用正文色，次要说明用弱化色。 |
| 主要操作 | `--ui-primary`、`--ui-on-primary` | 蓝色用于主操作和交互提示。实心主按钮使用配套前景色。 |
| 操作结果 | `--ui-success`、`--ui-danger` | 配合「已完成」「保存失败」等文字。 |
| 字体与字号 | `--ui-font`、`--ui-text-sm`、`--ui-text-base`、`--ui-text-lg`、`--ui-text-xl` | 说明 14、正文 16、分区标题 20、页面标题 28 px。 |
| 间距 | `--ui-space-1` 至 `--ui-space-8` | 每档 4 px。标签与控件用 4–8 px，同组元素用 12–16 px，分区用 24–32 px。 |
| 圆角 | `--ui-radius-sm`、`--ui-radius-md`、`--ui-radius-lg` | 分别为 6、10、16 px。复用组件自带的圆角。 |

在根元素上设置 `data-theme="dark"` 可切换到深色主题。新增配色时，在相同背景上同时检查文字、图标、边框和焦点环。

## 组合规则

| 场景 | 组合方式 |
| --- | --- |
| 页面布局 | 用 `.ui-stack` 纵向排列标题、正文和操作区。用 `.ui-row` 横排相关操作，窄屏允许换行。 |
| 表单 | `.ui-field` 包含 `label`、`.ui-input` 和可选的 `.ui-hint`。用 `for` 和 `id` 关联标签与输入框。 |
| 操作区 | `.ui-button` 是主按钮。取消等次要动作叠加 `.ui-button--secondary`，删除等高风险动作叠加 `.ui-button--danger` 并写明对象。 |
| 状态与反馈 | 条目状态用 `.ui-badge`，需要时叠加 `.ui-badge--success` 或 `.ui-badge--danger`。整组内容的提示用 `.ui-notice`。 |
| 列表 | 标题与新增操作放在顶部，筛选紧随其后。无结果时提供清除筛选的入口。只有确实需要对齐列数据时才使用表格。 |

## 个人资料设置示例

下面的表单使用原生校验。接入时将提交路径替换为实际接口，并按项目要求处理身份校验。

```html
<link rel="stylesheet" href="styles/tokens.css">
<link rel="stylesheet" href="styles/components.css">

<main class="profile ui-stack">
  <h1>个人资料</h1>
  <form class="ui-card ui-stack" method="post" action="/settings/profile">
    <div class="ui-field">
      <label for="display-name">显示名称（必填）</label>
      <input class="ui-input" id="display-name" name="displayName"
             autocomplete="nickname" required maxlength="24"
             aria-describedby="name-hint">
      <p class="ui-hint" id="name-hint">最多 24 个字符，将显示在评论旁。</p>
    </div>
    <div class="ui-row">
      <button class="ui-button" type="submit">保存更改</button>
      <button class="ui-button ui-button--secondary" type="reset">恢复原值</button>
    </div>
  </form>
</main>
```

```css
.profile {
  max-inline-size: 36rem;
  margin-inline: auto;
  padding: var(--ui-space-6) var(--ui-space-4);
  font-family: var(--ui-font);
  color: var(--ui-text);
}

.profile h1 {
  margin: 0;
  font-size: var(--ui-text-xl);
}
```

如果接口返回名称已占用，在输入框下方插入 `<p class="ui-error" id="name-error">该名称已被使用，请换一个名称。</p>`，给输入框设置 `aria-invalid="true"` 和 `aria-describedby="name-hint name-error"`。修正后清除错误并恢复原关联。提交期间防止重复请求，失败时保留输入。异步保存成功后通过 `role="status"` 告知结果。

## 验收清单

- [ ] 在 360、768、1440 px 视口检查长标题、长字段和操作区，页面无意外横向滚动，关键内容无遮挡。
- [ ] 检查浅色与深色主题。普通文字对比度至少 4.5∶1，大字与必要的控件标识至少 3∶1。状态可通过文字辨认。
- [ ] 仅用键盘即可完成主要任务，焦点始终可见，顺序与阅读顺序一致。放大至 200% 后仍能操作。
- [ ] 逐一触发适用的加载、空数据、成功和失败状态。验证禁用、重试和错误修正行为，避免重复提交。
- [ ] 若使用动画，遵守 `prefers-reduced-motion: reduce`，减少动效时仍能辨认状态变化。
