// 示例交互只作用于本页，不执行网络请求。
(() => {
  const t = (zh, en) => document.documentElement.lang === "en" ? en : zh;
  const onLanguage = update => document.addEventListener("ui:language", update);
  const countLabel = (n, singular, plural = singular + "s") => n + " " + (n === 1 ? singular : plural);
  // 保存每个动态文案的最后一次操作，切换语言时只更新显示，不重新触发交互。
  const messages = new Map();
  function message(node, format) {
    messages.set(node, format);
    node.textContent = format();
  }
  onLanguage(() => {
    for (const [node, format] of messages) node.textContent = format();
  });

  const setup = (selector, init) => document.querySelectorAll(selector).forEach(init);
  setup("[data-demo-action]", button => {
    button.onclick = () => {
      const status = button.closest(".ui-stack").querySelector("[data-demo-status]");
      message(status, () => t("已点击", "Clicked ") + button.textContent);
    };
  });
  setup(".ui-segment", group => {
    const choices = group.querySelectorAll("button");
    choices.forEach(choice => choice.onclick = () => {
      choices.forEach(item => item.setAttribute("aria-pressed", String(choice === item)));
      message(group.nextElementSibling, () => choice.dataset.total);
    });
  });
  setup("[data-email]", input => {
    const hint = input.nextElementSibling;
    const initial = () => t("用于接收通知", "Used for notifications");
    function check() {
      const invalid = input.validity.typeMismatch;
      input.setAttribute("aria-invalid", String(invalid));
      hint.className = invalid ? "ui-error" : "ui-hint";
      if (invalid) message(hint, () => t("邮箱格式有误，请输入完整地址。", "Enter a complete email address."));
      else message(hint, input.value ? () => t("邮箱格式正确", "Valid email address") : initial);
    }
    input.onblur = check;
    input.oninput = () => {
      if (input.getAttribute("aria-invalid") === "true") check();
      else message(hint, initial);
    };
  });
  setup(".ui-range", slider => {
    slider.oninput = () => slider.parentNode.querySelector("output").textContent = slider.value + "%";
  });
  setup("textarea[data-count]", field => {
    field.oninput = () => field.parentNode.nextElementSibling.textContent = field.value.length + " / " + field.maxLength;
  });
  setup(".ui-stepper", stepper => {
    const [minus, plus] = stepper.querySelectorAll("button");
    const count = stepper.previousElementSibling;
    function step(delta) {
      const n = Math.min(10, Math.max(1, parseInt(count.textContent, 10) + delta));
      message(count, () => t(n + " 人", countLabel(n, "person", "people")));
      minus.disabled = n === 1;
      plus.disabled = n === 10;
    }
    minus.onclick = () => step(-1);
    plus.onclick = () => step(1);
    step(0);
  });
  setup("[data-cities]", input => {
    const result = input.parentNode.nextElementSibling;
    const options = result.cloneNode(true);
    function filter() {
      const query = input.value.trim().toLowerCase();
      const cities = options.textContent.split(/、|, /);
      result.textContent = cities.filter(s => s.toLowerCase().includes(query)).join(t("、", ", ")) ||
        t("未找到城市", "No cities found");
    }
    input.oninput = filter;
    onLanguage(() => {
      window.catalogLocale?.localize(options, "common");
      filter();
    });
  });
  setup(".ui-stars", stars => {
    const items = [...stars.children];
    items.forEach((star, i) => star.onclick = () => {
      items.forEach((item,j) => {
        item.setAttribute("aria-pressed", String(j <= i));
        item.textContent = j <= i ? "★" : "☆";
      });
      message(stars.nextElementSibling, () => (i + 1) + t(" / 5 星", " / 5 stars"));
    });
  });
  setup("[data-expand]", button => {
    button.onclick = () => {
      const truncated = button.previousElementSibling.classList.toggle("ui-ellipsis");
      message(button, () => truncated ? t("展开全文", "Read more") : t("收起全文", "Show less"));
      button.setAttribute("aria-expanded", String(!truncated));
    };
  });
  setup(".ui-bars", group => {
    const bars = [...group.children];
    bars.forEach(bar => bar.onclick = bar.onfocus = () => {
      bars.forEach(item => item.setAttribute("aria-pressed", String(item === bar)));
      message(group.previousElementSibling, () => bar.dataset.countLabel);
    });
  });
  setup("[data-private]", button => {
    button.onclick = () => {
      const hide = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(hide));
      message(button, () => hide ? t("显示金额", "Show amounts") : t("隐藏金额", "Hide amounts"));
      button.closest(".ui-stack").querySelectorAll("[data-money]").forEach(node => {
        message(node, () => hide ? "••••••" : node.dataset.money);
      });
    };
  });
  setup(".ui-web-product, .ui-web-editorial", section => {
    const dialog = section.querySelector("dialog");
    const open = section.querySelector('[aria-haspopup="dialog"]');
    open.addEventListener("click", () => dialog.showModal());
    dialog.addEventListener("close", () => open.focus({ preventScroll: true }));
  });
  setup("[data-open]", button => {
    const popup = button.nextElementSibling;
    button.onclick = () => { popup.returnValue = ""; popup.showModal(); };
    popup.onclose = () => {
      const action = [...popup.querySelectorAll("button")].find(item => item.value === popup.returnValue);
      message(popup.nextElementSibling, () => t("模拟操作 · ", "Demo · ") + (action?.textContent || t("取消", "Cancel")));
    };
  });
  setup("[data-filter-reset]", button => {
    const [title,note] = button.parentNode.children;
    button.onclick = () => {
      const cleared = button.toggleAttribute("data-cleared");
      message(title, () => cleared ? t("春季产品计划", "Spring product plan") : t("没有匹配的项目", "No matching projects"));
      message(note, () => cleared ? t("找到 1 个项目", "1 project found") : t("试试移除当前筛选条件。", "Try removing your filters."));
      message(button, () => cleared ? t("恢复筛选", "Restore filters") : t("清除筛选", "Clear filters"));
    };
  });
  setup("[data-retry], [data-load]", button => {
    const retry = button.hasAttribute("data-retry");
    const display = button.previousElementSibling;
    const initial = display.cloneNode(true);
    const label = () => retry ? t("重新加载", "Reload") : t("模拟加载", "Simulate loading");
    button.onclick = () => {
      if (button.hasAttribute("data-finished")) {
        if (retry) message(display, () => t("网络连接中断，未能刷新列表。", "Connection lost. Couldn’t refresh the list."));
        else {
          messages.delete(display);
          display.replaceChildren(...initial.cloneNode(true).childNodes);
        }
        display.className = initial.className;
        button.removeAttribute("data-finished");
        message(button, label);
        return;
      }
      button.disabled = true;
      message(button, () => t("正在加载…", "Loading…"));
      display.setAttribute("aria-busy", "true");
      if (retry) message(display, () => "");
      setTimeout(() => {
        display.removeAttribute("aria-busy");
        display.className = "ui-hint";
        message(display, () => retry ? t("列表已刷新，共 3 项", "List refreshed · 3 items") :
          t("已加载 · 春季产品计划", "Loaded · Spring product plan"));
        message(button, () => t("重置示例", "Reset demo"));
        button.disabled = false;
        button.setAttribute("data-finished", "");
      }, 850);
    };
  });

  for (const plot of document.querySelectorAll('.ui-plot[data-ohlc]')) {
    const bars = JSON.parse(plot.dataset.ohlc);
    const slider = plot.querySelector('input');
    const svg = plot.querySelector('svg');
    const output = plot.parentElement.querySelector('output');
    if (!bars.length) {
      message(output, () => t('暂无数据', 'No data'));
      slider.disabled = true;
      continue;
    }
    const low = Math.min(...bars.map(row => row[2]));
    const high = Math.max(...bars.map(row => row[1]));
    const y = price => high === low ? 51 : 98 - (price - low) * 94 / (high - low);
    const step = 300 / bars.length;
    const x = i => (i + .5) * step;
    function draw(tag, attrs) {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      svg.append(node);
      return node;
    }
    svg.replaceChildren();
    draw('path', { d: 'M0 4H300M0 51H300M0 98H300', stroke: 'var(--ui-border)', 'stroke-dasharray': '3 3' });
    const marker = draw('rect', { y: 0, width: step, height: 102, rx: 4, fill: 'var(--ui-primary)', opacity: .12 });
    bars.forEach(([open, high, low, close], i) => {
      const color = open === close ? 'var(--ui-muted)' : close > open ? 'var(--ui-up)' : 'var(--ui-down)';
      draw('line', { x1: x(i), x2: x(i), y1: y(high), y2: y(low), stroke: color, 'stroke-width': 1.5 });
      draw('rect', { x: x(i) - step * .28, width: step * .56, y: Math.min(y(open), y(close)),
        height: Math.max(1.5, Math.abs(y(open) - y(close))), fill: color, rx: 1.5 });
    });
    slider.max = bars.length - 1;
    function selectBar() {
      const i = slider.valueAsNumber;
      const minutes = 570 + i;
      const time = [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, '0')).join(':');
      const [open, high, low, close] = bars[i];
      marker.setAttribute('x', i * step);
      output.textContent = time + t('　开 ', '　O ') + open + t('　高 ', '　H ') + high +
        t('　低 ', '　L ') + low + t('　收 ', '　C ') + close;
      slider.setAttribute('aria-valuetext', t(output.textContent + ' 元',
        `${time}, open ${open}, high ${high}, low ${low}, close ${close} CNY`));
    }
    slider.addEventListener('input', selectBar);
    onLanguage(selectBar);
    selectBar();
  }

  for (const table of document.querySelectorAll('.ui-positions')) {
    const header = table.querySelector('[aria-sort]');
    const button = header.querySelector('button');
    const body = table.tBodies[0];
    const change = row => Number(row.querySelector('[data-change]').dataset.change);
    button.addEventListener('click', () => {
      const ascending = header.getAttribute('aria-sort') === 'descending';
      const sorted = [...body.rows].sort((a, b) => (ascending ? 1 : -1) * (change(a) - change(b)));
      body.append(...sorted);
      header.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
      button.querySelector('span').textContent = ascending ? '↑' : '↓';
    });
  }

  document.querySelectorAll(".ui-masonry").forEach(gallery => {
    const list = gallery.querySelector("ul");
    const toggle = gallery.querySelector("button");
    const extras = list.querySelectorAll("[hidden]");
    // Grid 为每个条目寻找下一个空位；只调整行跨度，保留阅读顺序。
    if ("ResizeObserver" in window) {
      list.dataset.packed = "";
      const resize = new ResizeObserver(entries => {
        for (const entry of entries) {
          const height = entry.target.getBoundingClientRect().height;
          if (height) entry.target.style.gridRowEnd = "span " + Math.ceil(height / 2);
        }
      });
      for (const item of list.children) resize.observe(item);
    }
    if (!toggle) return;
    toggle.addEventListener("click", () => {
      const expand = toggle.getAttribute("aria-expanded") === "false";
      extras.forEach(item => { item.hidden = !expand; });
      toggle.setAttribute("aria-expanded", String(expand));
      message(toggle, () => expand ? t("收起", "Show less") : t("再看 " + extras.length + " 张", "Show " + extras.length + " more"));
    });
  });

  document.querySelectorAll(".ui-playlist").forEach(list => {
    const buttons = list.querySelectorAll("button");
    for (const button of buttons) {
      button.addEventListener("click", () => {
        buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
      });
    }
  });

  document.querySelectorAll(".ui-carousel").forEach(carousel => {
    const slides = [...carousel.querySelector("[aria-live]").children];
    let current = slides.findIndex(slide => !slide.hidden);
    carousel.querySelectorAll("button").forEach((button, i) => {
      button.addEventListener("click", () => {
        current = (current + (i ? 1 : -1) + slides.length) % slides.length;
        slides.forEach((slide, index) => { slide.hidden = index !== current; });
      });
    });
  });

  // 导航示例只切换本地视图，不修改宿主页面的地址。
  const buttons = node => [...node.querySelectorAll("button")];
  function current(items, target, type) {
    for (const item of items) {
      if (item === target) item.setAttribute("aria-current", type);
      else item.removeAttribute("aria-current");
    }
  }

  document.querySelectorAll(".ui-tabbar, .ui-steps").forEach(view => {
    const items = buttons(view);
    const steps = view.matches(".ui-steps");
    items.forEach((item, index) => item.addEventListener("click", () => {
      current(items, item, steps ? "step" : "page");
      if (steps) items.forEach((button, i) => button.toggleAttribute("data-done", i < index));
      message(view.querySelector("output"), () => item.dataset.summary);
    }));
  });

  document.querySelectorAll(".ui-breadcrumb").forEach(view => {
    const path = buttons(view.querySelector("div"));
    const child = view.querySelector(":scope > button");
    const summary = view.querySelector("output");
    let level = path.length - 1;
    function visit(index) {
      level = index;
      current(path, path[level], "location");
      path.forEach((item, i) => {
        item.hidden = i > level;
        item.disabled = i === level;
      });
      child.hidden = level === path.length - 1;
      message(child, () => child.hidden ? path[level].textContent : t("打开", "Open ") + path[level + 1].textContent);
      summary.hidden = !child.hidden;
      (child.hidden ? path[level - 1] : child).focus();
    }
    path.forEach((item, index) => item.addEventListener("click", () => visit(index)));
    child.addEventListener("click", () => visit(level + 1));
  });

  document.querySelectorAll(".ui-pagination").forEach(view => {
    const items = buttons(view);
    const previous = items.shift();
    const next = items.pop();
    const pageSize = 10;
    const total = 26;
    let page = items.findIndex(item => item.hasAttribute("aria-current"));
    function go(index) {
      if (!items[index]) return;
      page = index;
      current(items, items[page], "page");
      previous.disabled = page === 0;
      next.disabled = page === items.length - 1;
      const first = page * pageSize + 1;
      const last = Math.min((page + 1) * pageSize, total);
      message(view.querySelector("output"), () => t(`第 ${first}–${last} 张，共 ${total} 张`, `Photos ${first}–${last} of ${total}`));
      items[page].focus();
    }
    previous.addEventListener("click", () => go(page - 1));
    next.addEventListener("click", () => go(page + 1));
    items.forEach((item, index) => item.addEventListener("click", () => go(index)));
  });

  document.querySelectorAll(".ui-toolbar").forEach(view => {
    const items = buttons(view);
    items.forEach((item, index) => {
      item.addEventListener("click", () => {
        item.setAttribute("aria-pressed", String(item.getAttribute("aria-pressed") !== "true"));
      });
      item.addEventListener("focus", () => items.forEach(button => {
        button.tabIndex = button === item ? 0 : -1;
      }));
      item.addEventListener("keydown", event => {
        const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: items.length - 1 };
        if (!Object.hasOwn(targets, event.key)) return;
        event.preventDefault();
        items[(targets[event.key] + items.length) % items.length].focus();
      });
    });
  });

  document.querySelectorAll(".ui-navbar").forEach(view => {
    const [back, open] = buttons(view);
    function navigate(detail) {
      back.hidden = !detail;
      open.hidden = detail;
      view.querySelector("p").hidden = !detail;
      message(view.querySelector("strong"), () => detail ? open.textContent : back.textContent);
      (detail ? back : open).focus();
    }
    back.addEventListener("click", () => navigate(false));
    open.addEventListener("click", () => navigate(true));
  });

  // 科研图。原始数据只写在 data-series 中，图形、数值表和导出文件共享同一来源。
  const sum = values => values.reduce((a,b) => a + b, 0);
  const fmt = value => value == null ? t("缺测", "Missing") : String(Number(value.toFixed(2)));
  const ns = "http://www.w3.org/2000/svg";
  function svgElement(parent, name, attrs, text) {
    const el = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    if (text !== undefined) el.textContent = text;
    if (parent) parent.append(el);
    return el;
  }
  function htmlElement(parent, tag, text) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    parent.append(el);
    return el;
  }
  function stats(values) {
    const mean = sum(values) / values.length;
    const sd = Math.sqrt(sum(values.map(x => (x - mean) ** 2)) / (values.length - 1));
    return { mean, sd, min: Math.min(...values), max: Math.max(...values) };
  }
  function histogram({edges, samples}) {
    const bins = edges.slice(1).map(() => []);
    const width = edges[1] - edges[0];
    if (!bins.length || width <= 0 || edges.some((e,i) => Math.abs(e - edges[0] - i * width) > 1e-9)) {
      throw new Error(t("请提供等宽递增的分箱边界", "Use evenly spaced bin edges in ascending order."));
    }
    for (const x of samples) {
      if (!Number.isFinite(x) || x < edges[0] || x > edges.at(-1)) throw new Error(t("请检查分箱边界与观测值", "Check the bin edges and observations."));
      const index = edges.findIndex(edge => edge > x);
      bins[index === -1 ? bins.length - 1 : index - 1].push(x);
    }
    return bins;
  }
  function chartData(kind, data) {
    const hist = kind === "histogram";
    const bins = hist ? histogram(data) : null;
    const values = hist ? bins.map(bin => [bin.length]) : data.values;
    const labels = hist ? bins.map((_, i) => "[" + data.edges[i] + ", " + data.edges[i+1] + (i === bins.length-1 ? "]" : ")")) : data.labels;
    const repeated = ["interval-line", "error-bar"].includes(kind);
    const lines = ["multi-line","line","step-line"].includes(kind);
    const pie = ["pie", "compare-pie"].includes(kind);
    const series = data.series || [data.y];
    if (!values?.length || !values.flat().some(Number.isFinite) || (hist && !data.samples.length)) throw new Error(t("暂无观测数据", "No observations available."));
    if (labels.length !== values.length || values.some(row => (repeated ? row.length < 2 : row.length !== series.length)
        || row.some(x => !(lines && x === null) && (!Number.isFinite(x) || x < 0)))) {
      throw new Error(t("请检查数据长度与取值。本示例的纵轴适用于非负值。", "Check the data lengths and values. The y-axis in this example requires nonnegative values."));
    }
    if ((lines || kind === "interval-line") && labels.some((x,i) => !Number.isFinite(x) || (i && x <= labels[i-1]))) {
      throw new Error(t("请按横轴数值递增排列", "Sort the x-axis values in ascending order."));
    }
    const totals = series.map((_,j) => sum(values.map(row => row[j])));
    if (pie && totals.some(total => total <= 0)) throw new Error(t("暂无可用占比", "No proportions available."));
    const records = repeated ? values.map(stats) : [];
    const columns = [data.x || t("来源", "Source"), ...series];
    let rows = labels.map((label,i) => [label, ...values[i].map(fmt)]);
    if (repeated) {
      columns.splice(1,1,t("观测值", "Observations") + " (" + data.y + ")", t("均值", "Mean"),
        ...(kind === "error-bar" ? [t("样本 SD", "Sample SD")] : [t("最小", "Min"), t("最大", "Max")]));
      rows = records.map(({mean,sd,min,max},i) => [labels[i],values[i].join(t("、", ", ")),fmt(mean),
        ...(kind === "error-bar" ? [fmt(sd)] : [fmt(min),fmt(max)])]);
    } else if (hist) {
      columns.push(t("原始值", "Raw values"));
      rows.forEach((row,i) => row.push(bins[i].join(t("、", ", ")) || "—"));
    } else if (pie) {
      rows = labels.map((label,i) => [label, ...values[i].map((v,j) => v + " (" + fmt(v/totals[j]*100) + "%)")]);
    } else if (kind === "percent-bar") {
      rows = labels.map((label,i) => [label,...values[i].map(v => v + (sum(values[i]) ? " ("+fmt(100*v/sum(values[i]))+"%)" : t(" (无比例)", " (N/A)")))]);
    }
    return { ...data, kind, labels, values, series, records, totals, columns, rows, hist, pie, lines };
  }

  function render(figure, d) {
    const {title, note, kind, values, series, labels, records, totals} = d;
    const css = getComputedStyle(figure);
    const color = name => css.getPropertyValue("--ui-" + name).trim();
    const ink = color("text"), muted = color("muted"), paper = color("surface");
    const palette = ["blue","teal","orange","purple"].map(color);
    const svg = svgElement(null,"svg",{
      viewBox:"0 0 360 264", width:720, height:528, role:"img",
      "aria-label": title + t("。模拟数据。", ". Sample data. ") + note + t("。详细数据见表格。", ". See the table for details."),
      "font-family":"-apple-system, BlinkMacSystemFont, Helvetica Neue, Arial, sans-serif"
    });
    const draw = (tag, attrs, text) => svgElement(svg,tag,attrs,text);
    const text = (x,y,value,size=13,anchor="middle",fill=muted,weight=400) =>
      draw("text",{x,y,fill,"font-size":size,"text-anchor":anchor,"font-weight":weight},value);
    const rect = (x,y,width,height,fill,rx=0) => draw("rect",{x,y,width,height,fill,rx});
    const line = (x1,y1,x2,y2,stroke,width=1) => draw("line",{x1,y1,x2,y2,stroke,"stroke-width":width});
    const marker = (x,y,i,r=3.4) => {
      if (i === 1) return rect(x-r,y-r,2*r,2*r,palette[i],.7);
      if (i === 2) return draw("polygon",{points:[x,y-r-1,x-r-1,y+r,x+r+1,y+r].join(" "),fill:palette[i]});
      return draw("circle",{cx:x,cy:y,r,fill:palette[i]});
    };
    rect(0,0,360,264,paper);
    text(2,18,title,17,"start",ink,600);
    text(358,18,t("模拟数据", "Sample data"),13,"end");
    text(180,256,note,13);

    if (d.pie) {
      const paired = kind === "compare-pie";
      totals.forEach((total,j) => {
        const cx = paired ? 91+178*j : 90, cy = paired ? 105 : 130, r = paired ? 65 : 78;
        let start = -Math.PI/2;
        const at = angle => [cx+r*Math.cos(angle),cy+r*Math.sin(angle)];
        values.forEach((row,i) => {
          const fraction = row[j] / total;
          if (!fraction) return;
          const end = start + fraction * 2*Math.PI;
          if (fraction === 1) draw("circle",{cx,cy,r,fill:palette[i]});
          else draw("path",{d:["M",cx,cy,"L",...at(start),"A",r,r,0,+(fraction>.5),1,...at(end),"Z"].join(" "),
            fill:palette[i],stroke:paper,"stroke-width":2});
          start=end;
        });
        text(cx,paired?194:232,(paired ? series[j]+" · " : "")+"n = "+total,14,"middle",ink,500);
      });
      labels.forEach((label,i) => {
        const x = paired ? 5+120*i : 200;
        const y = paired ? 226 : 78+36*i;
        rect(x,y-11,12,12,palette[i],3);
        text(x+18,y,label,14,"start",ink);
        if (!paired) text(350,y,fmt(values[i][0]*100/totals[0])+"%",15,"end",ink,600);
      });
      return svg;
    }

    const left=38, right=345, top=60, base=198, span=right-left;
    const grouped = kind === "grouped-bar", percent = kind === "percent-bar";
    const stacked = percent || kind === "stacked-bar";
    const points = kind === "scatter" || d.lines || kind === "interval-line";
    const maximum = percent ? 100 : Math.max(...values.flat().filter(Number.isFinite),
      ...records.map(s => s.mean+s.sd), ...(stacked ? values.map(sum) : []));
    const step = Math.max(1, Math.ceil(maximum / 20) * 5);
    const upper = step*4;
    const y = n => base - (base-top)*n/upper;
    const first = kind === "scatter" ? 0 : labels[0];
    const last = kind === "scatter" ? Math.ceil(Math.max(...labels)/5)*5 : labels.at(-1);
    const x = value => last === first ? (left+right)/2 : left + (value-first)*span/(last-first);
    text(2,44,d.y,13,"start");
    if (series.length > 1) series.forEach((name,i) => {
      const origin = right-70*(series.length-i)+6;
      if (d.lines) marker(origin,39,i,4);
      else rect(origin-5,34,11,11,palette[i],2);
      text(origin+10,44,name,13,"start",ink);
    });
    for (let j=0;j<=4;j++) {
      const v=step*j;
      line(left,y(v),right,y(v),j ? color("border") : muted);
      text(left-7,y(v)+4,fmt(v),13,"end");
    }
    text(188,236,d.x,13);
    if (points) {
      const ticks = kind === "scatter" ? Array.from({length:6},(_,i)=>last*i/5) : labels;
      ticks.forEach(v => text(x(v),216,v));
      const coords = labels.map(x);
      if (kind === "interval-line") {
        const edge = key => records.map((s,i)=>[coords[i],y(s[key])]);
        draw("polygon",{points:[...edge("max"), ...edge("min").reverse()].flat().join(" "),fill:palette[0],opacity:.21});
      }
      series.forEach((_,j) => {
        const path = [], marks = [];
        let connected = false;
        coords.forEach((cx,i) => {
          const v = records[i] ? records[i].mean : values[i][j];
          if (v === null) { connected=false; return; }
          const cy=y(v);
          if (!connected) path.push("M",cx,cy);
          else if (kind==="step-line") path.push("H",cx,"V",cy);
          else path.push("L",cx,cy);
          connected=true;
          marks.push([cx,cy]);
        });
        if (kind !== "scatter") draw("path",{d:path.join(" "),fill:"none",stroke:palette[j],
          "stroke-width":2.5,"stroke-linejoin":"round","stroke-dasharray":["none","7 4","3 3"][j]});
        marks.forEach(([cx,cy]) => marker(cx,cy,j,kind==="scatter"?4.2:3.5));
      });
    } else {
      const slot = span/labels.length;
      if (d.hist) d.edges.forEach((v,i) => text(left+i*slot,216,v));
      values.forEach((row,i) => {
        const mid=left+(i+.5)*slot;
        if (!d.hist) text(mid,216,labels[i]);
        if (grouped) {
          const width=slot*.72/row.length;
          row.forEach((v,j)=>rect(mid-slot*.36+j*width+1,y(v),width-2,base-y(v),palette[j],2));
        } else if (stacked) {
          const divisor = percent ? sum(row)/100 : 1;
          if (!divisor) { text(mid,140,t("无比例", "N/A")); return; }
          let start=0;
          row.forEach((v,j) => {
            const end=start+v/divisor;
            rect(mid-slot*.3,y(end),slot*.6,y(start)-y(end),palette[j]);
            start=end;
          });
        } else if (kind === "error-bar") {
          const {mean,sd}=records[i];
          rect(mid-slot*.29,y(mean),slot*.58,base-y(mean),palette[0],2).setAttribute("opacity",".55");
          line(mid,y(mean+sd),mid,y(mean-sd),ink,1.6);
          for (const v of [mean+sd,mean-sd]) line(mid-8,y(v),mid+8,y(v),ink,1.6);
          row.forEach((v,j)=>draw("circle",{cx:mid+slot*.4*(j/(row.length-1)-.5),cy:y(v),r:3.2,fill:ink,stroke:paper,"stroke-width":1}));
        } else if (d.hist) {
          rect(left+i*slot,y(row[0]),slot,base-y(row[0]),palette[0]).setAttribute("stroke",paper);
        }
      });
    }
    return svg;
  }

  const figures = new Map();
  function drawFigure(figure) {
    const expanded = figure.querySelector("details")?.open;
    try {
      const d = chartData(figure.dataset.chart, JSON.parse(figure.dataset.series));
      const graphic = render(figure,d);
      figure.replaceChildren(graphic);
      figures.set(figure,d);
      const save = htmlElement(figure,"button",t("下载 SVG ↓", "Download SVG ↓"));
      save.type="button";
      save.dataset.export="";
      save.onclick = () => {
        const source = new XMLSerializer().serializeToString(figure.querySelector("svg"));
        const url = URL.createObjectURL(new Blob([source],{type:"image/svg+xml;charset=utf-8"}));
        const anchor = document.createElement("a");
        anchor.href=url;
        anchor.download=d.kind+".svg";
        anchor.click();
        setTimeout(()=>URL.revokeObjectURL(url),2000);
      };
      const details = htmlElement(figure,"details");
      if (expanded) details.open = true;
      htmlElement(details,"summary",t("查看数据", "View data"));
      const region = htmlElement(details,"div");
      region.setAttribute("role","region");
      region.setAttribute("aria-label", t(d.title + "的数据表", "Data table for " + d.title));
      region.tabIndex=0;
      const table = htmlElement(region,"table");
      htmlElement(table,"caption",d.title + t(" · 模拟数据", " · Sample data"));
      const header = table.createTHead().insertRow();
      d.columns.forEach(name=>htmlElement(header,"th",name).scope="col");
      const body = table.createTBody();
      d.rows.forEach(row=>{
        const tr = body.insertRow();
        row.forEach((v,i)=>htmlElement(tr,i===0?"th":"td",v));
      });
    } catch (error) {
      figures.delete(figure);
      figure.replaceChildren();
      htmlElement(figure,"p",error.message);
    }
  }
  const charts = document.querySelectorAll(".ui-figure[data-series]");
  if (charts.length) {
    charts.forEach(drawFigure);
    onLanguage(() => charts.forEach(drawFigure));
    new MutationObserver(() => {
      for (const [figure,d] of figures) figure.querySelector("svg").replaceWith(render(figure,d));
    }).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  }

  // 保留上一种语言的项目名称和负责人，使已输入的筛选条件在切换后仍然有效。
  const rowLabels = new WeakMap();
  function matchesQuery(row, text, query) {
    if (!rowLabels.has(row)) rowLabels.set(row, new Set());
    const labels = rowLabels.get(row);
    labels.add(text.toLowerCase());
    return [...labels].some(label => label.includes(query));
  }

  document.querySelectorAll(".ui-web-workspace").forEach(root => {
    const sidebar = root.querySelector("aside");
    const toggle = root.querySelector("[aria-expanded]");
    const scopes = root.querySelectorAll("[data-scope]");
    const title = root.querySelector(".ui-web-topline b");
    const search = root.querySelector("input");
    const metrics = root.querySelectorAll("dd");
    const rows = root.querySelectorAll("tbody tr");
    const empty = root.querySelector(".ui-web-no-match");
    function filter() {
      const selected = sidebar.querySelector("[aria-pressed=true]");
      const query = search.value.trim().toLowerCase();
      title.textContent = selected.textContent.trim();
      let total = 0, done = 0;
      for (const row of rows) {
        const match = selected.dataset.scope === "mine" ? row.hasAttribute("data-mine")
          : selected.dataset.scope === "star" ? row.querySelector("[aria-pressed=true]") : true;
        const text = [row.cells[0], row.cells[1]].map(cell => cell.textContent.trim()).join(" ");
        row.hidden = !match || !matchesQuery(row, text, query);
        if (!row.hidden) {
          total++;
          if (row.querySelector("progress").position === 1) done++;
        }
      }
      [total, total - done, done].forEach((value, i) => { metrics[i].textContent = value; });
      empty.hidden = total > 0;
    }
    function updateToggle() {
      toggle.setAttribute("aria-label", sidebar.hidden ? t("展开侧栏", "Expand sidebar") : t("收起侧栏", "Collapse sidebar"));
    }
    toggle.addEventListener("click", () => {
      sidebar.hidden = !sidebar.hidden;
      toggle.setAttribute("aria-expanded", String(!sidebar.hidden));
      updateToggle();
    });
    for (const scope of scopes) {
      scope.addEventListener("click", () => {
        scopes.forEach(item => item.setAttribute("aria-pressed", String(item === scope)));
        filter();
      });
    }
    for (const row of rows) {
      const star = row.querySelector("button");
      star.addEventListener("click", () => {
        const active = star.getAttribute("aria-pressed") === "false";
        star.setAttribute("aria-pressed", String(active));
        if (!star.querySelector("svg")) star.textContent = active ? "★" : "☆";
        filter();
        if (row.hidden) search.focus();
      });
    }
    search.addEventListener("input", filter);
    empty.querySelector("button").addEventListener("click", () => {
      search.value = "";
      scopes[0].click();
      search.focus();
    });
    onLanguage(updateToggle);
    onLanguage(filter);
    filter();
  });

  document.querySelectorAll(".ui-web-kanban").forEach(board => {
    const lanes = [...board.querySelectorAll("ul")];
    const laneName = lane => lane.previousElementSibling.firstChild.textContent.trim();
    const status = board.querySelector("output");
    function update() {
      const names = lanes.map(laneName);
      lanes.forEach((lane, index) => {
        lane.previousElementSibling.querySelector("span").textContent = lane.children.length;
        lane.setAttribute("aria-label", names[index]);
        for (const button of lane.querySelectorAll("[data-step]")) {
          const to = index + Number(button.dataset.step);
          button.disabled = !lanes[to];
          const label = button.closest("li").querySelector("b").textContent;
          button.title = names[to] ? t(`将「${label}」移至${names[to]}`, `Move “${label}” to ${names[to]}`) :
            t("已到边界", "No adjacent column");
          button.setAttribute("aria-label", button.title);
        }
      });
    }
    board.addEventListener("click", event => {
      const button = event.target.closest("[data-step]");
      if (!button || button.disabled) return;
      const card = button.closest("li");
      const to = lanes.indexOf(card.parentElement) + Number(button.dataset.step);
      lanes[to].append(card);
      update();
      message(status, () => {
        const title = card.querySelector("b").textContent;
        const lane = laneName(lanes[to]);
        return t(`「${title}」已移至「${lane}」。`, `Moved “${title}” to ${lane}.`);
      });
      (button.disabled ? card.querySelector("button:enabled") : button).focus();
    });
    onLanguage(update);
    update();
  });

  document.querySelectorAll(".ui-web-split").forEach(root => {
    const panes = root.querySelector(".ui-web-panes");
    const handle = root.querySelector("[role=separator]");
    const messages = panes.querySelectorAll("button");
    const bodies = root.querySelector("[aria-live]").children;
    messages.forEach((message, i) => {
      message.addEventListener("click", () => {
        messages.forEach((item, j) => {
          item.setAttribute("aria-pressed", String(i === j));
          bodies[j].hidden = i !== j;
        });
      });
    });
    const min = Number(handle.getAttribute("aria-valuemin"));
    const max = Number(handle.getAttribute("aria-valuemax"));
    const current = () => Number(handle.getAttribute("aria-valuenow"));
    function resize(value) {
      const width = Math.max(min, Math.min(max, Math.round(value)));
      panes.style.setProperty("--list-width", width + "%");
      handle.setAttribute("aria-valuenow", String(width));
      handle.setAttribute("aria-valuetext", width + "%");
      root.querySelector(".ui-web-resize output").textContent = width + "%";
    }
    root.querySelectorAll("[data-width]").forEach(button => {
      button.onclick = () => resize(current() + Number(button.dataset.width));
    });
    handle.addEventListener("keydown", event => {
      const keys = { ArrowLeft: current() - 2, ArrowRight: current() + 2, Home: min, End: max };
      if (!Object.hasOwn(keys, event.key)) return;
      event.preventDefault();
      resize(keys[event.key]);
    });
    let startX, startWidth;
    handle.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      startX = event.clientX;
      startWidth = current();
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener("pointermove", event => {
      if (handle.hasPointerCapture(event.pointerId)) {
        resize(startWidth + (event.clientX - startX) * 100 / panes.clientWidth);
      }
    });
  });

  // Web 数据组件。示例数据与操作均保留在当前组件中。
  document.querySelectorAll(".ui-web-table").forEach(view => {
    const body = view.querySelector("tbody");
    const rows = [...body.rows];
    const initial = rows.map(row => row.cloneNode(true));
    const search = view.querySelector("[type=search]");
    const filter = view.querySelector("select");
    const all = view.querySelector("thead input");
    const batch = view.querySelector("[data-batch]");
    const previous = view.querySelector("[data-prev]");
    const next = view.querySelector("[data-next]");
    const by = view.querySelectorAll("[data-sort]");
    const size = 5;
    let page = 1;
    let sort = "date";
    let ascending = false;
    let visible = [];
    const completed = new Set();
    let processed = 0;

    function selectPage() {
      const count = visible.filter(row => row.querySelector("input").checked).length;
      all.indeterminate = count > 0 && count < visible.length;
      all.checked = count > 0 && count === visible.length;
      all.disabled = !visible.length;
      const selected = body.querySelectorAll("input:checked").length;
      batch.disabled = !selected;
      batch.textContent = t("批量完成", "Mark complete") + (selected ? " (" + selected + ")" : "");
    }

    function render(count = 0) {
      processed = count;
      for (const state of completed) state.textContent = state.dataset.state = t("已完成", "Completed");
      const term = search.value.trim().toLowerCase();
      const matches = rows.filter(row => {
        const text = row.cells[1].textContent + " " + row.cells[2].textContent;
        return matchesQuery(row, text, term) && (!filter.value || row.cells[3].textContent === filter.value);
      });
      const pages = Math.ceil(matches.length / size);
      page = Math.min(page, Math.max(1, pages));
      const value = row => sort === "date" ? row.cells[5].textContent : row.querySelector("progress").value;
      matches.sort((a, b) => {
        const x = value(a), y = value(b);
        return (ascending ? 1 : -1) * (x === y ? 0 : x < y ? -1 : 1);
      });
      visible = matches.slice((page - 1) * size, page * size);
      rows.forEach(row => { row.hidden = !visible.includes(row); });
      body.append(...visible);
      by.forEach(button => {
        const active = sort === button.dataset.sort;
        if (active) button.parentElement.setAttribute("aria-sort", ascending ? "ascending" : "descending");
        else button.parentElement.removeAttribute("aria-sort");
        button.querySelector("span").textContent = active ? (ascending ? "↑" : "↓") : "↕";
      });
      previous.disabled = page <= 1;
      next.disabled = page >= pages;
      view.querySelector("[data-pages] span").textContent = (pages ? page : 0) + " / " + pages;
      view.querySelector("p").hidden = !!pages;
      const total = matches.length;
      const summary = t("模拟数据 · 共 " + total + " 项", "Sample data · " + countLabel(total, "item"));
      view.querySelector("output").textContent = summary +
        (count ? t(" · 已处理 " + count + " 项", " · " + countLabel(count, "item") + " updated") : "");
      selectPage();
    }

    function refilter() {
      rows.forEach(row => { row.querySelector("input").checked = false; });
      page = 1;
      render();
    }
    search.oninput = filter.onchange = refilter;
    by.forEach(button => button.onclick = () => {
      ascending = sort === button.dataset.sort ? !ascending : true;
      sort = button.dataset.sort;
      page = 1;
      render();
    });
    previous.onclick = () => { page--; render(); };
    next.onclick = () => { page++; render(); };
    body.onchange = selectPage;
    all.onchange = () => {
      visible.forEach(row => { row.querySelector("input").checked = all.checked; });
      selectPage();
    };
    batch.onclick = () => {
      const selected = body.querySelectorAll("input:checked");
      selected.forEach(box => {
        const row = box.closest("tr");
        completed.add(row.querySelector("[data-state]"));
        const progress = row.querySelector("progress");
        progress.value = 100;
        progress.nextElementSibling.textContent = "100%";
        box.checked = false;
      });
      render(selected.length);
    };
    view.querySelector("[data-clear]").onclick = () => {
      search.value = filter.value = "";
      refilter();
      search.focus();
    };
    view.querySelector("[data-reset]").onclick = () => {
      sort = "date";
      ascending = false;
      search.value = filter.value = "";
      completed.clear();
      rows.forEach((row, i) => {
        const copy = initial[i].cloneNode(true);
        window.catalogLocale?.localize(copy);
        row.replaceChildren(...copy.childNodes);
      });
      refilter();
    };
    onLanguage(() => render(processed));
    render();
  });

  document.querySelectorAll(".ui-web-tree").forEach(view => {
    const tree = view.querySelector("[role=tree]");
    const items = [...tree.querySelectorAll("[role=treeitem]")];
    const parent = item => item.parentElement.closest("[role=treeitem]");
    function select(item, focus = true) {
      if (!item) return;
      items.forEach(node => {
        node.setAttribute("aria-selected", String(node === item));
        node.tabIndex = node === item ? 0 : -1;
      });
      const path = [];
      for (let current = item; current; current = parent(current)) path.unshift(current.firstElementChild.textContent);
      const icon = item.firstElementChild.querySelector("svg");
      const preview = view.querySelector("[aria-live] svg");
      if (icon && preview) preview.replaceWith(icon.cloneNode(true));
      view.querySelector("strong").textContent = item.firstElementChild.textContent;
      view.querySelector("small").textContent = path.join(" / ");
      const group = item.querySelector(":scope > [role=group]");
      view.querySelector("p").textContent = group ?
        t("文件夹 · " + group.children.length + " 项", "Folder · " + countLabel(group.children.length, "item")) :
        item.dataset.kind + " · " + item.dataset.size;
      if (!focus) return;
      item.focus({preventScroll: true});
      item.firstElementChild.scrollIntoView({block: "nearest"});
    }
    onLanguage(() => select(tree.querySelector("[aria-selected=true]"), false));
    function toggle(item) {
      const group = item.querySelector(":scope > [role=group]");
      if (!group) return;
      group.hidden = !group.hidden;
      item.setAttribute("aria-expanded", String(!group.hidden));
    }
    tree.onclick = event => {
      const item = event.target.closest("[role=treeitem]");
      if (!item) return;
      select(item);
      toggle(item);
    };
    tree.onkeydown = event => {
      const item = event.target.closest("[role=treeitem]");
      if (!item) return;
      const shown = items.filter(node => !node.closest("[hidden]"));
      const index = shown.indexOf(item);
      const open = item.getAttribute("aria-expanded") === "true";
      switch (event.key) {
        case "ArrowDown": select(shown[index + 1]); break;
        case "ArrowUp": select(shown[index - 1]); break;
        case "Home": select(shown[0]); break;
        case "End": select(shown[shown.length - 1]); break;
        case "ArrowRight": open ? select(shown[index + 1]) : toggle(item); break;
        case "ArrowLeft": open ? toggle(item) : select(parent(item)); break;
        case "Enter": case " ": toggle(item); break;
        default: return;
      }
      event.preventDefault();
    };
  });

  document.querySelectorAll(".ui-web-transfer").forEach(view => {
    const panes = [...view.querySelectorAll(":scope > [role=group]")];
    const moves = view.querySelectorAll("[data-move] button");
    const chosen = pane => pane.querySelectorAll("[data-fields] input:checked");
    function update() {
      panes.forEach((pane, i) => {
        const count = pane.querySelectorAll("[data-fields] input").length;
        const selected = chosen(pane).length;
        const all = pane.querySelector("label input");
        all.disabled = !count;
        all.checked = !!count && selected === count;
        all.indeterminate = !!selected && selected < count;
        pane.querySelector("output").textContent = t(count + " 项", countLabel(count, "item"));
        pane.querySelector("p").hidden = !!count;
        moves[i].disabled = !selected;
      });
    }
    panes.forEach((pane, i) => {
      const all = pane.querySelector("label input");
      pane.onchange = event => {
        if (event.target === all) {
          pane.querySelectorAll("[data-fields] input").forEach(item => { item.checked = all.checked; });
        }
        update();
      };
      moves[i].onclick = () => {
        const target = panes[1 - i].querySelector("[data-fields]");
        const items = chosen(pane);
        items.forEach(item => {
          item.checked = false;
          target.append(item.closest("label"));
        });
        update();
        items[0]?.focus();
      };
    });
    onLanguage(update);
    update();
  });

  for (const upload of document.querySelectorAll('.ui-web-upload')) {
    const drop = upload.querySelector('label');
    const picker = upload.querySelector('input');
    const list = upload.querySelector('ul');
    const report = upload.querySelector('output');
    function updateCount() {
      const count = list.children.length;
      message(report, () => t('已选择 ' + count + ' 个文件 · 仅本地', countLabel(count, 'file') + ' selected · Local only'));
    }
    function labelRemove(button, name) {
      button.textContent = t('移除', 'Remove');
      button.setAttribute('aria-label', button.textContent + ' ' + name);
    }
    onLanguage(() => {
      for (const row of list.children) labelRemove(row.querySelector('button'), row.querySelector('span').textContent);
    });
    function add(files) {
      if (!files.length) {
        message(report, () => t('没有可添加的文件，请重新选择。', 'No files to add. Choose files and try again.'));
        return;
      }
      for (const file of files) {
        const row = document.createElement('li');
        const name = document.createElement('span');
        const size = document.createElement('small');
        const remove = document.createElement('button');
        name.textContent = file.name;
        size.textContent = file.size < 1024 ? file.size + ' B' : file.size < 1048576 ?
          (file.size / 1024).toFixed(1) + ' KB' : (file.size / 1048576).toFixed(1) + ' MB';
        remove.type = 'button';
        labelRemove(remove, name.textContent);
        remove.addEventListener('click', () => {
          const next = row.nextElementSibling || row.previousElementSibling;
          row.remove();
          (next ? next.querySelector('button') : picker).focus();
          updateCount();
        });
        row.append(name, size, remove);
        list.append(row);
      }
      updateCount();
    }
    picker.addEventListener('change', () => {
      add(picker.files);
      picker.value = '';
    });
    drop.addEventListener('dragover', event => {
      event.preventDefault();
      drop.toggleAttribute('data-over', true);
    });
    drop.addEventListener('dragleave', () => drop.removeAttribute('data-over'));
    drop.addEventListener('drop', event => {
      event.preventDefault();
      drop.removeAttribute('data-over');
      add(event.dataTransfer.files);
    });
  }

  for (const widget of document.querySelectorAll('.ui-web-drawer')) {
    const trigger = widget.querySelector('button');
    const dialog = widget.querySelector('dialog');
    const name = widget.querySelector('span strong');
    const scope = widget.querySelector('span small');
    const input = dialog.querySelector('input');
    const select = dialog.querySelector('select');
    const nameError = () => t('请输入工作区名称。', 'Enter a workspace name.');
    onLanguage(() => {
      if (input.validity.customError) input.setCustomValidity(nameError());
    });
    trigger.addEventListener('click', () => {
      input.value = name.textContent;
      input.setCustomValidity('');
      select.value = scope.textContent;
      dialog.showModal();
    });
    input.addEventListener('input', () => input.setCustomValidity(''));
    dialog.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      if (!input.value.trim()) {
        input.setCustomValidity(nameError());
        input.reportValidity();
        return;
      }
      if (input.value.trim() !== name.textContent) name.textContent = input.value.trim();
      const option = select.selectedOptions[0];
      message(scope, () => option.textContent);
      message(widget.querySelector('output'), () => t('已保存 · 仅本次页面生效', 'Saved for this page only'));
      dialog.close();
    });
    for (const button of dialog.querySelectorAll('button[type=button]')) {
      button.addEventListener('click', () => dialog.close());
    }
    dialog.addEventListener('close', () => trigger.focus());
  }

  document.querySelectorAll('.ui-web-combobox').forEach((widget, index) => {
    const field = widget.querySelector('div');
    const input = widget.querySelector('input');
    const toggle = widget.querySelector('button');
    const list = widget.querySelector('ul');
    const status = widget.querySelector('output');
    const items = [...list.children];
    list.id = 'ui-web-options-' + index;
    input.setAttribute('aria-controls', list.id);
    let active = null;
    let selected = items.filter(item => item.getAttribute('aria-selected') === 'true');
    function highlight(item) {
      if (active) active.removeAttribute('data-active');
      active = item || null;
      if (active) {
        active.setAttribute('data-active', '');
        input.setAttribute('aria-activedescendant', active.id);
        list.scrollTop = Math.max(0, active.offsetTop - visible()[0].offsetTop - 44);
      } else input.removeAttribute('aria-activedescendant');
    }
    function visible() { return items.filter(item => !item.hidden); }
    function filter() {
      const query = input.value.trim().toLowerCase();
      for (const item of items) item.hidden = !item.textContent.toLowerCase().includes(query);
      const matches = visible();
      list.hidden = !matches.length;
      input.setAttribute('aria-expanded', String(!list.hidden));
      highlight(query ? matches[0] : null);
      status.textContent = matches.length ? t(matches.length + ' 个选项 · 按方向键选择，回车确认',
        countLabel(matches.length, 'option') + ' · Use arrow keys to navigate, Enter to select') :
        t('没有匹配的标签，请更换关键词。', 'No matching tags. Try another search.');
    }
    function close() {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.value = '';
      highlight(null);
      status.textContent = t('已选 ' + selected.length + ' 项 · 点击标签移除',
        selected.length + ' selected · Click a tag to remove it');
    }
    function tags() {
      for (const tag of field.querySelectorAll('button[data-tag]')) tag.remove();
      for (const item of selected) {
        const tag = document.createElement('button');
        tag.type = 'button';
        tag.dataset.tag = '';
        tag.textContent = item.textContent + '  ×';
        tag.setAttribute('aria-label', t('移除', 'Remove ') + item.textContent);
        tag.addEventListener("mousedown", event => event.preventDefault());
        tag.addEventListener('click', () => choose(item));
        input.before(tag);
      }
    }
    function choose(item) {
      if (selected.includes(item)) selected = selected.filter(node => node !== item);
      else selected.push(item);
      item.setAttribute('aria-selected', String(selected.includes(item)));
      input.focus();
      tags();
      close();
    }
    items.forEach((item, i) => {
      item.id = list.id + '-' + i;
      item.addEventListener('mousedown', event => event.preventDefault());
      item.addEventListener('click', () => choose(item));
    });
    input.addEventListener('click', filter);
    input.addEventListener('input', filter);
    input.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (list.hidden) filter();
        const matches = visible();
        if (!matches.length) return;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const i = active ? matches.indexOf(active) : step > 0 ? -1 : 0;
        highlight(matches[(i + step + matches.length) % matches.length]);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (active) choose(active);
        else if (list.hidden) filter();
      } else if (event.key === 'Escape') {
        if (!list.hidden || input.value) event.stopPropagation();
        close();
      } else if (event.key === 'Backspace' && !input.value && selected.length) {
        event.preventDefault();
        choose(selected[selected.length - 1]);
      }
    });
    toggle.addEventListener("mousedown", event => event.preventDefault());
    toggle.addEventListener('click', () => {
      input.focus();
      if (list.hidden) filter();
      else close();
    });
    widget.addEventListener('focusout', event => {
      if (!widget.contains(event.relatedTarget)) close();
    });
    onLanguage(() => {
      tags();
      if (!list.hidden || input.value) filter();
      else close();
    });
    tags();
    close();
  });

  const favoriteLabel = active => active ? t("已收藏", "Favorited") : t("未收藏", "Not a favorite");
  for (const panel of document.querySelectorAll(".ui-web-command")) {
    const dialog = panel.querySelector("dialog");
    const input = dialog.querySelector("input");
    const actions = [...dialog.querySelectorAll("div button")];
    let favorite = false, reading = false;
    const available = () => actions.filter(b=>!b.hidden);
    input.oninput = () => {
      const query = input.value.trim().toLowerCase();
      actions.forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(query));
      dialog.querySelector(".ui-hint").hidden=available().length>0;
    };
    onLanguage(input.oninput);
    panel.querySelector("button").onclick=()=>{
      input.value="";
      input.oninput();
      dialog.showModal();
    };
    dialog.querySelector("[data-close]").onclick=()=>dialog.close();
    dialog.onkeydown = event => {
      const choices = available();
      if (!choices.length || event.target.hasAttribute("data-close")) return;
      if (event.key==="Enter" && event.target===input) {
        event.preventDefault();
        choices[0].click();
      } else if (["ArrowDown","ArrowUp"].includes(event.key)) {
        event.preventDefault();
        const current=choices.indexOf(event.target);
        const next=current+(event.key==="ArrowDown"?1:-1);
        (next<0 || next>=choices.length ? input : choices[next]).focus();
      }
    };
    actions.forEach((action,i)=>action.onclick=()=>{
      if (!i) favorite=!favorite;
      else reading=i===1;
      message(panel.querySelector("output"), () => t("草稿 01 · ", "Draft 01 · ") + favoriteLabel(favorite) +
        " · " + (reading ? t("阅读模式", "Reading mode") : t("编辑模式", "Editing mode")));
      dialog.close();
    });
  }
  for (const wrap of document.querySelectorAll(".ui-web-menu")) {
    const trigger=wrap.querySelector("button"), menu=wrap.querySelector("[role=menu]");
    const items=[...menu.children], state=[false,false];
    function show(on, index=0) {
      menu.hidden=!on;
      trigger.setAttribute("aria-expanded",String(on));
      if (on) items[index].focus();
    }
    trigger.onclick=()=>show(menu.hidden);
    wrap.oncontextmenu=e=>{e.preventDefault();show(true);};
    trigger.onkeydown=e=>{
      if (!["ArrowDown","ArrowUp"].includes(e.key)) return;
      e.preventDefault(); show(true,e.key==="ArrowDown"?0:items.length-1);
    };
    wrap.onfocusout=e=>{if(!wrap.contains(e.relatedTarget)) show(false);};
    menu.onkeydown=e=>{
      const i=items.indexOf(e.target);
      const keys={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:items.length-1};
      if (e.key==="Escape") { show(false); trigger.focus(); }
      if (!(e.key in keys)) return;
      e.preventDefault();
      items[(keys[e.key]+items.length)%items.length].focus();
    };
    items.forEach((item,i)=>item.onclick=()=>{
      state[i]=!state[i];
      message(item, () => i ? (state[i] ? t("取消归档", "Unarchive") : t("归档", "Archive")) :
        (state[i] ? t("取消收藏", "Remove from favorites") : t("收藏", "Favorite")));
      message(wrap.querySelector("output"), () => favoriteLabel(state[0]) + " · " +
        (state[1] ? t("已归档", "Archived") : t("未归档", "Not archived")));
      show(false);
      trigger.focus();
    });
  }
  for (const form of document.querySelectorAll(".ui-web-range")) {
    const {start,end}=form.elements;
    const days=[1,4,11,16,19,28].map(day=>Date.UTC(2025,5,day));
    const dateError = () => t("结束日期不能早于开始日期", "The end date cannot be earlier than the start date.");
    onLanguage(() => {
      if (end.validity.customError) end.setCustomValidity(dateError());
    });
    start.oninput=end.oninput=()=>end.setCustomValidity("");
    form.onreset=()=>{
      end.setCustomValidity("");
      message(form.querySelector("output"), () => t("模拟数据 · 2025 年 6 月共 6 张工单", "Sample data · 6 tickets in June 2025"));
    };
    form.onsubmit=event=>{
      event.preventDefault();
      const from=start.valueAsNumber,to=end.valueAsNumber;
      if (to<from) {
        end.setCustomValidity(dateError());
        end.reportValidity();
        return;
      }
      const count=days.filter(day=>day>=from && day<=to).length;
      const span=(to-from)/86400000+1;
      message(form.querySelector("output"), () => t("模拟数据 · "+span+" 天内共 "+count+" 张工单",
        "Sample data · " + countLabel(count, "ticket") + " in " + countLabel(span, "day")));
    };
  }
})();
