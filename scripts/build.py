"""从组件预览生成自包含的 ui.json 和 preview.html。仅使用 Python 标准库。"""
import argparse
import base64
import json
import re
import textwrap
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STYLES = ("styles/tokens.css", "styles/components.css", "demo/catalog.css")
SCRIPTS = ("demo/catalog.js", "styles/behaviors.js")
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


def parse_components(html, css):
    checker = ClassCheck(css)
    components = []
    seen = set()
    markers = list(re.finditer(r"<!--\s*(/?)component\b(.*?)-->", html, flags=re.S))
    require(markers and len(markers) % 2 == 0, "组件标记为空或没有配对")
    for start, end in zip(markers[::2], markers[1::2]):
        require(not start[1] and end[1] and not end[2].strip(), "组件标记顺序错误或存在嵌套")
        snippet = html[start.end():end.start()]
        entry = json.loads(start[2])
        require(isinstance(entry, dict), "组件元数据必须是对象")
        for key in ("id", "name", "category", "usage"):
            require(isinstance(entry.get(key), str) and entry[key].strip(), f"缺少组件字段 {key}")
        key = entry["id"]
        require(key not in seen, f"组件 ID 重复 {key}")
        seen.add(key)
        states = entry.get("states")
        require(isinstance(states, list) and states and all(isinstance(s, str) and s.strip() for s in states),
                f"{key} 需要非空状态列表")
        require(len(states) == len(set(states)), f"{key} 状态重复")
        require(snippet.strip(), f"{key} 片段为空")
        checker.feed(snippet)
        checker.close()
        checker.reset()
        entry["html"] = textwrap.dedent(snippet).strip()
        components.append(entry)
    return components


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


def build():
    html = read("index.html")
    files = {path: read(path) for path in STYLES + SCRIPTS}
    kit = {
        "version": json.loads(read("package.json"))["version"],
        "guidelines": {path: read(path) for path in ("AGENTS.md", "DESIGN.md")},
        "tokens": parse_tokens(files["styles/tokens.css"]),
        "components": parse_components(embed_images(html), files["styles/components.css"]),
        "styles": {Path(p).name: files[p] for p in STYLES if p.startswith("styles/")},
        "javascript": files["styles/behaviors.js"],
    }
    return {
        "ui.json": json.dumps(kit, ensure_ascii=False, indent=2) + "\n",
        "preview.html": standalone(html, files),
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
