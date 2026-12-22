// Test the tarball as a consumer, outside the source tree and without a registry.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = path => readFileSync(join(root, path), "utf8");
const { name, version } = JSON.parse(source("package.json"));
const work = mkdtempSync(join(tmpdir(), "ai-ui-package-"));

function npm(cwd, ...args) {
  const options = { cwd, stdio: "inherit" };
  args.push("--ignore-scripts", "--offline", "--loglevel=error", "--cache", join(work, "cache"));
  if (process.env.npm_execpath) {
    return execFileSync(process.execPath, [process.env.npm_execpath, ...args], options);
  }
  return execFileSync("npm", args, options);
}

try {
  npm(root, "pack", "--pack-destination", work);
  const archives = readdirSync(work).filter(file => file.endsWith(".tgz"));
  assert.equal(archives.length, 1);
  writeFileSync(join(work, "package.json"), '{"private":true}\n');
  npm(work, "install", "--no-audit", "--no-fund", "./" + archives[0]);

  // Resolve against the temporary install so package self-references cannot mask missing files.
  const require = createRequire(join(work, "consumer.cjs"));
  const installed = require(name + "/package.json");
  const dir = dirname(require.resolve(name + "/package.json"));
  assert.equal(installed.version, version);
  assert.equal(installed.exports["."].types, installed.types);
  assert.equal(readFileSync(join(dir, installed.types), "utf8"), source(installed.types));

  const kit = require(name + "/ui.json");
  const registry = require(name + "/components/registry.json");
  assert.deepEqual(kit.components.map(({ html, ...meta }) => meta), registry.components);
  const portable = require(name + "/tokens.json");
  assert.equal(portable.shared["space-4"].$value.value, 16);
  assert.equal(portable.light.primary.$type, "color");
  const descriptions = require(name + "/locales/en/metadata.json");
  assert.deepEqual(Object.keys(descriptions).sort(), kit.components.map(item => item.id).sort());
  const api = require(name);
  assert.equal(kit.version, version);
  for (const key of ["components", "tokens", "styles"]) assert.deepEqual(api[key], kit[key]);
  assert.ok(kit.components.length > 0);
  for (const component of kit.components) assert.deepEqual(api.getComponent(component.id), component);
  assert.equal(api.getComponent(""), undefined);

  // Exercise named ESM imports from the package root, including any conditional exports.
  writeFileSync(join(work, "consumer.mjs"), `
    import assert from "node:assert/strict";
    import { createRequire } from "node:module";
    import { components, getComponent, styles, tokens } from ${JSON.stringify(name)};
    const cjs = createRequire(import.meta.url)(${JSON.stringify(name)});
    for (const [key, value] of Object.entries({ components, styles, tokens })) {
      assert.deepEqual(value, cjs[key]);
    }
    assert.deepEqual(getComponent(components[0].id), components[0]);
  `);
  execFileSync(process.execPath, ["consumer.mjs"], { cwd: work, stdio: "inherit" });

  const files = ["ui.json", "tokens.json", "locales/en/metadata.json", "preview.html", "preview.en.html", "AGENTS.md", "DESIGN.md", "llms.txt",
    "README.md", "README.en.md", "CHANGELOG.md", "CONTRIBUTING.md", "components/registry.json", "styles/behaviors.js", "styles/tokens.css", "styles/components.css"];
  for (const path of files) {
    const body = readFileSync(require.resolve(name + "/" + path), "utf8");
    assert.ok(body.trim() && body === source(path), `Missing or stale file: ${path}`);
  }
  for (const css of ["tokens.css", "components.css"]) {
    assert.equal(kit.styles[css], source("styles/" + css));
  }
  assert.equal(kit.javascript, source("styles/behaviors.js"));
  console.log(`${name}@${version} passed offline npm install, ESM, CommonJS and file checks (${kit.components.length} components).`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
