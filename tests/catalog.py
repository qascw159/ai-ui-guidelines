"""用 Chromium 同时验证源码预览和离线单文件预览。可从任意目录运行。"""
import json
import xml.etree.ElementTree as ET
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from time import monotonic, sleep

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CARDS = "article[data-id]"
KIT = json.loads((ROOT / "ui.json").read_text(encoding="utf-8"))
COMPONENTS = KIT["components"]
REGISTRY = json.loads((ROOT / "components/registry.json").read_text(encoding="utf-8"))
RESEARCH_IDS = {item["id"] for item in REGISTRY["components"] if item.get("research")}
WEB_IDS = {item["id"] for item in REGISTRY["components"] if item["category"] == "Web"}
SHOWCASE_IDS = {"web-product", "web-editorial"}
WIDTHS = (360, 768, 1440)


def route(page, name):
    if name == "research":
        page.goto(page.url.split("#")[0] + "#research")
    else:
        page.locator(f'header nav a[href="#{name}"]').click()
    page.wait_for_function("name => location.hash === '#' + name", arg=name)
    expect(page.locator(f'header nav a[href="#{name}"]')).to_have_attribute("aria-current", "page")
    panel = {"rules": "#guide", "variables": "#tokens"}.get(name, "#components")
    expect(page.locator(panel)).to_be_visible()


def check_clipboard(page, expected):
    page.wait_for_function("async text => (await navigator.clipboard.readText()) === text", arg=expected)


def check_layout(page):
    counts = {"variables": 0, "rules": 0, "research": len(RESEARCH_IDS), "web": len(WEB_IDS), "library": len(COMPONENTS)}
    for width in WIDTHS:
        page.set_viewport_size({"width": width, "height": 900})
        for theme in ("light", "dark"):
            current = page.locator("html").get_attribute("data-theme") or "light"
            if current != theme:
                page.locator("#theme").click()
                expect(page.locator("html")).to_have_attribute("data-theme", theme)
            for name, count in counts.items():
                route(page, name)
                expect(page.locator(CARDS + ":visible")).to_have_count(count)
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
    expect(cards).to_have_count(len(COMPONENTS))
    search.fill("瀑布流")
    expect(cards).to_have_count(1)
    expect(cards).to_have_attribute("data-id", "masonry")
    search.fill("")
    expect(cards).to_have_count(len(COMPONENTS))

    source = page.locator('article[data-id="button"] .source')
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


def check_figures(page, export=False):
    figures = page.locator(".ui-figure:visible")
    english = page.locator("html").get_attribute("lang") == "en"
    expect(figures).to_have_count(len(RESEARCH_IDS))
    ids = figures.evaluate_all("items => items.map(el => el.closest('[data-id]').dataset.id)")
    assert set(ids) == RESEARCH_IDS, ids
    next_download = 0
    for figure in figures.all():
        svg = figure.locator('svg[role="img"]')
        expect(svg).to_be_visible()
        assert svg.locator("path, rect, circle, line, polyline, polygon").count() > 0
        details = figure.locator("details")
        summary = details.locator("summary")
        if details.get_attribute("open") is None:
            summary.click()
        expect(details.locator("table tbody tr").first).to_be_visible()
        summary.click()
        expect(details.locator("table tbody")).to_be_hidden()
        if export:
            # Pace successive user downloads on fast runners. Chromium throttles bursts.
            sleep(max(0, next_download - monotonic()))
            with page.expect_download(timeout=15000) as event:
                figure.locator("button[data-export]").click()
            download = event.value
            next_download = monotonic() + 0.15
            assert download.suggested_filename.lower().endswith(".svg")
            # 既检查下载操作，也确保导出的是能独立打开的矢量图。
            root = ET.parse(download.path()).getroot()
            assert root.tag == "{http://www.w3.org/2000/svg}svg" and len(root) > 0
            if english:
                assert "Sample data" in root.attrib["aria-label"]
                assert "Sample data" in list(root.itertext())


def check_research(page):
    route(page, "research")
    visible = page.locator(CARDS + ":visible")
    expect(visible).to_have_count(len(RESEARCH_IDS))
    assert set(visible.evaluate_all("items => items.map(el => el.dataset.id)")) == RESEARCH_IDS
    check_figures(page, export=True)


