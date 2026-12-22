"""检查两套主题中默认状态的 WCAG 2.2 AA 颜色对比度。"""

import re
from pathlib import Path


TOKENS = Path(__file__).resolve().parents[1] / "styles" / "tokens.css"
CHECKS = [
    (fg, bg, 4.5)
    for bg in ("bg", "surface")
    for fg in ("text", "muted", "primary", "danger", "red", "green")
] + [
    ("on-primary", "primary", 4.5),
    ("on-danger", "danger", 4.5),
    ("primary", "tint", 4.5),
    ("success", "success-bg", 4.5),
    ("danger", "danger-bg", 4.5),
    ("text", "tint", 4.5),
    ("control-border", "surface", 3),
    ("control-border", "bg", 3),
]


def luminance(hex_rgb):
    def linear(channel):
        c = channel / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = map(linear, bytes.fromhex(hex_rgb))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def main():
    css = re.sub(r"/\*.*?\*/", "", TOKENS.read_text(encoding="utf-8"), flags=re.S)
    failures = []
    for theme in ("light", "dark"):
        block = re.search(rf'\[data-theme="{theme}"\]\s*\{{([^}}]*)\}}', css)
        if not block:
            raise SystemExit(f"未找到 {theme} 主题")
        colors = dict(re.findall(r"--ui-([\w-]+)\s*:\s*#([\da-fA-F]{6})\s*;", block[1]))
        for fg, bg, threshold in CHECKS:
            for name in (fg, bg):
                if name not in colors:
                    raise SystemExit(f"{theme} 缺少 --ui-{name} 或其值不是六位十六进制颜色")
            low, high = sorted((luminance(colors[fg]), luminance(colors[bg])))
            ratio = (high + 0.05) / (low + 0.05)
            if ratio < threshold:
                failures.append(f"{theme} --ui-{fg} / --ui-{bg} 对比度 {ratio:.4f} 低于 {threshold}")
    if failures:
        raise SystemExit("\n".join(failures))
    print(f"两套主题均通过，每套检查了 {len(CHECKS)} 组颜色。")


if __name__ == "__main__":
    main()
