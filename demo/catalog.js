const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const dialog = $("#source-dialog");
const articles = [...document.querySelectorAll(".grid > article[data-id]")];
let timer;

function notify(message) {
  clearTimeout(timer);
  $("#toast").textContent = message;
  timer = setTimeout(() => { $("#toast").textContent = ""; }, 2400);
}

function showCode(title, text, usage = "") {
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
$("#copy-source").onclick = () => copy($("#source-dialog code").textContent);
$("#install").onclick = () => copy($("#install-command").textContent);
$("#prompt").onclick = () => copy($("#prompt-text").textContent.trim());

const labels = { type: "Typography", market: "Market", segment: "Segmented Control", bars: "Bar Chart", allocation: "Donut Chart", numeric: "Numbers", code: "Code Block", rank: "Bar Ranking", trend: "Area Chart", modal: "Dialog", sheet: "Action Sheet", heatmap: "Heatmap", candlestick: "Candlestick", avatars: "Avatar Group" };
const categories = ["全部", "Web", "基础", "表单", "排版", "图表", "金融", "布局", "导航", "反馈"];
const search = $("#search");
let currentCategory = "全部";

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
  article.dataset.search = [info.name, info.category, info.id, article.hasAttribute("data-research") ? "科研绘图" : "", label.textContent].join(" ").toLowerCase();
  heading.append(label, button);
  article.prepend(heading);
}

function filter() {
  const query = search.value.toLowerCase().replace(/\s/g, "");
  for (const article of articles) {
    const match = (currentCategory === "全部" || currentCategory === article.dataset.category)
      && (location.hash !== "#research" || article.hasAttribute("data-research"))
      && (location.hash !== "#web" || article.dataset.category === "Web");
    article.hidden = !(match && article.dataset.search.replace(/\s/g, "").includes(query));
  }
  const count = articles.filter(article => !article.hidden).length;
  $("#count").textContent = count + " 个组件";
  $("#empty").hidden = count > 0;
  $("#market-colors").hidden = !articles.some(a => !a.hidden && a.dataset.category === "金融");
  for (const item of $("#filters").children) {
    item.setAttribute("aria-pressed", String(item.dataset.category === currentCategory));
  }
}
for (const category of categories) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.category = category;
  button.textContent = category;
  button.onclick = () => { currentCategory = category; filter(); };
  $("#filters").append(button);
}
search.oninput = filter;
$("#empty button").onclick = () => {
  currentCategory = "全部";
  search.value = "";
  filter();
  search.focus();
};
$("#market-colors").onclick = () => {
  const global = root.dataset.market !== "global";
  root.dataset.market = global ? "global" : "cn";
  $("#market-colors").textContent = "涨跌配色 · " + (global ? "绿涨红跌" : "红涨绿跌") + " ⇄";
};
filter();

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
  const section = ["#web", "#research"].includes(location.hash);
  const route = section || panels.has(location.hash) ? location.hash : "#library";
  root.dataset.view = route.slice(1);
  $("#filters").hidden = section;
  search.value = "";
  currentCategory = "全部";
  filter();
  const titles = {
    "#research": ["科研绘图", "12 种统计图表，可查看原始数据并下载矢量图。"],
    "#web": ["桌面 Web 组件", "体验工作区、数据表格与键盘操作。"],
    "#library": ["界面组件库", "以 Apple 设计原则为基础，提供 " + articles.length + " 个可复用组件。"],
    "#variables": ["设计规范", "统一配色、文字层级、间距和交互反馈。"],
    "#rules": ["AI 接入", "把视觉规范、组件代码和验收要求交给 AI。"]
  };
  [$("h1").textContent, $("#intro").textContent] = titles[route];
  document.title = titles[route][0] + " · AI UI Guidelines";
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