def check_web_showcase(page, *, embedded):
    for component_id in sorted(SHOWCASE_IDS):
        sample = page.locator(f".ui-{component_id}")
        image = sample.locator("img").first
        image.scroll_into_view_if_needed()
        expect(image).to_be_visible()
        image.evaluate("img => img.decode()")
        assert image.evaluate("img => img.naturalWidth > 0 && img.naturalHeight > 0"), component_id
        if embedded:
            assert image.evaluate("img => img.currentSrc.startsWith('data:image/webp;base64,')"), component_id

        opener = sample.locator("button[aria-haspopup=dialog]")
        dialog = sample.locator("dialog")
        opener.press("Enter")
        expect(dialog).to_be_visible()
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        expect(opener).to_be_focused()
        opener.click()
        expect(dialog).to_be_visible()
        dialog.locator("form[method=dialog] button").first.click()
        expect(dialog).to_be_hidden()
        expect(opener).to_be_focused()


def check_web_filters(page):
    cards = page.locator(CARDS + ":visible")
    filters = page.locator("#web-filters")
    groups = REGISTRY["webGroups"]
    expect(filters.locator("button[data-group]")).to_have_count(len(groups) + 1)
    seen = set()
    for route_name, group in groups.items():
        filters.locator(f'button[data-group="{group}"]').click()
        assert page.url.endswith(route_name)
        ids = set(cards.evaluate_all("cards => cards.map(card => card.dataset.id)"))
        expected = {item["id"] for item in REGISTRY["components"] if item.get("group") == group}
        assert ids and ids == expected and not seen.intersection(ids), (group, ids)
        seen.update(ids)
    assert seen == WEB_IDS, seen

    # 在「官网展示」内搜索，清空输入保留分组，清除筛选则回到全部 Web 组件。
    filters.locator('button[data-group="官网展示"]').click()
    assert page.url.endswith("#web/showcase")
    page.reload()
    expect(filters.locator('[data-group="官网展示"]')).to_have_attribute("aria-pressed", "true")
    assert SHOWCASE_IDS <= set(cards.evaluate_all("cards => cards.map(card => card.dataset.id)"))
    showcase_count = cards.count()
    search = page.locator("#search")
    search.fill("web-product")
    expect(cards).to_have_count(1)
    expect(cards).to_have_attribute("data-id", "web-product")
    search.fill("")
    expect(cards).to_have_count(showcase_count)
    search.fill("web-table")
    expect(cards).to_have_count(0)
    expect(page.locator("#empty")).to_be_visible()
    page.locator("#empty button").click()
    expect(search).to_have_value("")
    expect(filters.locator('button[data-group="全部"]')).to_be_visible()
    expect(cards).to_have_count(len(WEB_IDS))
    assert page.url.endswith("#web")


def check_web_workspace(page):
    workspace = page.locator(".ui-web-workspace")
    toggle = workspace.locator(".ui-web-topline button")
    toggle.click()
    expect(workspace.locator("aside")).to_be_hidden()
    toggle.click()
    workspace.locator("[data-scope=mine]").click()
    expect(workspace.locator("tbody tr:visible")).to_have_count(2)
    expect(workspace.locator("dd").first).to_have_text("2")
    star = workspace.locator('tbody tr:visible button[aria-pressed="false"]').first
    star.click()
    expect(workspace.locator('tbody tr:visible button[aria-pressed="true"] svg')).to_have_count(2)
    workspace.locator("[data-scope=star]").click()
    expect(workspace.locator("tbody tr:visible")).to_have_count(3)

    board = page.locator(".ui-web-kanban")
    board.locator('button[data-step="1"]').first.click()
    expect(board.locator("strong span")).to_have_text(["1", "3", "1"])

    split = page.locator(".ui-web-split")
    handle = split.get_by_role("separator")
    inbox = split.get_by_role("group", name="收件箱")
    original = inbox.bounding_box()["width"]
    split.get_by_label("调宽列表").click()
    expect(handle).to_have_attribute("aria-valuenow","36")
    split.get_by_label("调窄列表").click()
    expect(handle).to_have_attribute("aria-valuenow","34")
    handle.press("End")
    expect(handle).to_have_attribute("aria-valuenow", handle.get_attribute("aria-valuemax"))
    assert inbox.bounding_box()["width"] > original
    handle.press("Home")
    assert inbox.bounding_box()["width"] < original
    inbox.locator("button").last.click()
    expect(split.locator("strong:visible")).to_have_text("周五分享会")


