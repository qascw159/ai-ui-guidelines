"""Check DTCG token values against the CSS source without running the catalog."""
import json
import unittest

from scripts import build
from scripts.design_tokens import export_tokens


class DesignTokensTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.groups = build.parse_tokens(build.read("styles/tokens.css"))
        cls.tokens = export_tokens(cls.groups)

    def test_every_css_variable_has_a_typed_json_value(self):
        self.assertEqual(set(self.tokens), {"light", "dark", "shared"})
        self.assertEqual(json.loads(json.dumps(self.tokens, allow_nan=False)), self.tokens)
        for group, variables in self.groups.items():
            exported = self.tokens[group]
            self.assertEqual(set(exported), {key.removeprefix("--ui-") for key in variables})
            for name, token in exported.items():
                with self.subTest(group=group, name=name):
                    self.assertIn(token["$type"], ("dimension", "color", "fontFamily", "shadow"))
                    self.assertIn("$value", token)

    def test_srgb_round_trip(self):
        for group, variables in self.groups.items():
            for name, css in variables.items():
                if not css.startswith("#"):
                    continue
                with self.subTest(group=group, name=name):
                    token = self.tokens[group][name.removeprefix("--ui-")]
                    self.assertEqual(token["$type"], "color")
                    color = token["$value"]
                    self.assertEqual(color["colorSpace"], "srgb")
                    digits = css[1:].lower()
                    if len(digits) <= 4:
                        digits = "".join(c * 2 for c in digits)
                    rgb = bytes.fromhex(digits[:6])
                    self.assertEqual(color["hex"], "#" + rgb.hex())
                    self.assertEqual(color["alpha"], int(digits[6:] or "ff", 16) / 255)
                    self.assertEqual(color["components"], [c / 255 for c in rgb])

    def test_dimensions_preserve_relative_and_absolute_units(self):
        shared = self.tokens["shared"]
        for key, value, unit in (("text-base", 1.0625, "rem"), ("text-sm", .875, "rem"),
                                 ("space-4", 16, "px"), ("radius-sm", 8, "px"), ("target", 44, "px")):
            with self.subTest(key=key):
                self.assertEqual(shared[key], {"$type": "dimension", "$value": {"value": value, "unit": unit}})

    def test_shadow_layers_preserve_order_and_alpha(self):
        for theme, layers in (("light", [(2, 8, 21), (1, 3, 20)]), ("dark", [(2, 8, 85)])):
            with self.subTest(theme=theme):
                token = self.tokens[theme]["shadow"]
                self.assertEqual(token["$type"], "shadow")
                self.assertEqual(token["$value"], [{
                    "color": {"colorSpace": "srgb", "components": [0, 0, 0], "hex": "#000000",
                              "alpha": alpha / 255},
                    "offsetX": {"value": 0, "unit": "px"},
                    "offsetY": {"value": y, "unit": "px"},
                    "blur": {"value": blur, "unit": "px"},
                    "spread": {"value": 0, "unit": "px"},
                } for y, blur, alpha in layers])

    def test_ordered_font_fallbacks(self):
        self.assertEqual(self.tokens["shared"]["font"], {
            "$type": "fontFamily",
            "$value": ["-apple-system", "BlinkMacSystemFont", "Helvetica Neue", "PingFang SC",
                       "Segoe UI", "Arial", "Noto Sans CJK SC", "sans-serif"],
        })
        custom = export_tokens({"shared": {"--ui-font": "'Smith, Regular', sans-serif"}})
        self.assertEqual(custom["shared"]["font"]["$value"], ["Smith, Regular", "sans-serif"])

    def test_short_hex_and_explicit_shadow_spread(self):
        custom = export_tokens({"light": {"--ui-shadow": "inset 0 1px 2px -.25rem #AbC"}})
        layer, = custom["light"]["shadow"]["$value"]
        self.assertEqual(layer["color"]["hex"], "#aabbcc")
        self.assertEqual(layer["color"]["alpha"], 1)
        self.assertTrue(layer["inset"])
        self.assertEqual(layer["spread"], {"value": -.25, "unit": "rem"})

    def test_unsupported_values_report_the_source_variable(self):
        for name, value in (("primary", "#abcde"), ("target", "3em"), ("font", '"unfinished'),
                            ("shadow", "0 1px -2px #000"), ("shadow", "0 #000")):
            with self.subTest(name=name, value=value), self.assertRaisesRegex(ValueError, f"shared.--ui-{name}"):
                export_tokens({"shared": {"--ui-" + name: value}})
