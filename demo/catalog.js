const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const dialog = $("dialog");
const articles = [...document.querySelectorAll("article")];
let timer;

function notify(message) {
  clearTimeout(timer);
  $("#toast").textContent = message;
  timer = setTimeout(() => { $("#toast").textContent = ""; }, 2400);
}

function showCode(title, text) {
  $("#dialog-title").textContent = title;
  $("dialog code").textContent = text;
  $("dialog [role=status]").textContent = "";
  if (!dialog.open) dialog.showModal();
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    if (dialog.open) $("dialog [role=status]").textContent = "已复制";
    else notify("已复制到剪贴板");
  } catch {
    showCode("请手动复制", text);
    const range = document.createRange();
    range.selectNodeContents($("dialog code"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $("dialog [role=status]").textContent = "请使用系统复制功能";
  }
}
$("#copy-source").onclick = () => copy($("dialog code").textContent);
$("#prompt").onclick = () => copy($("#prompt-text").textContent.trim());

for (const article of articles) {
  const heading = article.querySelector("h3");
  const title = heading.textContent.trim();
  const html = article.querySelector(".sample").innerHTML.trim().replace(/^ {12}/gm, "");
  const button = document.createElement("button");
  button.className = "source";
  button.type = "button";
  button.setAttribute("aria-label", "查看" + title + "代码");
  button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#code"/></svg>代码';
  button.onclick = () => showCode(title + " · HTML", html);
  heading.append(button);
  article.dataset.search = (title + " " + html).toLowerCase();
}
$("#buttons").onclick = event => {
  if (event.target.matches("button")) notify("示例操作 · " + event.target.textContent);
};
const email = $("#email");
const hint = $("#email-note");
const initialHint = hint.textContent;
function checkEmail() {
  const invalid = email.validity.typeMismatch;
  email.setAttribute("aria-invalid", String(invalid));
  hint.className = invalid ? "ui-error" : "ui-hint";
  hint.textContent = invalid ? "邮箱格式有误，请输入完整地址。" : email.value ? "邮箱格式正确。" : initialHint;
}
email.onblur = checkEmail;
email.oninput = () => {
  if (email.getAttribute("aria-invalid") === "true") checkEmail();
  else hint.textContent = initialHint;
};

const search = $("[type=search]");
search.oninput = () => {
  const query = search.value.trim().toLowerCase();
  for (const article of articles) article.hidden = !article.dataset.search.includes(query);
  $("#empty").hidden = articles.some(article => !article.hidden);
};
$("#empty button").onclick = () => {
  search.value = "";
  search.oninput();
  search.focus();
};

const groups = {
  "颜色": ["bg", "surface", "text", "muted", "border", "control-border", "primary", "on-primary", "tint", "danger", "on-danger", "danger-bg", "success", "success-bg"],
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
  const route = panels.has(location.hash) ? location.hash : "#library";
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  for (const [key, id] of panels) document.getElementById(id).hidden = route !== key;
}
window.addEventListener("hashchange", navigate);
renderTokens();
navigate();