def check_web_data(page):
    table = page.locator(".ui-web-table")
    rows = table.locator("tbody tr:visible")
    expect(rows).to_have_count(5)
    for direction in ("ascending", "descending"):
        table.locator("[data-sort=progress]").click()
        expect(table.locator("th[aria-sort]")).to_have_attribute("aria-sort", direction)
        values = rows.locator("progress").evaluate_all("els => els.map(el => el.value)")
        assert values == sorted(values, reverse=direction == "descending")
    table.locator("thead input").check()
    table.locator("[data-next]").click()
    rows.first.locator("input").check()
    table.locator("[data-batch]").click()
    expect(table.locator("output")).to_contain_text("已处理 6 项")
    table.locator("[data-reset]").click()
    table.get_by_role("searchbox").fill("林越")
    expect(rows).to_have_count(2)
    table.locator("select").select_option(label="已完成")
    expect(rows).to_have_count(0)
    table.locator("[data-clear]").click()
    expect(rows).to_have_count(5)

    tree = page.locator(".ui-web-tree")
    tree.get_by_role("treeitem", name="图标集.svg").press("ArrowLeft")
    expect(tree.locator("strong")).to_have_text("基础资源")
    page.keyboard.press("ArrowLeft")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowRight")
    expect(tree.locator("strong")).to_have_text("品牌手册.pdf")

    transfer = page.locator(".ui-web-transfer")
    transfer.locator("[data-add]").click()
    expect(transfer.locator("output")).to_have_text(["3 项", "3 项"])
    transfer.get_by_label("全选已选字段").check()
    transfer.locator("[data-remove]").click()
    expect(transfer.locator("output")).to_have_text(["6 项", "0 项"])


def check_web_tools(page):
    command = page.locator(".ui-web-command")
    command.locator("[aria-haspopup]").click()
    query = command.get_by_role("searchbox")
    query.fill("阅读模式")
    query.press("Enter")
    expect(command.locator("output")).to_contain_text("阅读模式")

    menu = page.locator(".ui-web-menu")
    trigger = menu.locator("[aria-haspopup=menu]")
    trigger.press("ArrowDown")
    expect(menu.get_by_role("menuitem").first).to_be_focused()
    page.keyboard.press("End")
    expect(menu.get_by_role("menuitem").last).to_be_focused()
    page.keyboard.press("Escape")
    expect(trigger).to_be_focused()
    expect(menu.locator("[role=menu]")).to_be_hidden()

    dates = page.locator(".ui-web-range")
    end = dates.locator("[name=end]")
    end.fill("2025-05-30")
    dates.locator("[type=submit]").click()
    assert not end.evaluate("el => el.validity.valid")
    end.fill("2025-06-04")
    dates.locator("[type=submit]").click()
    expect(dates.locator("output")).to_contain_text("4 天内共 2 张工单")


def check_web_forms(page):
    upload = page.locator(".ui-web-upload")
    upload.locator("input").set_input_files({"name": "demo.txt", "mimeType": "text/plain", "buffer": b"demo"})
    expect(upload.locator("li")).to_contain_text("demo.txt")
    upload.locator("li button").click()
    expect(upload.locator("li")).to_have_count(0)

    drawer = page.locator(".ui-web-drawer")
    opener = drawer.locator("[aria-haspopup]")
    opener.click()
    drawer.locator("dialog input").fill("评审工作区")
    drawer.locator("[type=submit]").click()
    expect(drawer.locator("span strong")).to_have_text("评审工作区")
    expect(opener).to_be_focused()

    combo = page.locator(".ui-web-combobox")
    search = combo.get_by_role("combobox")
    search.fill("用户研究")
    search.press("Enter")
    expect(combo.locator("[data-tag]")).to_have_count(3)
    search.press("Backspace")
    expect(combo.locator("[data-tag]")).to_have_count(2)


