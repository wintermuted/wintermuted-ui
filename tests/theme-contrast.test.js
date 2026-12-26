import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// Theme color pairs checked against WCAG 2.2 AA in both themes: 1.4.3 needs 4.5:1 for text and
// 1.4.11 needs 3:1 for the boundary that identifies a control (#160, #163, #165).
const TEXT = 4.5;
const BOUNDARY = 3;

const root = fileURLToPath(new URL("..", import.meta.url));
const tokensCss = readFileSync(join(root, "packages/ui-theme/styles/tokens.css"), "utf8");

function declarations(selector) {
  const block = tokensCss.match(selector);
  assert.ok(block, `tokens.css has no ${selector} block`);
  return Object.fromEntries(
    [...block[1].matchAll(/(--wm-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value.trim(),
    ]),
  );
}

const light = declarations(/:root\s*\{([^}]+)\}/);
const themes = {
  light,
  dark: { ...light, ...declarations(/\[data-theme="dark"\]\s*\{([^}]+)\}/) },
};

function parse(value) {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(value);
  if (hex) {
    const digits =
      hex[1].length === 3 ? [...hex[1]].map((digit) => digit + digit).join("") : hex[1];
    return {
      rgb: [0, 2, 4].map((index) => Number.parseInt(digits.slice(index, index + 2), 16)),
      alpha: 1,
    };
  }
  const rgb = /^rgb\((\d+)\s+(\d+)\s+(\d+)(?:\s*\/\s*([\d.]+)%)?\)$/.exec(value);
  assert.ok(rgb, `Unsupported color syntax: ${value}`);
  return {
    rgb: rgb.slice(1, 4).map(Number),
    alpha: rgb[4] === undefined ? 1 : Number(rgb[4]) / 100,
  };
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

// A translucent surface shows the page beneath it, so it is composited over a named opaque color.
function resolve(theme, name, beneath) {
  const value = themes[theme][name];
  assert.ok(value, `${theme} theme does not define ${name}`);
  const color = parse(value);
  if (color.alpha === 1) return color.rgb;
  assert.ok(beneath, `${name} is translucent; name the color it is composited over`);
  const under = resolve(theme, beneath);
  return color.rgb.map(
    (channel, index) => channel * color.alpha + under[index] * (1 - color.alpha),
  );
}

// The page gradient runs from surface-muted to bg, so translucent surfaces are checked over both.
const surfaces = [
  ["--wm-color-bg"],
  ["--wm-color-surface-solid"],
  ["--wm-color-surface-muted"],
  ["--wm-color-surface-strong"],
  ["--wm-color-surface", "--wm-color-bg"],
  ["--wm-color-surface", "--wm-color-surface-muted"],
];
const tinted = [
  "--wm-color-accent-soft",
  "--wm-color-success-soft",
  "--wm-color-warning-soft",
  "--wm-color-danger-soft",
];

// Every token the theme uses for text, with the tinted backgrounds it appears on besides the surfaces.
// Neutral text appears inside tinted cards and alerts (stat-card labels, for example).
const textTokens = {
  "--wm-color-text": tinted,
  "--wm-color-text-secondary": tinted,
  "--wm-color-text-muted": tinted,
  "--wm-color-accent": ["--wm-color-accent-soft"],
  "--wm-color-success": ["--wm-color-success-soft"],
  "--wm-color-danger": ["--wm-color-danger-soft"],
  "--wm-color-warning-text": ["--wm-color-warning-soft"],
  "--wm-control-on-text": [],
};

// Input, select and textarea borders sit on the control's own background (bg) and the surface around it.
const boundaryTokens = { "--wm-color-border-strong": [] };

function failures(theme, foregrounds, minimum) {
  const found = [];
  for (const [foreground, extra] of Object.entries(foregrounds)) {
    if (!themes[theme][foreground]) {
      found.push(`${foreground} is not defined`);
      continue;
    }
    for (const [background, beneath] of [...surfaces, ...extra.map((name) => [name])]) {
      const ratio = contrast(resolve(theme, foreground), resolve(theme, background, beneath));
      if (ratio < minimum) {
        const where = beneath ? `${background} over ${beneath}` : background;
        found.push(
          `${foreground} (${themes[theme][foreground]}) on ${where}: ${ratio.toFixed(2)}:1`,
        );
      }
    }
  }
  return found;
}

for (const theme of ["light", "dark"]) {
  test(`${theme} theme text tokens meet ${TEXT}:1 on every surface they are used on`, () => {
    assert.deepEqual(failures(theme, textTokens, TEXT), []);
  });

  test(`${theme} theme control borders meet ${BOUNDARY}:1 against every surface`, () => {
    assert.deepEqual(failures(theme, boundaryTokens, BOUNDARY), []);
  });
}

function sources(directory) {
  return readdirSync(join(root, directory), { recursive: true })
    .filter((name) => /\.(css|html)$/.test(name))
    .map((name) => join(root, directory, name));
}

test("colors kept below 4.5:1 are not used as text in the theme or showcase", () => {
  // Each has a text counterpart that the pair checks above cover. The warning and control
  // fills are darker as light-theme text; faint is only for decoration, such as the
  // .wm-list bullet, which isn't text (#189).
  const fills = {
    "--wm-color-warning": "--wm-color-warning-text",
    "--wm-control-on": "--wm-control-on-text",
    "--wm-color-text-faint": "--wm-color-text-muted",
  };
  const found = [];
  for (const file of [
    "packages/ui-theme/styles",
    "packages/showcase/src/styles",
    "packages/showcase/src/pages",
  ].flatMap(sources)) {
    for (const [, token] of readFileSync(file, "utf8").matchAll(
      /(?<![\w-])color\s*:\s*var\((--wm-[\w-]+)\)/g,
    )) {
      if (fills[token])
        found.push(
          `${relative(root, file).replaceAll("\\", "/")} uses ${token} as text; use ${fills[token]}`,
        );
    }
  }
  assert.deepEqual(found, []);
});

test("slider readouts and tick labels use checked text tokens", () => {
  const slider = readFileSync(join(root, "packages/ui-theme/styles/components/slider.css"), "utf8");
  for (const selector of [".wm-slider-value", ".wm-slider-tick"]) {
    const rule = slider.match(new RegExp(`\\${selector}\\s*\\{([^}]+)\\}`));
    assert.ok(rule, `slider.css has no ${selector} rule`);
    const token = /(?<![\w-])color\s*:\s*var\((--wm-[\w-]+)\)/.exec(rule[1])?.[1];
    assert.ok(
      Object.hasOwn(textTokens, token),
      `${selector} uses ${token}, which is not checked as text`,
    );
  }
});

test("input and textarea placeholders use a checked text token", () => {
  // Placeholder text needs 4.5:1 too, and axe doesn't check it (#189).
  const base = readFileSync(join(root, "packages/ui-theme/styles/base.css"), "utf8");
  const rules = [...base.matchAll(/([^{}]*::placeholder[^{}]*)\{([^}]+)\}/g)];
  assert.ok(rules.length, "base.css has no placeholder rule");
  for (const [, selector, body] of rules) {
    const token = /(?<![\w-])color\s*:\s*var\((--wm-[\w-]+)\)/.exec(body)?.[1];
    assert.ok(
      Object.hasOwn(textTokens, token),
      `${selector.trim().replace(/\s+/g, " ")} uses ${token}, which is not checked as text`,
    );
  }
});

test("unchecked switch tracks are outlined with a checked boundary token", () => {
  // An unchecked switch's fill and thumb are below 3:1 on the light page, so its track border
  // identifies the control (#224).
  const toggle = readFileSync(join(root, "packages/ui-theme/styles/components/toggle.css"), "utf8");
  const rule = toggle.match(/\.wm-toggle-track\s*\{([^}]+)\}/);
  assert.ok(rule, "toggle.css has no .wm-toggle-track rule");
  const token = /(?<![\w-])border(?:-color)?\s*:[^;]*var\((--wm-[\w-]+)\)/.exec(rule[1])?.[1];
  assert.ok(
    Object.hasOwn(boundaryTokens, token),
    `.wm-toggle-track's border uses ${token}, which is not checked as a boundary`,
  );
});
