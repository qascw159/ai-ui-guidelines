const { english, text: t, en, prepareSample, changeLanguage } = window.catalogLocale;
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
    usage += t(" 图片数据已折叠，复制时会包含完整图片。", " Image data is collapsed here. Copying includes the full image.");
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
    if (dialog.open) $("#source-dialog [role=status]").textContent = t("已复制", "Copied");
    else notify(t("已复制到剪贴板", "Copied to clipboard"));
  } catch {
    showCode(t("请手动复制", "Copy manually"), text);
    const range = document.createRange();
    range.selectNodeContents($("#source-dialog code"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $("#source-dialog [role=status]").textContent = t("请使用系统复制功能", "Use your device’s copy command");
  }
}
$("#copy-source").onclick = () => copy(sourceText);
$("#install").onclick = () => copy($("#install-command").textContent);
$("#prompt").onclick = () => copy($("#prompt-text").textContent.trim());

const registry = JSON.parse($("#registry").textContent);
const metadata = new Map(registry.components.map(entry => [entry.id, entry]));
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
const webGroups = new Map([["#web", "全部"], ...Object.entries(registry.webGroups)]);
const search = $("#search");
let currentCategory = "全部";
let currentGroup = "全部";

const headings = [];
for (const article of articles) {
  const info = metadata.get(article.dataset.id);
  const source = prepareSample(article.querySelector(".sample"), info.category);
  const heading = document.createElement("h2");
  const name = document.createTextNode("");
  const label = document.createElement("small");
  label.textContent = info.label;
  const button = document.createElement("button");
  button.className = "icon-btn source";
  button.type = "button";
  button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#code"/></svg>';
  if (article.hasAttribute("data-web")) button.append(document.createElement("span"));
  button.onclick = () => {
    const details = english() ? en.metadata[info.id] : info;
    showCode(name.data + " · " + info.id, source(),
      details.usage + t("  状态 · ", "  States · ") + details.states.join(" / "));
  };
  headings.push(() => {
    name.data = t(info.name, info.label);
    label.hidden = english();
    button.setAttribute("aria-label", t("查看" + info.name + "代码", "View code for " + info.label));
    button.title = t("查看代码", "View code");
    const caption = button.querySelector("span");
    if (caption) caption.textContent = button.title;
  });
  article.dataset.category = info.category;
  if (info.group) article.dataset.group = info.group;
  article.dataset.search = [info.name, info.label, info.id, info.category, en.shell[info.category],
    info.group, en.shell[info.group], article.hasAttribute("data-research") ? "科研绘图 Research" : ""].join(" ").toLowerCase();
  heading.append(name, label, button);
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
  $("#count").textContent = t(count + " 个组件", count + (count === 1 ? " component" : " components"));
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
  button.onclick = () => selectWebGroup(hash);
  $("#web-filters").append(button);
}
for (const category of ["全部", ...Object.keys(registry.categories)]) {
  const icon = icons[category] || icons["全部"];
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.category = category;
  button.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true">' + icon + '</svg>';
  button.append(document.createTextNode(""));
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
  renderMarket();
};

function renderMarket() {
  $("#market-colors").textContent = t(root.dataset.market === "global" ? "涨跌配色 · 绿涨红跌 ⇄" : "涨跌配色 · 红涨绿跌 ⇄");
}

const groups = {
  "颜色": ["bg", "surface", "text", "muted", "border", "control-border", "primary", "on-primary", "tint", "danger", "on-danger", "danger-bg", "success", "success-bg", "fill", "red", "green", "blue", "purple", "orange", "teal"],
  "字号": ["text-sm", "text-base", "text-lg", "text-xl"],
  "间距": Array.from({ length: 8 }, (_, i) => "space-" + (i + 1)),
  "圆角": ["radius-sm", "radius-md", "radius-lg"]
};
$("#platform").onchange = event => {
  document.querySelectorAll("[data-adapter]").forEach((note, index) => {
    note.hidden = index !== event.target.selectedIndex;
  });
};

function renderTokens() {
  const styles = getComputedStyle(root);
  const values = $("#values");
  values.replaceChildren();
  for (const [group, names] of Object.entries(groups)) {
    const title = document.createElement("h3");
    title.textContent = t(group);
    const list = document.createElement("div");
    list.className = "list";
    for (const name of names) {
      const token = "--ui-" + name;
      const value = styles.getPropertyValue(token).trim();
      const item = document.createElement("button");
      item.className = "token";
      item.title = t("复制", "Copy") + " var(" + token + ")";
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
  renderTheme();
  renderTokens();
};
function renderTheme() {
  const dark = root.dataset.theme === "dark";
  theme.title = t(dark ? "切换到浅色主题" : "切换到深色主题");
  theme.setAttribute("aria-label", theme.title);
  theme.querySelector("use").setAttribute("href", dark ? "#sun" : "#moon");
}

function renderPageTitle() {
  const view = root.dataset.view;
  const titles = {
    research: t("科研绘图", "Research charts"), web: t("Web 组件", "Web components"),
    library: t("组件库"), variables: t("前端设计规范", "Frontend design guidelines"), rules: t("AI 接入")
  };
  $("h1").textContent = titles[view];
  $("#components").setAttribute("aria-label", titles[view]);
  document.title = titles[view] + " · AI UI Guidelines";
  search.placeholder = t(view === "research" ? "搜索图表" : "搜索组件");
  search.setAttribute("aria-label", search.placeholder);
}

const language = $("#language");
function renderLanguage() {
  language.lang = t("en", "zh-CN");
  language.setAttribute("aria-label", t("Switch to English", "切换到中文"));
  language.firstElementChild.textContent = t("English", "中文");
  language.lastElementChild.textContent = t("EN", "中文");
  for (const render of headings) render();
  for (const button of $("#web-filters").children) button.textContent = t(button.dataset.group);
  for (const button of $("#filters").children) button.lastChild.data = t(button.dataset.category);
  renderTheme();
  renderMarket();
  renderTokens();
}
language.onclick = () => {
  changeLanguage(t("en", "zh-CN"));
  $("#toast").textContent = "";
  renderLanguage();
  renderPageTitle();
  filter();
};

function navigate() {
  const panels = new Map([["#library", "components"], ["#variables", "tokens"], ["#rules", "guide"]]);
  if (location.hash === "#top" && root.dataset.view) { window.scrollTo(0,0); return; }
  const hash = webGroups.has(location.hash) ? "#web" : location.hash;
  const section = ["#web", "#research"].includes(hash);
  const route = section || panels.has(hash) ? hash : "#library";
  root.dataset.view = route.slice(1);
  $("#filters").hidden = section;
  $("#web-filters").hidden = route !== "#web";
  $(".search").hidden = !section && route !== "#library";
  search.value = "";
  currentCategory = "全部";
  currentGroup = webGroups.get(location.hash) || "全部";
  filter();
  renderPageTitle();
  window.scrollTo(0,0);
  for (const link of document.querySelectorAll(".masthead nav a")) {
    if (link.hash === route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  for (const [key, id] of panels) document.getElementById(id).hidden = (section ? "#library" : route) !== key;
}
$("footer a").onclick = event => {event.preventDefault(); window.scrollTo(0,0); $(".brand").focus();};
window.addEventListener("hashchange", navigate);
renderLanguage();
navigate();