def check_web(page):
    route(page, "web")
    expect(page.locator(CARDS + ":visible")).to_have_count(len(WEB_IDS))
    cards = page.locator("#components article[data-web]:visible")
    expect(cards).to_have_count(len(WEB_IDS))
    assert set(cards.evaluate_all("els => els.map(el => el.dataset.id)")) == WEB_IDS
    check_web_filters(page)
    check_web_showcase(page, embedded=page.url.split("#")[0].endswith("/preview.html"))
    if page.url.split("#")[0].endswith("/preview.html"):
        page.locator('article[data-id="web-product"] .source').click()
        code = page.locator("#source-dialog code").text_content()
        assert "base64,…" in code
        page.locator("#copy-source").click()
        expect(page.locator("#source-dialog [role=status]")).to_have_text("已复制")
        assert page.evaluate("""async () => (await navigator.clipboard.readText())
            .includes(document.querySelector('.ui-web-product img').src)""")
        page.keyboard.press("Escape")
    check_web_workspace(page)
    check_web_data(page)
    check_web_tools(page)
    check_web_forms(page)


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


def check_english(page):
    expect(page.locator("html")).to_have_attribute("lang", "en")
    expect(page.locator(CARDS + " .source")).to_have_count(len(COMPONENTS))
    # 同步检查每个真实的代码弹窗。用 template 解析片段，避免加载折叠的内嵌图片。
    issues = page.evaluate(r"""() => {
        const errors = [];
        const dialog = document.querySelector("#source-dialog");
        const template = document.createElement("template");
        const attrs = ["alt", "title", "placeholder", "aria-label", "aria-roledescription",
            "aria-valuetext", "data-series", "data-count-label", "data-summary", "data-total",
            "data-money", "data-kind", "data-state"];
        function inspect(root, id) {
            for (const el of root.querySelectorAll("*")) {
                if (el.closest("#language, script, style, noscript, #source-dialog code")) continue;
                const values = [...el.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.data);
                for (const attr of attrs) if (el.hasAttribute(attr)) values.push(el.getAttribute(attr));
                for (const text of values) {
                    if (/\p{Script=Han}/u.test(text)) errors.push([id, el.tagName, text.slice(0, 100)]);
                }
            }
        }
        inspect(document, "catalog");
        for (const card of document.querySelectorAll("article[data-id]")) {
            const id = card.dataset.id;
            card.querySelector(".source").click();
            template.innerHTML = dialog.querySelector("code").textContent;
            if (!dialog.open || !dialog.querySelector("h2").textContent.endsWith(id) ||
                !dialog.querySelector("#usage").textContent.includes("States") || !template.content.firstElementChild) {
                errors.push([id, "Missing source or metadata"]);
            }
            inspect(template.content, id);
            inspect(dialog, id);
            dialog.close();
        }
        return errors;
    }""")
    assert not issues, issues[:10]
    button = page.locator('article[data-id="button"]')
    button.locator("[data-demo-action]").first.click()
    expect(button.locator("output")).to_have_text("Clicked Primary")
    button.locator(".source").click()
    code = page.locator("#source-dialog code").text_content()
    assert "<button" in code and ">Primary</button>" in code
    page.locator("#copy-source").click()
    check_clipboard(page, code)
    page.keyboard.press("Escape")

    route(page, "research")
    figure = page.locator(".ui-figure:visible").first
    figure.locator("summary").click()
    for lang, label, response in (("zh-CN", "查看数据", "已点击主要按钮"), ("en", "View data", "Clicked Primary")):
        page.locator("#language").click()
        expect(page.locator("html")).to_have_attribute("lang", lang)
        expect(figure.locator("summary")).to_have_text(label)
        expect(figure.locator("table")).to_be_visible()
        expect(button.locator("output")).to_have_text(response)
    check_figures(page, export=True)

    route(page, "variables")
    platform = page.locator("#platform")
    note = page.locator("[data-adapter]:visible")
    for index, term in enumerate(("SwiftUI", "Compose", "checkbox", "Switch", "keyboard", "host")):
        platform.select_option(index=index)
        expect(note).to_have_count(1)
        expect(note).to_contain_text(term)
    page.locator("#language").click()
    expect(platform.locator("option:checked")).to_have_text("小程序")
    expect(note).to_contain_text("宿主")
    page.locator("#language").click()
    route(page, "rules")
    page.locator("#prompt").click()
    prompt = page.locator("#prompt-text").text_content().strip()
    assert "target platform" in prompt and "tokens.json" in prompt
    check_clipboard(page, prompt)


