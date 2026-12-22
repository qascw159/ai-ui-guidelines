"""用 Chromium 同时验证源码预览和离线单文件预览。可从任意目录运行。"""
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CARDS = "article[data-id]"
COMPONENTS = json.loads((ROOT / "ui.json").read_text(encoding="utf-8"))["components"]


def route(page, name):
    link = page.locator(f'header nav a[href="#{name}"]')
    link.click()
    page.wait_for_function("name => location.hash === '#' + name", arg=name)
    panel = {"rules": "#guide", "library": "#components", "variables": "#tokens"}[name]
    expect(page.locator(panel)).to_be_visible()


def check_clipboard(page, expected):
    page.wait_for_function("async text => (await navigator.clipboard.readText()) === text", arg=expected)


def check_layout(page):
    for width in (360, 768, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        for theme in ("light", "dark"):
            current = page.locator("html").get_attribute("data-theme") or "light"
            if current != theme:
                page.locator("#theme").click()
                expect(page.locator("html")).to_have_attribute("data-theme", theme)
            for name in ("variables", "rules", "library"):
                route(page, name)
                expect(page.locator(CARDS + ":visible")).to_have_count(54 if name == "library" else 0)
                overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
                assert overflow <= 0, (page.url, width, theme, overflow)
    page.locator("#theme").click()
    expect(page.locator("html")).to_have_attribute("data-theme", "light")


def check_catalog(page):
    cards = page.locator(CARDS + ":visible")
    for category in sorted({item["category"] for item in COMPONENTS}) + ["全部"]:
        page.locator(f'#filters button[data-category="{category}"]').click()
        expected = {item["id"] for item in COMPONENTS if category in ("全部", item["category"])}
        expect(cards).to_have_count(len(expected))
        ids = cards.evaluate_all("cards => cards.map(card => card.dataset.id)")
        assert set(ids) == expected, (category, ids, expected)

    search = page.locator("#search")
    search.fill("no-such-component-711")
    expect(cards).to_have_count(0)
    expect(page.locator("#empty")).to_be_visible()
    page.locator("#empty button").click()
    expect(search).to_have_value("")
    expect(cards).to_have_count(54)
    search.fill("瀑布流")
    expect(cards).to_have_count(1)
    expect(cards).to_have_attribute("data-id", "masonry")
    search.fill("")
    expect(cards).to_have_count(54)

    source = cards.first.locator(".source")
    source.click()
    dialog = page.locator("#source-dialog")
    expect(dialog).to_be_visible()
    code = dialog.locator("code").text_content().strip()
    assert "<button" in code and "主要按钮" in code
    page.locator("#copy-source").click()
    check_clipboard(page, code)
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(source).to_be_focused()
    route(page, "rules")
    page.locator("#prompt").click()
    prompt = page.locator("#prompt-text").text_content().strip()
    assert "ui.json" in prompt and "DESIGN.md" in prompt
    check_clipboard(page, prompt)
    route(page, "library")


def check_finance(page):
    gain = page.locator('article[data-id="market"] .ui-up')
    loss = page.locator('article[data-id="balance"] .ui-down')
    original = gain.inner_text(), loss.inner_text()

    def colors():
        return tuple(el.evaluate("el => getComputedStyle(el).color") for el in (gain, loss))

    baseline = colors()
    assert baseline[0] != baseline[1]
    for market, expected in (("global", baseline[::-1]), ("cn", baseline)):
        page.locator("#market-colors").click()
        expect(page.locator("html")).to_have_attribute("data-market", market)
        assert colors() == expected
        assert (gain.inner_text(), loss.inner_text()) == original

    chart = page.locator(".ui-candles")
    expect(chart.locator("svg line")).to_have_count(15)
    slider = chart.get_by_role("slider")
    slider.press("Home")
    expect(chart.locator("output")).to_contain_text("09:30")
    expect(slider).to_have_attribute("aria-valuetext", chart.locator("output").text_content() + " 元")
    slider.press("End")
    expect(chart.locator("output")).to_contain_text("09:44")

    table = page.locator(".ui-positions")
    for order in ("descending", "ascending"):
        table.locator("thead button").click()
        expect(table.locator("[aria-sort]")).to_have_attribute("aria-sort", order)
        changes = table.locator("[data-change]").evaluate_all("els => els.map(el => +el.dataset.change)")
        assert changes == sorted([1.74, -0.92, 0], reverse=order == "descending")

    money = page.locator("[data-money]")
    amounts = money.all_text_contents()
    page.locator("[data-private]").click()
    assert money.all_text_contents() == ["••••••"] * len(amounts)
    page.locator("[data-private]").click()
    assert money.all_text_contents() == amounts


def check_samples(page):
    gallery = page.locator(".ui-masonry")
    tiles = gallery.locator("li:visible")
    expect(tiles).to_have_count(8)
    first = tiles.all_text_contents()
    gallery.locator("button").click()
    expect(tiles).to_have_count(12)
    assert tiles.all_text_contents()[:8] == first
    gallery.locator("button").click()
    expect(tiles).to_have_count(8)

    email = page.locator("input[data-email]")
    email.fill("broken")
    email.press("Tab")
    expect(email).to_have_attribute("aria-invalid", "true")
    expect(page.locator("#email-note")).to_have_class("ui-error")
    email.fill("test@example.com")
    email.press("Tab")
    expect(email).to_have_attribute("aria-invalid", "false")

    switch = page.locator('article[data-id="switch"] [role="switch"]').first
    expect(switch).to_be_checked()
    switch.press("Space")
    expect(switch).not_to_be_checked()
    bar = page.locator(".ui-bars button").first
    bar.focus()
    expect(bar).to_have_attribute("aria-pressed", "true")
    expect(page.locator('article[data-id="bars"] output')).to_have_text(bar.get_attribute("data-count-label"))

    pager = page.locator(".ui-pagination")
    pager.get_by_role("button", name="下一页").click()
    expect(pager.get_by_role("button", name="下一页")).to_be_disabled()
    expect(pager.locator("output")).to_contain_text("21–26")


def check_page(browser, url):
    page = browser.new_page(permissions=["clipboard-read", "clipboard-write"], reduced_motion="reduce")
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    # 单文件预览在没有任何相对路径资源的情况下也必须正常工作。
    if url.endswith("/preview.html"):
        page.route("**/*", lambda request: request.continue_() if request.request.url == url else request.abort())
    page.on("requestfailed", lambda request: errors.append(request.url))
    try:
        page.goto(url)
        expect(page.locator(CARDS)).to_have_count(54)
        check_layout(page)
        check_catalog(page)
        check_finance(page)
        check_samples(page)
        assert not errors, errors
        print(f"{url} 通过")
    finally:
        page.close()


def check_bundle(browser):
    """只用发布的 JSON 建立页面，无需组件目录及外部样式。"""
    kit = json.loads((ROOT / "ui.json").read_text(encoding="utf-8"))
    assert set(kit["guidelines"]) == {"DESIGN.md", "AGENTS.md"}
    css = "\n".join(kit["styles"][name] for name in ("tokens.css", "components.css"))
    samples = "".join(
        f'<section data-id="{item["id"]}">{item["html"]}</section>'
        for item in kit["components"]
    )
    page = browser.new_page(viewport={"width": 320, "height": 900})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_content(f'<!doctype html><html lang="zh-CN"><style>{css}</style>'
                     f'<body class="ui-stack">{samples}<script>{kit["javascript"]}</script></body></html>')
    expect(page.locator("section[data-id]")).to_have_count(54)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    expect(page.locator(".ui-plot svg line")).to_have_count(15)
    expect(page.locator(".ui-segment button").first).to_have_css("min-height", "44px")
    page.locator(".ui-segment button").last.click()
    expect(page.locator('section[data-id="segment"] output')).to_contain_text("本月")
    page.locator('section[data-id="modal"] [data-open]').click()
    expect(page.locator('section[data-id="modal"] dialog')).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator('section[data-id="modal"] [data-open]')).to_be_focused()
    assert not errors, errors
    page.close()
    print("ui.json 独立渲染通过")


def main():
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as runner:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = runner.chromium.launch(executable_path=which("chromium"))
            for filename in ("index.html", "preview.html"):
                check_page(browser, f"http://127.0.0.1:{server.server_port}/{filename}")
            check_bundle(browser)
            browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
