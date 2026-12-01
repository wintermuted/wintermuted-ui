import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { designTokenFiles } from "./export-design-tokens.mjs";
import { figmaPilotFiles, pilotTokenFiles } from "./export-figma-pilot.mjs";

const output = new URL("../design/figma/", import.meta.url);
const css = readFileSync(new URL("../packages/ui-theme/styles/tokens.css", import.meta.url), "utf8");
const metadata = value => value.$extensions["io.github.wintermuted"];

test("version-only release preparation does not change checkout-relative pilot assets", t => {
  const root = mkdtempSync(resolve(tmpdir(), "wintermuted-figma-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repository = fileURLToPath(new URL("../", import.meta.url));
  for (const path of [
    "packages/ui-react/src", "packages/ui-react/package.json", "packages/ui-react/README.md",
    "packages/ui-react-select/src", "packages/ui-react-select/package.json", "packages/ui-react-select/README.md",
    "packages/ui-theme/styles", "packages/ui-theme/index.css", "packages/ui-theme/package.json",
    "packages/storybook/src/stories",
  ]) {
    const target = resolve(root, path);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(resolve(repository, path), target, { recursive: true });
  }
  const before = figmaPilotFiles(root);
  for (const workspace of ["ui-theme", "ui-react", "ui-react-select"]) {
    const path = resolve(root, "packages", workspace, "package.json");
    const manifest = JSON.parse(readFileSync(path, "utf8"));
    manifest.version = "999.0.0";
    writeFileSync(path, JSON.stringify(manifest));
  }
  assert.deepEqual(figmaPilotFiles(root), before);
});

test("pilot handoff is reproducible and CI detects stale specifications and import assets", () => {
  const files = figmaPilotFiles();
  assert.deepEqual(readdirSync(new URL("tokens/", output)).sort(),
    [...files.keys()].filter(name => name.startsWith("tokens/")).map(name => name.slice(7)).sort());
  for (const [name, content] of files) {
    assert.equal(readFileSync(new URL(name, output), "utf8").replace(/\r\n/g, "\n"), content,
      `${name} is stale; run npm run figma:export`);
  }
  const spec = JSON.parse(files.get("pilot.spec.json"));
  assert.deepEqual(spec.families["Input/FieldGroup"], ["Input", "FieldGroup"]);
  assert.deepEqual(spec.families.Card, ["Card", "CardHeader", "CardBody", "CardTitle", "CardText", "CardFooter"]);
  assert.match(spec.description, /NOT a native Figma/);
  const button = spec.components.find(component => component.name === "Button");
  assert.deepEqual(button.props.own.find(prop => prop.name === "variant").values,
    ["primary", "secondary", "ghost", "danger", "success", "warning", "link"]);
  assert.deepEqual(button.props.own.find(prop => prop.name === "size").values, ["sm"]);
  const dialog = spec.components.find(component => component.name === "Dialog");
  assert.deepEqual(dialog.props.required.map(prop => prop.name), ["open", "onClose", "title"]);
  assert.ok(dialog.stories.examples.some(story => story.path === "?path=/story/components-dialog--custom-close-action"));
  for (const component of spec.components) {
    assert.ok(!component.source.includes("/blob/main/"));
    assert.ok(component.stories.examples.every(story => story.path.startsWith("?path=/story/")));
    assert.ok(component.accessibility && component.contract);
  }
  for (const sheet of spec.stylesheets) {
    assert.ok(readFileSync(new URL(`../${sheet.source}`, import.meta.url), "utf8"));
  }
});

test("pilot import files preserve canonical token values, independent modes and CSS reset semantics", () => {
  const files = figmaPilotFiles();
  const spec = JSON.parse(files.get("pilot.spec.json"));
  const properties = new Set(spec.stylesheets.flatMap(sheet => sheet.tokens));
  const canonical = designTokenFiles(css);
  for (const file of spec.tokenImports) {
    const name = file.replace("design/figma/", "");
    const document = JSON.parse(files.get(name));
    const original = JSON.parse(canonical.get(name.slice(7)));
    for (const [key, token] of Object.entries(document.wm)) {
      assert.ok(properties.has(metadata(token).cssProperty));
      assert.deepEqual(token, original.wm[key]);
    }
    assert.deepEqual(Object.keys(document.wm), Object.keys(original.wm)
      .filter(key => properties.has(metadata(original.wm[key]).cssProperty)));
  }
  const defaults = JSON.parse(files.get("tokens/density-default.tokens.json"));
  assert.equal(metadata(defaults).cssResets["--wm-button-padding-block"], "initial");
  assert.equal(defaults.wm["button-padding-block"], undefined);
  assert.equal(defaults.wm["control-height"].$value.value, 2.75);
  assert.equal(defaults.wm["table-cell-padding-block"], undefined);
  assert.equal(metadata(defaults).cssResets["--wm-table-cell-padding-block"], undefined);
  assert.equal(metadata(defaults).appearance, undefined);
  assert.equal(JSON.parse(files.get("tokens/light.tokens.json")).wm["layer-tooltip"], undefined);
});

test("source changes flow into subsets without a second value catalog; unknown references fail", () => {
  const changed = css.replace("--wm-space-1: 0.25rem", "--wm-space-1: 0.375rem");
  const document = JSON.parse(pilotTokenFiles(changed, ["--wm-space-1"]).get("tokens/light.tokens.json"));
  assert.deepEqual(document.wm["space-1"].$value, { value: 0.375, unit: "rem" });
  assert.throws(() => pilotTokenFiles(css, ["--wm-unknown"]), /Unknown pilot CSS token/);
});
