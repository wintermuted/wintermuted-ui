import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const extension = "io.github.wintermuted";
const themeRoot = new URL("../packages/ui-theme/", import.meta.url);
const selectors = [
  ":root",
  '[data-theme="dark"]',
  '[data-density="compact"]',
  '[data-density="comfortable"]',
  '[data-density="default"]',
];

function readRules(css) {
  css = css.replace(/\r\n?/g, "\n");
  const rules = new Map();
  const remainder = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/([^{}]+)\{([^{}]*)\}/g, (_, selector, body) => {
      selector = selector.trim();
      assert.ok(selectors.includes(selector), `Unsupported token selector: ${selector}`);
      assert.ok(!rules.has(selector), `Duplicate token rule: ${selector}`);
      const declarations = new Map();
      const rest = body.replace(/(--wm-[a-z0-9-]+)\s*:\s*([^;{}]+);/g, (_, name, value) => {
        assert.ok(!declarations.has(name), `Duplicate token: ${selector} ${name}`);
        // The formatter wraps a long value; tokens keep it on one line.
        declarations.set(name, value.trim().replace(/\s+/g, " "));
        return "";
      });
      assert.equal(
        rest.trim(),
        "",
        `Unsupported token declarations in ${selector}: ${rest.trim()}`,
      );
      assert.ok(declarations.size, `Empty token rule: ${selector}`);
      rules.set(selector, declarations);
      return "";
    });
  assert.equal(remainder.trim(), "", `Unsupported token CSS: ${remainder.trim()}`);
  for (const selector of selectors)
    assert.ok(rules.has(selector), `Missing token rule: ${selector}`);
  assert.equal(rules.keys().next().value, ":root", "Base tokens must precede mode overrides");
  return rules;
}

function dimension(value) {
  const match = /^(-?(?:\d+(?:\.\d+)?|\.\d+))(px|rem)$/.exec(value);
  assert.ok(match, `Unsupported dimension: ${value}`);
  const number = Number(match[1]);
  assert.ok(Number.isFinite(number), `Invalid dimension: ${value}`);
  return { value: number, unit: match[2] };
}

function color(value) {
  let channels;
  let alpha = 1;
  if (/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)) {
    const hex =
      value.length === 4 ? [...value.slice(1)].map((char) => char + char).join("") : value.slice(1);
    channels = hex.match(/../g).map((channel) => Number.parseInt(channel, 16));
  } else {
    const match = /^rgb\(([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)(%)?)?\)$/.exec(value);
    assert.ok(match, `Unsupported color: ${value}`);
    channels = match.slice(1, 4).map(Number);
    if (match[4] !== undefined) alpha = Number(match[4]) / (match[5] ? 100 : 1);
  }
  assert.ok(
    channels.every((channel) => Number.isFinite(channel) && channel >= 0 && channel <= 255) &&
      Number.isFinite(alpha) &&
      alpha >= 0 &&
      alpha <= 1,
    `Invalid color: ${value}`,
  );
  return { colorSpace: "srgb", components: channels.map((channel) => channel / 255), alpha };
}

function token(name, value) {
  let type;
  let converted;
  if (name.startsWith("--wm-font-")) {
    type = "fontFamily";
    converted = value.split(",").map((part) => {
      const family = part.trim();
      assert.match(
        family,
        /^(?:"[^"\\]+"|'[^'\\]+'|-?[a-zA-Z][\w -]*)$/,
        `Unsupported font family: ${family}`,
      );
      return family.replace(/^["']|["']$/g, "");
    });
  } else if (name.startsWith("--wm-shadow-")) {
    type = "shadow";
    const match = /^(.+?)\s+(#[\da-f]+|rgb\([^()]+\))$/i.exec(value);
    assert.ok(match, `Unsupported shadow: ${value}`);
    const lengths = match[1].split(/\s+/);
    assert.equal(lengths.length, 4, `Expected four shadow dimensions: ${value}`);
    const [offsetX, offsetY, blur, spread] = lengths.map((length) =>
      dimension(length === "0" ? "0px" : length),
    );
    assert.ok(blur.value >= 0, `Negative shadow blur: ${value}`);
    converted = { color: color(match[2]), offsetX, offsetY, blur, spread };
  } else if (name.startsWith("--wm-layer-")) {
    type = "number";
    assert.match(value, /^-?\d+$/, `Unsupported layer: ${value}`);
    converted = Number(value);
    assert.ok(Number.isSafeInteger(converted), `Invalid layer: ${value}`);
  } else if (
    name.startsWith("--wm-color-") ||
    /^--wm-control-(on|on-text|off|thumb)$/.test(name) ||
    name === "--wm-dialog-backdrop"
  ) {
    type = "color";
    converted = color(value);
  } else {
    type = "dimension";
    converted = dimension(value);
  }
  return {
    $type: type,
    $value: converted,
    $extensions: { [extension]: { cssProperty: name, cssValue: value } },
  };
}

export function designTokenFiles(
  css = readFileSync(new URL("styles/tokens.css", themeRoot), "utf8"),
) {
  const rules = readRules(css);
  const files = new Map();
  const definitions = [
    ["light", [selectors[0]], { appearance: "light" }],
    ["dark", selectors.slice(0, 2), { appearance: "dark" }],
    ...["compact", "comfortable", "default"].map((density) => [
      `density-${density}`,
      [`[data-density="${density}"]`],
      { density },
    ]),
  ];
  for (const [name, selected, mode] of definitions) {
    const declarations = new Map(selected.flatMap((selector) => [...rules.get(selector)]));
    const cssResets = {};
    const tokens = {};
    for (const [property, value] of declarations) {
      if (value === "initial") {
        assert.ok(
          mode.density === "default" || property === "--wm-font-heading",
          `Unsupported reset outside default density: ${property}`,
        );
        cssResets[property] = value;
      } else {
        tokens[property.slice("--wm-".length)] = token(property, value);
      }
    }
    const document = {
      $description:
        "Generated from styles/tokens.css by npm run tokens:export. Do not edit; CSS is authoritative.",
      $extensions: {
        [extension]: { source: "styles/tokens.css", selectors: selected, ...mode, cssResets },
      },
      wm: tokens,
    };
    files.set(`${name}.tokens.json`, `${JSON.stringify(document, null, 2)}\n`);
  }
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length, 2, "Usage: node scripts/export-design-tokens.mjs");
  const files = designTokenFiles();
  const output = new URL("tokens/", themeRoot);
  mkdirSync(output, { recursive: true });
  for (const [name, content] of files) writeFileSync(new URL(name, output), content);
  console.log(`Exported ${files.size} DTCG token files to packages/ui-theme/tokens.`);
}