def check_english_link(page, url):
    page.goto(url + "?lang=en#web/data")
    expect(page.locator("html")).to_have_attribute("lang", "en")
    group = page.locator("#web-filters [aria-pressed=true]")
    expect(group).to_have_text("Data")
    page.locator("#search").fill("web-table")
    table = page.locator(".ui-web-table")
    rows = table.locator("tbody tr:visible")
    search = table.get_by_role("searchbox")
    search.fill("Lin Yue")
    table.locator("select").select_option(label="In progress")
    table.locator("[data-sort=progress]").click()
    expect(rows.locator("th")).to_have_text(["Component docs update", "Mobile homepage redesign"])
    rows.first.locator("input").check()
    page.locator("#language").click()
    assert page.url.endswith("#web/data")
    expect(group).to_have_text("数据管理")
    expect(page.locator("#search")).to_have_value("web-table")
    expect(search).to_have_value("Lin Yue")
    expect(table.locator("select")).to_have_value("进行中")
    expect(rows.locator("th")).to_have_text(["组件文档更新", "移动端首页改版"])
    expect(rows.first.locator("input")).to_be_checked()
    table.locator("[data-batch]").click()
    page.locator("#language").click()
    expect(table.locator("output")).to_contain_text("1 item updated")
    table.locator("select").select_option(label="Completed")
    expect(rows.locator("th")).to_have_text(["Component docs update"])
    expect(rows.locator("[data-state]")).to_have_attribute("data-state", "Completed")

    # 英文初始化、中文重置，再切回英文，确保新建的行同样支持本地化。
    page.locator("#language").click()
    table.locator("[data-reset]").click()
    expect(rows.first.locator("th")).to_have_text("移动端首页改版")
    page.locator("#language").click()
    expect(search).to_have_value("")
    expect(rows).to_have_count(5)
    expect(rows.first.locator("th")).to_have_text("Mobile homepage redesign")
    expect(rows.nth(3).locator("[data-state]")).to_have_text("In progress")


def check_page(browser, url):
    page = browser.new_page(permissions=["clipboard-read", "clipboard-write"], reduced_motion="reduce")
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    # 单文件预览在没有任何相对路径资源的情况下也必须正常工作。
    if url.endswith(("/preview.html", "/preview.en.html")):
        page.route("**/*", lambda request: request.continue_() if request.request.url == url else request.abort())
    page.on("requestfailed", lambda request: errors.append(request.url))
    try:
        page.goto(url)
        expect(page.locator(CARDS)).to_have_count(len(COMPONENTS))
        check_layout(page)
        if url.endswith("/preview.en.html"):
            check_english(page)
        else:
            check_catalog(page)
            check_finance(page)
            check_samples(page)
            check_web(page)
            check_research(page)
            if url.endswith("/index.html"):
                check_english_link(page, url)
        assert not errors, errors
        print(f"{url} 通过")
    finally:
        page.close()


def check_bundle(browser):
    """只用发布的 JSON 建立页面，无需组件目录及外部样式。"""
    kit = KIT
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
    expect(page.locator("section[data-id]")).to_have_count(len(COMPONENTS))
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    check_web_showcase(page, embedded=True)
    check_figures(page)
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
    assert {"grouped-bar", "scatter", "pie", "error-bar"} <= RESEARCH_IDS
    assert SHOWCASE_IDS | {"web-workspace", "web-table"} <= WEB_IDS
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as runner:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = runner.chromium.launch(executable_path=which("chromium"))
            for filename in ("index.html", "preview.html", "preview.en.html"):
                check_page(browser, f"http://127.0.0.1:{server.server_port}/{filename}")
            check_bundle(browser)
            browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
