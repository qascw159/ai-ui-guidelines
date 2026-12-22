"""Export the CSS subset in styles/tokens.css as DTCG 2025.10 design tokens."""
import re


def _color(css):
    if len(css) not in (4, 5, 7, 9) or not re.fullmatch(r"#[0-9a-fA-F]+", css):
        raise ValueError("expected a hexadecimal color")
    digits = css[1:].lower()
    if len(digits) in (3, 4):
        digits = "".join(c * 2 for c in digits)
    return {
        "colorSpace": "srgb",
        "components": [channel / 255 for channel in bytes.fromhex(digits[:6])],
        "alpha": int(digits[6:] or "ff", 16) / 255,
        "hex": "#" + digits[:6],
    }


def _dimension(css):
    # CSS permits unitless zero. DTCG dimensions always carry a unit.
    if css == "0":
        css = "0px"
    match = re.fullmatch(r"([+-]?(?:[0-9]*\.)?[0-9]+)(px|rem)", css)
    if not match:
        raise ValueError("expected a px or rem dimension")
    number, unit = match.groups()
    return {"value": float(number) if "." in number else int(number), "unit": unit}


def _shadow(layer):
    fields = layer.split()
    inset = "inset" in fields
    if inset:
        fields.remove("inset")
    if not 3 <= len(fields) <= 5:
        raise ValueError("expected two to four shadow lengths followed by a color")
    result = {"color": _color(fields.pop())}
    for key, value in zip(("offsetX", "offsetY", "blur", "spread"), fields + ["0", "0"]):
        result[key] = _dimension(value)
    if result["blur"]["value"] < 0:
        raise ValueError("negative shadow blur")
    if inset:
        result["inset"] = True
    return result


def _font_family(css):
    # Quoted names may contain commas. Reject unsupported escapes instead of losing them.
    family = re.compile(r"""\s*("[^"\\]+"|'[^'\\]+'|[\w -]+)\s*,""")
    names = []
    rest = css + ","
    while rest:
        match = family.match(rest)
        if not match or not match[1].strip():
            raise ValueError("expected a list of font names")
        name = match[1].strip()
        names.append(name[1:-1] if name.startswith(("'", '"')) else name)
        rest = rest[match.end():]
    return names


def _token(name, css):
    if name == "font":
        return {"$type": "fontFamily", "$value": _font_family(css)}
    if name == "shadow" or name.startswith("shadow-"):
        return {"$type": "shadow", "$value": [_shadow(layer) for layer in css.split(",")]}
    if css.startswith("#"):
        return {"$type": "color", "$value": _color(css)}
    return {"$type": "dimension", "$value": _dimension(css)}


def export_tokens(groups):
    """Convert build.parse_tokens() output, reporting the source variable on errors."""
    output = {}
    for group, variables in groups.items():
        output[group] = {}
        for variable, css in variables.items():
            name = variable.removeprefix("--ui-")
            try:
                output[group][name] = _token(name, css)
            except ValueError as error:
                raise ValueError(f"{group}.{variable} ({css}): {error}") from error
    return output
