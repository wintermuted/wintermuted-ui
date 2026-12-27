import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { designTokenFiles } from "./export-design-tokens.mjs";

const theme = new URL("../packages/ui-theme/", import.meta.url);
const css = readFileSync(new URL("styles/tokens.css", theme), "utf8");
const metadata = (value) => value.$extensions["io.github.wintermuted"];
const documents = (source) =>
  new Map([...designTokenFiles(source)].map(([name, value]) => [name, JSON.parse(value)]));

test("published token files are reproducible from CSS and exposed without changing the CSS-only root", () => {
  const files = designTokenFiles(css);
  const manifest = JSON.parse(readFileSync(new URL("package.json", theme), "utf8"));
  assert.deepEqual(readdirSync(new URL("tokens/", theme)).sort(), [...files.keys()].sort());
  for (const [name, content] of files) {
    assert.equal(
      readFileSync(new URL(`tokens/${name}`, theme), "utf8").replace(/\r\n/g, "\n"),
      content,
      `${name} is stale; run npm run tokens:export`,
    );
    assert.equal(manifest.exports[`./tokens/${name}`], `./tokens/${name}`);
  }
  assert.ok(manifest.files.includes("tokens/*.tokens.json"));
  assert.equal(manifest.exports["."], "./index.js");
  assert.equal(readFileSync(new URL("index.js", theme), "utf8").trim(), 'import "./index.css";');
});

test("LF and CRLF CSS produce identical token files including multiline metadata", () => {
  const lf = css.replace(/\r\n?/g, "\n");
  const expected = designTokenFiles(lf);
  const actual = designTokenFiles(lf.replace(/\n/g, "\r\n"));
  for (const [name, content] of expected) {
    assert.ok(actual.get(name) === content, `${name} varies with CSS line endings`);
  }
});

test("light and dark are complete snapshots with inherited values, structured colors and original CSS names", () => {
  const files = documents(css);
  const light = files.get("light.tokens.json");
  const dark = files.get("dark.tokens.json");
  assert.deepEqual(Object.keys(light.wm).sort(), Object.keys(dark.wm).sort());
  assert.deepEqual(dark.wm["space-1"], light.wm["space-1"]);
  assert.deepEqual(light.wm["color-bg"].$value, {
    colorSpace: "srgb",
    components: [1, 1, 1],
    alpha: 1,
  });
  assert.deepEqual(dark.wm["color-bg"].$value.components, [20 / 255, 20 / 255, 20 / 255]);
  assert.equal(light.wm["color-surface"].$value.alpha, 0.86);
  assert.equal(dark.wm["color-surface"].$value.alpha, 0.88);
  assert.equal(light.wm["dialog-backdrop"].$value.alpha, 0.55);
  for (const document of [light, dark]) {
    for (const [name, token] of Object.entries(document.wm)) {
      assert.equal(metadata(token).cssProperty, `--wm-${name}`);
      assert.ok(css.replace(/\r\n?/g, "\n").includes(metadata(token).cssValue), name);
      assert.ok(token.$type && token.$value !== undefined, name);
    }
  }
});

test("dimensions retain rem/px, font stacks retain order, and shadows are DTCG composites", () => {
  const { wm } = documents(css).get("light.tokens.json");
  assert.deepEqual(wm["space-1"].$value, { value: 0.25, unit: "rem" });
  assert.deepEqual(wm["radius-base"].$value, { value: 8, unit: "px" });
  assert.equal(wm["font-sans"].$type, "fontFamily");
  assert.deepEqual(wm["font-sans"].$value, [
    "Inter",
    "Sohne",
    "Söhne",
    "system-ui",
    "-apple-system",
    "Segoe UI",
    "helvetica",
    "arial",
    "sans-serif",
  ]);
  assert.equal(wm["font-heading"], undefined);
  assert.equal(
    metadata(documents(css).get("light.tokens.json")).cssResets["--wm-font-heading"],
    "initial",
  );
  assert.deepEqual(wm["font-mono"].$value, [
    "SF Mono",
    "Fira Code",
    "Cascadia Code",
    "menlo",
    "monospace",
  ]);
  assert.equal(wm["layer-popup"].$type, "number");
  assert.equal(wm["layer-popup"].$value, 20);
  assert.equal(wm["shadow-soft"].$type, "shadow");
  assert.deepEqual(wm["shadow-soft"].$value, {
    color: { colorSpace: "srgb", components: [13 / 255, 13 / 255, 13 / 255], alpha: 0.28 },
    offsetX: { value: 0, unit: "px" },
    offsetY: { value: 18, unit: "px" },
    blur: { value: 40, unit: "px" },
    spread: { value: -30, unit: "px" },
  });
});

