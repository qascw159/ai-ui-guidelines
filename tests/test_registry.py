"""Validation and extension tests for the source registry. No browser required."""
import json
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import build


class RegistryTest(unittest.TestCase):
    def setUp(self):
        self.item = dict(id="filter", name="状态", label="Status", category="Web",
                         usage="按状态筛选", states=["全部"], group="数据管理")
        self.registry = dict(categories={"Web": "web"}, webGroups={"#web/data": "数据管理"},
                             components=[self.item])

    def test_invalid_entries_are_rejected(self):
        for change in ({"id": "../file"}, {"name": ""}, {"category": "未知"}, {"label": None},
                       {"group": "未知"}, {"states": []}, {"states": ["重复", "重复"]},
                       {"research": "true"}, {"wlde": True}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                build.validate_registry({**self.registry, "components": [{**self.item, **change}]})

    def test_duplicate_ids(self):
        self.registry["components"].append(self.item.copy())
        with self.assertRaisesRegex(ValueError, "ID 重复"):
            build.validate_registry(self.registry)

    def test_orphans_and_missing_files(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(build, "ROOT", Path(folder)):
            path = Path(folder, "components/web/unknown.html")
            path.parent.mkdir(parents=True)
            path.write_text("<p>Example</p>", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "filter.html.*unknown.html"):
                build.render_catalog("", self.registry, "", "1.0.0")

    def test_missing_styles(self):
        with self.assertRaisesRegex(ValueError, "ui-missing"):
            build.ClassCheck(".ui-known {}").feed('<p class="ui-missing"></p>')

    def test_documented_component_can_be_registered(self):
        guide = build.read("CONTRIBUTING.md")
        item = json.loads(re.search(r"```json\n(.*?)\n```", guide, re.S)[1])
        snippet = re.search(r"```html\n(.*?)\n```", guide, re.S)[1]
        registry = json.loads(build.read("components/registry.json"))
        registry["components"].append(item)
        source = build.validate_registry(registry)[item["id"]]
        with tempfile.TemporaryDirectory() as folder, patch.object(build, "ROOT", Path(folder)):
            source = Path(folder) / source
            source.parent.mkdir(parents=True)
            source.write_text(snippet, encoding="utf-8")
            single = {**registry, "components": [item]}
            item["usage"] = "Literal </script> text"
            template = '<script type="application/json">{{registry}}</script>{{components}}{{version}}'
            html, entries = build.render_catalog(template, single, ".ui-hint {}", "1.0.0")
            self.assertEqual(html.count("</script>"), 1)
            self.assertIn(f'data-id="{item["id"]}"', html)
            self.assertEqual(entries, [{**item, "html": snippet}])

    def test_local_readme_links_exist(self):
        for path in ("README.md", "README.en.md", "CONTRIBUTING.md", "CHANGELOG.md"):
            for href in re.findall(r"\]\(([^ )]+)\)", build.read(path)):
                if href.startswith(("#", "https://")):
                    continue
                with self.subTest(path=path, link=href):
                    self.assertTrue((build.ROOT / href.split("#")[0]).exists())

    def test_translations_cover_markup_and_chart_inputs(self):
        dictionary = {"标题": "Title", "样本": "Sample"}
        with self.assertRaisesRegex(ValueError, "标题"):
            build.TranslationCheck({}, "demo").feed('<div aria-label="标题"></div>')
        with self.assertRaisesRegex(ValueError, "缺少"):
            build.TranslationCheck(dictionary, "demo").feed(
                """<figure data-series='{"title":"标题","labels":["样本","缺少"]}'></figure>""")
        checker = build.TranslationCheck(dictionary, "demo")
        checker.feed("""<figure data-series='{"title":"标题","labels":["样本",123]}'> 标题 </figure>""")
        checker.close()
