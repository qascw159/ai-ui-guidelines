const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const dialog = $("#source-dialog");
const articles = [...document.querySelectorAll(".grid > article[data-id]")];
let timer, sourceText;

function notify(message) {
  clearTimeout(timer);
  $("#toast").textContent = message;
  timer = setTimeout(() => { $("#toast").textContent = ""; }, 2400);
}

function showCode(title, text, usage = "") {
  sourceText = text;
  // 内嵌图片只在阅读视图折叠，复制与手动复制均得到完整片段。
  if (usage && text.includes('src="data:image/')) {
    text = text.replace(/(src="data:image\/[^;]+;base64,)[^"]+/g, "$1…");
    usage += " 图片数据已折叠，复制时会包含完整图片。";
  }
  $("#usage").textContent = usage;
  $("#usage").hidden = !usage;
  $("#dependencies").hidden = !usage;
  $("#dialog-title").textContent = title;
  $("#source-dialog code").textContent = text;
  $("#source-dialog [role=status]").textContent = "";
  if (!dialog.open) dialog.showModal();
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    if (dialog.open) $("#source-dialog [role=status]").textContent = "已复制";
    else notify("已复制到剪贴板");
  } catch {
    showCode("请手动复制", text);
    const range = document.createRange();
    range.selectNodeContents($("#source-dialog code"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $("#source-dialog [role=status]").textContent = "请使用系统复制功能";
  }
}
$("#copy-source").onclick = () => copy(sourceText);
$("#install").onclick = () => copy($("#install-command").textContent);
$("#prompt").onclick = () => copy($("#prompt-text").textContent.trim());

const labels = { type: "Typography", market: "Market", segment: "Segmented Control", bars: "Bar Chart", allocation: "Donut Chart", numeric: "Numbers", code: "Code Block", rank: "Bar Ranking", trend: "Area Chart", modal: "Dialog", sheet: "Action Sheet", heatmap: "Heatmap", candlestick: "Candlestick", avatars: "Avatar Group" };
// Small illustrations for the library index, drawn on a shared 36px grid.
const icons = {
  "全部": '<rect x="4" y="4" width="11" height="11" rx="3"/><rect x="21" y="4" width="11" height="11" rx="3"/><rect x="4" y="21" width="11" height="11" rx="3"/><rect x="21" y="21" width="11" height="11" rx="3"/>',
  "Web": '<rect x="2" y="5" width="32" height="26" rx="4"/><path d="M2 13h32M8 9h.1m4 0h.1M13 13v18"/>',
  "基础": '<rect x="3" y="3" width="19" height="19" rx="5"/><circle cx="23" cy="23" r="10" fill="var(--ui-surface)"/>',
  "表单": '<rect x="5" y="3" width="26" height="30" rx="4"/><path d="m10 12 2 2 4-5m4 3h6M10 20h16M10 26h10"/>',
  "排版": '<path d="M2 30 11 6l9 24M5 22h12M33 30v-9a5 5 0 0 0-9-3m9 4h-5a4 4 0 1 0 0 8q3 0 5-3"/>',
  "图表": '<path d="M16 4a14 14 0 1 0 16 16H16ZM21 2v13h13A15 15 0 0 0 21 2Z"/>',
  "金融": '<path d="M6 7v6m0 12v5M18 2v4m0 11v8M30 10v8m0 10v5"/><rect x="3" y="13" width="6" height="12" rx="1"/><rect x="15" y="6" width="6" height="11" rx="1"/><rect x="27" y="18" width="6" height="10" rx="1"/>',
  "布局": '<rect x="3" y="4" width="30" height="28" rx="4"/><path d="M17 4v28M3 22h14m0-9h16"/>',
  "导航": '<circle cx="18" cy="18" r="15"/><path d="m26 10-5 11-11 5 5-11Z"/>',
  "反馈": '<path d="M3 9a5 5 0 0 1 5-5h20a5 5 0 0 1 5 5v13a5 5 0 0 1-5 5H17l-8 6v-6H8a5 5 0 0 1-5-5Z"/><path d="M10 16h.5m7 0h.5m7 0h.5" stroke-width="3"/>'
};
const webGroups = new Map([
  ["#web", "全部"], ["#web/showcase", "官网展示"], ["#web/workspace", "工作区"],
  ["#web/data", "数据管理"], ["#web/forms", "表单与操作"]
]);
const search = $("#search");
let currentCategory = "全部";
let currentGroup = "全部";

for (const article of articles) {
  const sample = article.querySelector(".sample");
  const metadata = [...sample.childNodes].find(node => node.nodeType === Node.COMMENT_NODE);
  const info = JSON.parse(metadata.data.trim().slice("component".length));
  const html = sample.innerHTML.replace(/<!--[\s\S]*?-->/g, "").trim();
  const heading = document.createElement("h2");
  heading.textContent = info.name;
  const label = document.createElement("small");
  label.textContent = info.label || labels[info.id] || info.id[0].toUpperCase() + info.id.slice(1);
  const button = document.createElement("button");
  button.className = "icon-btn source";
  button.type = "button";
  button.setAttribute("aria-label", "查看" + info.name + "代码");
  button.title = "查看代码";
  button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#code"/></svg>';
  button.onclick = () => showCode(info.name + " · " + info.id, html, info.usage + "  状态 · " + info.states.join(" / "));
  article.dataset.category = info.category;
  if (info.group) article.dataset.group = info.group;
  article.dataset.search = [info.name, info.category, info.group, info.id, article.hasAttribute("data-research") ? "科研绘图" : "", label.textContent].join(" ").toLowerCase();
  if (article.hasAttribute("data-web")) {
    const caption = document.createElement("span");
    caption.textContent = "查看代码";
    button.append(caption);
  }
  heading.append(label, button);
  article.prepend(heading);
}

function filter() {
  const query = search.value.toLowerCase().replace(/\s/g, "");
  for (const article of articles) {
    const match = (currentCategory === "全部" || currentCategory === article.dataset.category)
      && (root.dataset.view !== "research" || article.hasAttribute("data-research"))
      && (root.dataset.view !== "web" || article.dataset.category === "Web")
      && (currentGroup === "全部" || currentGroup === article.dataset.group);
    article.hidden = !(match && article.dataset.search.replace(/\s/g, "").includes(query));
  }
  const count = articles.filter(article => !article.hidden).length;
  $("#count").textContent = count + " 个组件";
  $("#empty").hidden = count > 0;
  $("#market-colors").hidden = !articles.some(a => !a.hidden && a.dataset.category === "金融");
  for (const item of $("#web-filters").children) {
    item.setAttribute("aria-pressed", String(item.dataset.group === currentGroup));
  }
  for (const item of $("#filters").children) {
    item.setAttribute("aria-pressed", String(item.dataset.category === currentCategory));
  }
}
function selectWebGroup(hash) {
  currentGroup = webGroups.get(hash);
  // Bookmark the selection without making every filter change a back-button stop.
  history.replaceState(null, "", hash);
  filter();
}
for (const [hash, group] of webGroups) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.group = group;
  button.textContent = group;
  button.onclick = () => selectWebGroup(hash);
  $("#web-filters").append(button);
}
for (const [category, icon] of Object.entries(icons)) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.category = category;
  button.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true">' + icon + '</svg>';
  button.append(category);
  button.onclick = () => { currentCategory = category; filter(); };
  $("#filters").append(button);
}
search.oninput = filter;
$("#empty button").onclick = () => {
  currentCategory = "全部";
  search.value = "";
  if (root.dataset.view === "web") selectWebGroup("#web");
  else filter();
  search.focus();
};
$("#market-colors").onclick = () => {
  const global = root.dataset.market !== "global";
  root.dataset.market = global ? "global" : "cn";
  $("#market-colors").textContent = "涨跌配色 · " + (global ? "绿涨红跌" : "红涨绿跌") + " ⇄";
};

