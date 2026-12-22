"""检查数据表格状态选择器的排版、键盘顺序和筛选行为。"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
STATUS_LABELS = {
    "zh-CN": ("项目状态", ["全部状态", "进行中", "待启动", "已完成"]),
    "en": ("Project status", ["All statuses", "In progress", "Not started", "Completed"]),
}

# 原生 select 不公开其内部排版。用相同字体量取选项，检查内容区和箭头预留区。
MEASURE = """select => {
    const box = select.getBoundingClientRect();
    const bar = select.closest('[data-controls]').getBoundingClientRect();
    const arrow = select.parentElement.querySelector('svg').getBoundingClientRect();
    const css = getComputedStyle(select);
    const probe = document.createElement('span');
    probe.style.cssText = 'position:fixed;visibility:hidden;white-space:pre';
    for (const key of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing'])
        probe.style[key] = css[key];
    document.body.append(probe);
    probe.textContent = select.selectedOptions[0].label;
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    const left = parseFloat(css.paddingLeft) + parseFloat(css.borderLeftWidth);
    const right = parseFloat(css.paddingRight) + parseFloat(css.borderRightWidth);
    return {
        inside: box.left >= bar.left - 0.5 && box.right <= bar.right + 0.5,
        textSpace: box.width - left - right - width,
        gap: arrow.left - (box.left + left + width),
        inset: box.right - arrow.right,
        offset: Math.abs(arrow.top + arrow.height / 2 - box.top - box.height / 2),
        heightFits: arrow.top >= box.top && arrow.bottom <= box.bottom,
    };
}"""


def check(page, url, language):
    page.goto(url + "#web/data")
    expect(page.locator("html")).to_have_attribute("lang", language)
    label, options = STATUS_LABELS[language]
    table = page.locator(".ui-web-table")
    field = table.locator("[data-controls] [data-status-filter]")
    status = field.get_by_role("combobox", name=label, exact=True)
    icon = field.locator('svg[aria-hidden="true"]')
    expect(icon).to_be_visible()
    expect(icon).to_have_css("pointer-events", "none")
    expect(status).to_have_css("appearance", "none")
    expect(status.locator("option")).to_have_text(options)

    for width, scale, theme in [(1440, 100, "light"), (360, 100, "dark"), (320, 150, "light")]:
        page.set_viewport_size({"width": width, "height": 900})
        page.locator("html").evaluate("""(root, args) => {
            root.style.fontSize = args[0] + '%';
            root.dataset.theme = args[1];
        }""", [scale, theme])
        table.get_by_role("searchbox").press("Tab")
        expect(status).to_be_focused()
        for index in range(len(options)):
            value, = status.select_option(index=index)
            metrics = status.evaluate(MEASURE)
            context = (url, width, scale, theme, value, metrics)
            assert metrics["inside"] and metrics["heightFits"], context
            assert metrics["offset"] <= 1 and metrics["inset"] >= 7.5, context
            assert metrics["textSpace"] >= -1 and metrics["gap"] >= 4, context
            states = table.locator("tbody tr:visible [data-state]").all_text_contents()
            assert states and (set(states) == {value} if value else len(set(states)) > 1), context
        table.locator("[data-reset]").click()
        expect(status).to_have_value("")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "firefox", "webkit"), default="chromium")
    engine = parser.parse_args().browser
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as runner:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            executable = which("chromium") if engine == "chromium" else None
            browser = getattr(runner, engine).launch(executable_path=executable)
            page = browser.new_page()
            for filename, language in (
                ("index.html", "zh-CN"),
                ("preview.html", "zh-CN"),
                ("preview.en.html", "en"),
            ):
                check(page, f"http://127.0.0.1:{server.server_port}/{filename}", language)
                print(f"{engine} {filename} 状态筛选通过")
            browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
