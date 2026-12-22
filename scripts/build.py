"""生成组件目录、中英双语预览、AI 文件和跨平台设计变量。仅使用 Python 标准库。"""
import argparse
import base64
import json
import re
from html.parser import HTMLParser
from pathlib import Path

if __package__:
    from .design_tokens import export_tokens
else:
    from design_tokens import export_tokens

ROOT = Path(__file__).resolve().parents[1]
STYLES = ("styles/tokens.css", "styles/components.css", "demo/catalog.css")
SCRIPTS = ("demo/locale.js", "demo/catalog.js", "styles/behaviors.js")
IMAGES = {"svg": "svg+xml", "webp": "webp", "jpg": "jpeg", "jpeg": "jpeg", "png": "png"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read(path):
    source = (ROOT / path).read_text(encoding="utf-8")
    require(source.strip(), f"{path} 为空")
    return source


def parse_tokens(css):
    selectors = {
        ':root,[data-theme="light"]': "light",
        '[data-theme="dark"]': "dark",
        ':root': "shared",
    }
    groups = {}
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    for selector, block in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
        group = selectors.get(re.sub(r"\s+", "", selector).replace("'", '"'))
        require(group, f"未知变量分组 {selector.strip()}")
        require(group not in groups, f"变量分组重复 {group}")
        tokens = {}
        for name, value in re.findall(r"(--ui-[\w-]+)\s*:([^;]*)", block):
            require(name not in tokens and value.strip(), f"{group} 变量重复或缺少值 {name}")
            tokens[name] = value.strip()
        require(tokens, f"{group} 变量为空")
        groups[group] = tokens
    require(set(groups) == set(selectors.values()), "需要 light、dark 和 shared 三个变量分组")
    difference = groups["light"].keys() ^ groups["dark"].keys()
    require(not difference, f"深浅主题的变量名不一致 {sorted(difference)}")
    return groups


class ClassCheck(HTMLParser):
    def __init__(self, css):
        super().__init__()
        selectors = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
        self.defined = set(re.findall(r"\.(ui-[\w-]+)", selectors))

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name == "class" and value:
                for cls in value.split():
                    if cls.startswith("ui-"):
                        require(cls in self.defined, f"组件样式未定义 .{cls}")


SLUG = re.compile(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*")
REQUIRED = {"id", "name", "label", "category", "usage", "states"}
OPTIONAL = {"group", "wide", "research"}


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def validate_registry(registry):
    """Return source paths in display order. Reject unknown fields and ambiguous IDs."""
    require(isinstance(registry, dict), "组件清单必须为对象")
    categories = registry.get("categories")
    groups = registry.get("webGroups")
    items = registry.get("components")
    require(isinstance(categories, dict) and categories and all(
        nonempty(name) and name != "全部" and nonempty(folder) and SLUG.fullmatch(folder)
        for name, folder in categories.items()), "无效分类或目录名")
    require(len(set(categories.values())) == len(categories), "分类目录重复")
    require(isinstance(groups, dict) and all(
        re.fullmatch(r"#web/[a-z][a-z0-9-]*", route) and nonempty(name) and name != "全部"
        for route, name in groups.items()), "无效 Web 分组")
    require(len(set(groups.values())) == len(groups), "Web 分组重复")
    require(isinstance(items, list) and items, "清单缺少组件")
    paths = {}
    for index, item in enumerate(items):
        require(isinstance(item, dict), f"components[{index}] 必须为对象")
        key = item.get("id")
        require(nonempty(key) and SLUG.fullmatch(key), f"无效组件 ID {key}")
        require(key not in paths, f"组件 ID 重复 {key}")
        unknown = item.keys() - REQUIRED - OPTIONAL
        require(not unknown, f"{key} 未知字段 {sorted(unknown)}")
        for field in REQUIRED - {"states"}:
            require(nonempty(item.get(field)), f"{key} 缺少字段 {field}")
        category = item["category"]
        require(category in categories, f"{key} 未登记的分类 {category}")
        if category == "Web":
            require(item.get("group") in groups.values(), f"{key} 无效 Web 分组")
        else:
            require("group" not in item, f"{key} 非 Web 组件不能指定 Web 分组")
        for flag in ("wide", "research"):
            require(isinstance(item.get(flag, False), bool), f"{key} 的 {flag} 必须为布尔值")
        states = item.get("states")
        require(isinstance(states, list) and states and all(map(nonempty, states)),
                f"{key} 需要非空状态列表")
        require(len(states) == len(set(states)), f"{key} 状态重复")
        paths[key] = Path("components", categories[category], key + ".html")
    return paths


def render_catalog(template, registry, css, version):
    paths = validate_registry(registry)
    sources = {path.relative_to(ROOT) for path in (ROOT / "components").rglob("*.html")}
    expected = set(paths.values())
    require(expected == sources,
            f"缺少片段 {sorted(map(str, expected - sources))}，未登记片段 {sorted(map(str, sources - expected))}")
    checker = ClassCheck(css)
    cards, components = [], []
    for item in registry["components"]:
        key = item["id"]
        snippet = read(paths[key]).strip()
        checker.feed(snippet)
        checker.close()
        checker.reset()
        flags = {"web": item["category"] == "Web", "wide": item.get("wide"), "research": item.get("research")}
        attrs = "".join(f" data-{flag}" for flag, active in flags.items() if active)
        cards.append(f'<article data-id="{key}"{attrs}>\n<div class="sample">\n{snippet}\n</div>\n</article>')
        components.append({**item, "html": embed_images(snippet)})

    # Metadata is JSON data, never executable JavaScript. A label may contain a literal </script>.
    config = json.dumps(registry, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    slots = {"registry": config, "version": version, "components": "\n\n".join(cards)}
    for name in slots:
        require(template.count("{{" + name + "}}") == 1, f"模板需要且仅需一个 {name} 插槽")
    html = re.sub(r"\{\{(registry|version|components)\}\}", lambda m: slots[m[1]], template)
    return html, components


def image_data(path):
    file = (ROOT / path).resolve()
    require(file.parent == ROOT / "demo", f"图片应位于 demo/ 目录 {path}")
    mime = IMAGES[file.suffix[1:].lower()]
    encoded = base64.b64encode(file.read_bytes()).decode("ascii")
    return f"data:image/{mime};base64,{encoded}"


def embed_images(html):
    # 预览和组件片段使用相同的图片，保留下载、导航等普通链接。
    def inline_image(match):
        return re.sub(r"""((?:src|href)=["'])(?:\./)?(demo/[\w.-]+\.(?:svg|webp|jpe?g|png))(["'])""",
                      lambda m: m[1] + image_data(m[2]) + m[3], match[0])

    return re.sub(r"<(?:img|link)\b[^>]*>", inline_image, html)


def standalone(html, files):
    html = embed_images(html)
    for path in STYLES:
        css = re.sub(r"""url\(\s*["']?([\w./-]+\.(?:svg|webp|jpe?g|png))["']?\s*\)""",
                     lambda m: 'url("' + image_data(Path(path).parent / m[1]) + '")', files[path])
        tag = rf"""<link\b[^>]*\bhref=["'](?:\./)?{re.escape(path)}["'][^>]*>"""
        html, count = re.subn(tag, lambda _: f"<style>\n{css}</style>", html)
        require(count == 1, f"需要且仅需一次样式引用 {path}")
    scripts = []
    for path in SCRIPTS:
        tag = rf"""[ \t]*<script\b[^>]*\bsrc=["'](?:\./)?{re.escape(path)}["'][^>]*>\s*</script>\n?"""
        html, count = re.subn(tag, "", html)
        require(count == 1, f"需要且仅需一次脚本引用 {path}")
        source = files[path].replace("</script", r"<\/script")
        scripts.append(f"<script>\n{source}</script>")
    require(html.count("</body>") == 1, "预览页需要 </body>")
    return html.replace("</body>", "\n".join(scripts) + "\n</body>")


class TranslationCheck(HTMLParser):
    """Require an English equivalent for authored copy, including SVG chart inputs."""

    def __init__(self, dictionary, source):
        super().__init__()
        self.dictionary = dictionary
        self.source = source

    def handle_data(self, value):
        if isinstance(value, dict):
            for field in value.values():
                self.handle_data(field)
        elif isinstance(value, list):
            for field in value:
                self.handle_data(field)
        elif isinstance(value, str) and re.search(r"[一-鿿]", value):
            require(value.strip() in self.dictionary, f"{self.source} 缺少英译 {value.strip()}")

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            self.handle_data(json.loads(value) if name == "data-series" else value)


def english_catalog(template, registry, components):
    data = {scope: json.loads(read(f"locales/en/{scope}.json"))
            for scope in ("common", "web", "charts", "shell", "metadata")}
    for scope, dictionary in data.items():
        if scope != "metadata":
            require(all(nonempty(v) for v in dictionary.values()), f"{scope} 英译不可为空")
    checker = TranslationCheck(data["shell"], "shell")
    checker.feed(template)
    checker.close()
    for label in [*registry["categories"], *registry["webGroups"].values()]:
        checker.handle_data(label)
    require(data["metadata"].keys() == {c["id"] for c in components}, "英文元数据与组件 ID 不一致")
    for item in components:
        key = item["id"]
        meta = data["metadata"][key]
        states = meta.get("states")
        require(nonempty(meta.get("usage")) and isinstance(states, list)
                and len(states) == len(item["states"]) and all(map(nonempty, states)),
                f"{key} 的英文用法或状态缺失")
        scope = {"Web": "web", "图表": "charts", "金融": "charts"}.get(item["category"], "common")
        check = TranslationCheck(data[scope], key)
        check.feed(item["html"])
        check.close()
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")


def build():
    version = json.loads(read("package.json"))["version"]
    registry = json.loads(read("components/registry.json"))
    files = {path: read(path) for path in STYLES + SCRIPTS}
    template = read("demo/index.template.html")
    html, components = render_catalog(template, registry, files["styles/components.css"], version)
    require(template.count("{{english}}") == 1, "模板需要且仅需一个 english 插槽")
    html = html.replace("{{english}}", english_catalog(template, registry, components), 1)
    preview = standalone(html, files)
    kit = {
        "version": version,
        "guidelines": {path: read(path) for path in ("AGENTS.md", "DESIGN.md")},
        "tokens": parse_tokens(files["styles/tokens.css"]),
        "components": components,
        "styles": {Path(p).name: files[p] for p in STYLES if p.startswith("styles/")},
        "javascript": files["styles/behaviors.js"],
    }
    return {
        "index.html": html,
        "tokens.json": json.dumps(export_tokens(kit["tokens"]), ensure_ascii=False, indent=2) + "\n",
        "ui.json": json.dumps(kit, ensure_ascii=False, indent=2) + "\n",
        "preview.html": preview,
        "preview.en.html": preview.replace('<html lang="zh-CN"', '<html lang="en"', 1)
                                  .replace("<title>AI UI Guidelines · 组件库</title>",
                                           "<title>AI UI Guidelines · Components</title>", 1),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="仅检查生成文件是否最新")
    check = parser.parse_args().check
    try:
        for path, content in build().items():
            result = ROOT / path
            if check:
                require(result.is_file() and read(path) == content, f"请运行 python3 scripts/build.py 更新 {path}")
            else:
                result.write_bytes(content.encode("utf-8"))
            print(f"{path} {'已验证' if check else '已生成'}")
    except (ValueError, OSError) as error:
        raise SystemExit(str(error))
