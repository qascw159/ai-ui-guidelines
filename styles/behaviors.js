// 示例交互只作用于本页，不执行网络请求。
(() => {
  const setup = (selector, init) => document.querySelectorAll(selector).forEach(init);
  setup("[data-demo-action]", button => {
    button.onclick = () => {
      const message = button.closest(".ui-stack").querySelector("[data-demo-status]");
      message.textContent = "已点击" + button.textContent;
    };
  });
  setup(".ui-segment", group => {
    const choices = group.querySelectorAll("button");
    choices.forEach(choice => choice.onclick = () => {
      choices.forEach(item => item.setAttribute("aria-pressed", String(choice === item)));
      group.nextElementSibling.textContent = choice.dataset.total;
    });
  });
  setup("[data-email]", input => {
    const hint = input.nextElementSibling;
    const initial = hint.textContent;
    function check() {
      const invalid = input.validity.typeMismatch;
      input.setAttribute("aria-invalid", String(invalid));
      hint.className = invalid ? "ui-error" : "ui-hint";
      hint.textContent = invalid ? "邮箱格式有误，请输入完整地址。" : input.value ? "邮箱格式正确" : initial;
    }
    input.onblur = check;
    input.oninput = () => {
      if (input.getAttribute("aria-invalid") === "true") check();
      else hint.textContent = initial;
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
      count.textContent = n + " 人";
      minus.disabled = n === 1;
      plus.disabled = n === 10;
    }
    minus.onclick = () => step(-1);
    plus.onclick = () => step(1);
    step(0);
  });
  setup("[data-cities]", input => {
    const result = input.parentNode.nextElementSibling;
    const cities = result.textContent.split("、");
    input.oninput = () => result.textContent = cities.filter(s => s.includes(input.value.trim())).join("、") || "未找到城市";
  });
  setup(".ui-stars", stars => {
    const items = [...stars.children];
    items.forEach((star, i) => star.onclick = () => {
      items.forEach((item,j) => {
        item.setAttribute("aria-pressed", String(j <= i));
        item.textContent = j <= i ? "★" : "☆";
      });
      stars.nextElementSibling.textContent = (i + 1) + " / 5 星";
    });
  });
  setup("[data-expand]", button => {
    button.onclick = () => {
      const truncated = button.previousElementSibling.classList.toggle("ui-ellipsis");
      button.textContent = truncated ? "展开全文" : "收起全文";
      button.setAttribute("aria-expanded", String(!truncated));
    };
  });
  setup(".ui-bars", group => {
    const bars = [...group.children];
    bars.forEach(bar => bar.onclick = bar.onfocus = () => {
      bars.forEach(item => item.setAttribute("aria-pressed", String(item === bar)));
      group.previousElementSibling.textContent = bar.dataset.countLabel;
    });
  });
  setup("[data-private]", button => {
    button.onclick = () => {
      const hide = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(hide));
      button.textContent = hide ? "显示金额" : "隐藏金额";
      button.closest(".ui-stack").querySelectorAll("[data-money]").forEach(node => {
        node.textContent = hide ? "••••••" : node.dataset.money;
      });
    };
  });
  setup("[data-open]", button => {
    const popup = button.nextElementSibling;
    button.onclick = () => { popup.returnValue = ""; popup.showModal(); };
    popup.onclose = () => popup.nextElementSibling.textContent = "模拟操作 · " + (popup.returnValue || "取消");
  });
  setup("[data-filter-reset]", button => {
    const [title,note] = button.parentNode.children;
    button.onclick = () => {
      const cleared = button.toggleAttribute("data-cleared");
      title.textContent = cleared ? "春季产品计划" : "没有匹配的项目";
      note.textContent = cleared ? "找到 1 个项目" : "试试移除当前筛选条件。";
      button.textContent = cleared ? "恢复筛选" : "清除筛选";
    };
  });
  setup("[data-retry], [data-load]", button => {
    const retry = button.hasAttribute("data-retry");
    const display = button.previousElementSibling;
    const initial = display.cloneNode(true);
    const label = button.textContent;
    button.onclick = () => {
      if (button.hasAttribute("data-finished")) {
        display.replaceChildren(...initial.cloneNode(true).childNodes);
        display.className = initial.className;
        button.removeAttribute("data-finished");
        button.textContent = label;
        return;
      }
      button.disabled = true;
      button.textContent = "正在加载…";
      display.setAttribute("aria-busy", "true");
      if (retry) display.textContent = "";
      setTimeout(() => {
        display.removeAttribute("aria-busy");
        display.className = "ui-hint";
        display.textContent = retry ? "列表已刷新，共 3 项" : "已加载 · 春季产品计划";
        button.textContent = "重置示例";
        button.disabled = false;
        button.setAttribute("data-finished", "");
      }, 850);
    };
  });
})();


;(() => {
  for (const plot of document.querySelectorAll('.ui-plot[data-ohlc]')) {
    const bars = JSON.parse(plot.dataset.ohlc);
    const slider = plot.querySelector('input');
    const svg = plot.querySelector('svg');
    const output = plot.parentElement.querySelector('output');
    if (!bars.length) {
      output.textContent = '暂无数据';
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
      output.textContent = time + '　开 ' + open + '　高 ' + high + '　低 ' + low + '　收 ' + close;
      slider.setAttribute('aria-valuetext', output.textContent + ' 元');
    }
    slider.addEventListener('input', selectBar);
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
})();

(() => {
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
    const label = toggle.textContent;
    toggle.addEventListener("click", () => {
      const expand = toggle.getAttribute("aria-expanded") === "false";
      extras.forEach(item => { item.hidden = !expand; });
      toggle.setAttribute("aria-expanded", String(expand));
      toggle.textContent = expand ? "收起" : label;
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
})();


// 导航示例只切换本地视图，不修改宿主页面的地址。
(() => {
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
      view.querySelector("output").textContent = item.dataset.summary;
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
      if (!child.hidden) child.textContent = "打开" + path[level + 1].textContent;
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
      view.querySelector("output").textContent = `第 ${first}–${last} 张，共 ${total} 张`;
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
      view.querySelector("strong").textContent = detail ? open.textContent : back.textContent;
      (detail ? back : open).focus();
    }
    back.addEventListener("click", () => navigate(false));
    open.addEventListener("click", () => navigate(true));
  });
})();