const groups = {
  "颜色": ["bg", "surface", "text", "muted", "border", "control-border", "primary", "on-primary", "tint", "danger", "on-danger", "danger-bg", "success", "success-bg", "fill", "red", "green", "blue", "purple", "orange", "teal"],
  "字号": ["text-sm", "text-base", "text-lg", "text-xl"],
  "间距": Array.from({ length: 8 }, (_, i) => "space-" + (i + 1)),
  "圆角": ["radius-sm", "radius-md", "radius-lg"]
};
function renderTokens() {
  const styles = getComputedStyle(root);
  const values = $("#values");
  values.replaceChildren();
  for (const [group, names] of Object.entries(groups)) {
    const title = document.createElement("h3");
    title.textContent = group;
    const list = document.createElement("div");
    list.className = "list";
    for (const name of names) {
      const token = "--ui-" + name;
      const value = styles.getPropertyValue(token).trim();
      const item = document.createElement("button");
      item.className = "token";
      item.title = "复制 var(" + token + ")";
      item.onclick = () => copy("var(" + token + ")");
      const icon = document.createElement("i");
      if (group === "颜色") icon.style.background = value;
      else if (group === "字号") {
        icon.style.cssText = "text-align:center;line-height:38px;font-style:normal;font-size:var(" + token + ")";
        icon.textContent = "Aa";
      } else {
        icon.style.background = "var(--ui-primary)";
        if (group === "间距") icon.style.width = value;
        else icon.style.borderRadius = value;
      }
      const label = document.createElement("span");
      const detail = document.createElement("small");
      detail.textContent = value;
      label.append(token, detail);
      item.append(icon, label);
      list.append(item);
    }
    values.append(title, list);
  }
}

const theme = $("#theme");
theme.onclick = () => {
  const dark = root.dataset.theme !== "dark";
  root.dataset.theme = dark ? "dark" : "light";
  theme.title = dark ? "切换到浅色主题" : "切换到深色主题";
  theme.setAttribute("aria-label", theme.title);
  theme.querySelector("use").setAttribute("href", dark ? "#sun" : "#moon");
  renderTokens();
};

function navigate() {
  const panels = new Map([["#library", "components"], ["#variables", "tokens"], ["#rules", "guide"]]);
  if (location.hash === "#top") { window.scrollTo(0,0); return; }
  const hash = webGroups.has(location.hash) ? "#web" : location.hash;
  const section = ["#web", "#research"].includes(hash);
  const route = section || panels.has(hash) ? hash : "#library";
  root.dataset.view = route.slice(1);
  $("#filters").hidden = section;
  $("#web-filters").hidden = route !== "#web";
  $(".search").hidden = !section && route !== "#library";
  search.placeholder = route === "#research" ? "搜索图表" : "搜索组件";
  search.value = "";
  currentCategory = "全部";
  currentGroup = webGroups.get(location.hash) || "全部";
  filter();
  const titles = {
    "#research": "科研绘图", "#web": "Web 组件", "#library": "组件库",
    "#variables": "设计规范", "#rules": "AI 接入"
  };
  $("h1").textContent = titles[route];
  document.title = titles[route] + " · AI UI Guidelines";
  window.scrollTo(0,0);
  for (const link of document.querySelectorAll(".masthead nav a")) {
    if (link.hash === route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  for (const [key, id] of panels) document.getElementById(id).hidden = (section ? "#library" : route) !== key;
}
$("footer a").onclick = event => {event.preventDefault(); window.scrollTo(0,0); $(".brand").focus();};
window.addEventListener("hashchange", navigate);
renderTokens();
navigate();
