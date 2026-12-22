// The catalog owns translations. Standalone components only need the page's lang attribute.
window.catalogLocale = (() => {
  const en = JSON.parse(document.getElementById("english").textContent);
  const english = () => document.documentElement.lang === "en";
  const text = (zh, translation = en.shell[zh]) => english() ? translation ?? zh : zh;
  const domain = category => category === "Web" ? "web" :
    ["图表", "金融"].includes(category) ? "charts" : "common";
  const attributeNames = [
    "alt", "title", "aria-label", "aria-roledescription", "placeholder", "value",
    "data-series", "data-state", "data-count-label", "data-summary", "data-total", "data-kind", "data-money"
  ];

  function translate(value, dictionary, name) {
    if (name === "data-series") {
      // Only translate string values. Leave series IDs, keys and numeric observations intact.
      const series = JSON.parse(value, (key, item) =>
        typeof item === "string" ? dictionary.get(item) ?? item : item);
      return JSON.stringify(series);
    }
    const key = value.trim();
    return dictionary.has(key) ? value.replace(key, () => dictionary.get(key)) : value;
  }

  const dictionaries = {};
  for (const scope of ["shell", "common", "web", "charts"]) {
    const pairs = Object.entries(en[scope]);
    dictionaries[scope] = { en: new Map(pairs), zh: new Map(pairs.map(([zh, us]) => [us.trim(), zh])) };
  }

  // Bind only authored text and attributes, never form values, uploaded names or user edits.
  // Weak keys let reset examples and removed rows be collected.
  const bindings = new WeakMap();
  function walk(root, visit) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return ["SCRIPT", "STYLE", "NOSCRIPT"].includes(node.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    for (let node = root; node; node = walker.nextNode()) visit(node);
  }

  function bind(root, scope, sourceEnglish = false) {
    const dictionary = dictionaries[scope][sourceEnglish ? "zh" : "en"];
    walk(root, node => {
      if (bindings.has(node)) return;
      const add = (value, name) => {
        const other = translate(value, dictionary, name);
        if (other === value) return;
        if (!bindings.has(node)) bindings.set(node, []);
        bindings.get(node).push({ name, zh: sourceEnglish ? other : value, en: sourceEnglish ? value : other });
      };
      if (node.nodeType === Node.TEXT_NODE) add(node.data);
      else if (node.hasAttributes?.()) {
        for (const name of attributeNames) if (node.hasAttribute(name)) add(node.getAttribute(name), name);
      }
    });
  }

  function apply(root, useEnglish) {
    walk(root, node => {
      for (const {name, zh, en} of bindings.get(node) || []) {
        const current = name ? node.getAttribute(name) : node.data;
        if (current !== (useEnglish ? zh : en)) continue;
        const value = useEnglish ? en : zh;
        if (name) node.setAttribute(name, value);
        else node.data = value;
      }
    });
  }

  // Capture both pristine snippets before behavior scripts attach dynamic content.
  function prepareSample(sample, category) {
    const zh = sample.innerHTML.trim();
    bind(sample, domain(category));
    apply(sample, true);
    const translated = sample.innerHTML.trim();
    if (!english()) apply(sample, false);
    return () => text(zh, translated);
  }

  function localize(element, scope = "web") {
    // A reset may clone a row captured in either language.
    bind(element, scope, !/[\u4e00-\u9fff]/.test(element.textContent));
    apply(element, english());
  }

  function changeLanguage(lang) {
    document.documentElement.lang = lang;
    apply(document.body, english());
    if (["http:", "https:"].includes(location.protocol)) {
      const url = new URL(location.href);
      url.searchParams.set("lang", lang);
      history.replaceState(history.state, "", url);
    }
    document.dispatchEvent(new Event("ui:language"));
  }

  const requested = new URLSearchParams(location.search).get("lang");
  if (["en", "zh-CN"].includes(requested)) document.documentElement.lang = requested;
  for (const section of document.querySelectorAll(".masthead, .intro, .catalog-bar, #empty, #tokens, #guide, footer, #source-dialog")) {
    bind(section, "shell");
    if (english()) apply(section, true);
  }
  return { english, text, en, prepareSample, localize, changeLanguage };
})();