test("density remains independent of appearance and default resets are explicit, not fabricated tokens", () => {
  const files = documents(css);
  for (const density of ["compact", "comfortable", "default"]) {
    const document = files.get(`density-${density}.tokens.json`);
    assert.equal(metadata(document).density, density);
    assert.equal(metadata(document).appearance, undefined);
    assert.ok(!Object.keys(document.wm).some((name) => name.startsWith("color-")));
    const properties = [
      ...Object.values(document.wm).map((token) => metadata(token).cssProperty),
      ...Object.keys(metadata(document).cssResets),
    ];
    const body = css.split(`[data-density="${density}"] {`)[1].split("}")[0];
    assert.deepEqual(
      properties.sort(),
      [...body.matchAll(/(--wm-[\w-]+):/g)].map(([, name]) => name).sort(),
    );
  }
  const defaults = files.get("density-default.tokens.json");
  assert.deepEqual(defaults.wm["control-height"].$value, { value: 2.75, unit: "rem" });
  assert.equal(defaults.wm["control-padding-block"], undefined);
  assert.equal(metadata(defaults).cssResets["--wm-control-padding-block"], "initial");
  assert.deepEqual(files.get("density-compact.tokens.json").wm["control-height"].$value, {
    value: 2.25,
    unit: "rem",
  });
  assert.deepEqual(files.get("density-comfortable.tokens.json").wm["control-height"].$value, {
    value: 3,
    unit: "rem",
  });
});

test("new declarations and dark overrides flow through without a second value catalog", () => {
  const changed = css
    .replace(":root {", ":root {\n  --wm-space-7: 2rem;")
    .replace('[data-theme="dark"] {', '[data-theme="dark"] {\n  --wm-space-7: 3rem;');
  const files = documents(changed);
  assert.deepEqual(files.get("light.tokens.json").wm["space-7"].$value, { value: 2, unit: "rem" });
  assert.deepEqual(files.get("dark.tokens.json").wm["space-7"].$value, { value: 3, unit: "rem" });
});

test("unsupported CSS, duplicate declarations and invalid typed values fail rather than losing data", () => {
  for (const [source, message] of [
    [`${css}\n[data-theme="sepia"] { --wm-color-bg: #fff; }`, /Unsupported token selector/],
    [css.replace(":root {", ":root { color: red;"), /Unsupported token declarations/],
    [css.replace(":root {", ":root { --wm-space-1: 1rem;"), /Duplicate token/],
    [css.replace("--wm-space-1: 0.25rem", "--wm-space-1: calc(1rem / 4)"), /Unsupported dimension/],
    [css.replace("--wm-space-1: 0.25rem", "--wm-space-1: initial"), /Unsupported reset/],
    [css.replace("rgb(255 255 255 / 86%)", "rgb(256 255 255 / 86%)"), /Invalid color/],
    [css.replace("rgb(255 255 255 / 86%)", "rgb(255 255 255 / 101%)"), /Invalid color/],
    [css.replace('[data-theme="dark"]', '[data-theme="light"]'), /Unsupported token selector/],
    [css.replace(/\[data-theme="dark"\]\s*\{[^}]*\}/, ""), /Missing token rule/],
    [
      css.replace(/:root\s*\{[^}]*\}/, "") + css.match(/:root\s*\{[^}]*\}/)[0],
      /Base tokens must precede/,
    ],
  ])
    assert.throws(() => designTokenFiles(source), message);
});
