import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { contrastRatio } from "../packages/showcase/src/examples/theme-playground-model.js";
import {
  starterPresets,
  themeDefaults,
} from "../packages/showcase/src/examples/theme-playground-presets.js";

const css = readFileSync(
  new URL("../packages/ui-theme/styles/tokens.css", import.meta.url),
  "utf8",
);
const declarations = (selector) =>
  Object.fromEntries(
    [...css.match(selector)[1].matchAll(/(--wm-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value.trim(),
    ]),
  );
const light = declarations(/:root\s*\{([^}]+)\}/);
const theme = { light, dark: { ...light, ...declarations(/\[data-theme="dark"\]\s*\{([^}]+)\}/) } };
const hex = (value) =>
  value.toLowerCase().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, "#$1$1$2$2$3$3");

const surfaces = [
  "--wm-color-bg",
  "--wm-color-surface-solid",
  "--wm-color-surface-muted",
  "--wm-color-surface-strong",
];
const text = {
  "--wm-color-text": null,
  "--wm-color-text-secondary": null,
  "--wm-color-text-muted": null,
  "--wm-color-accent": "--wm-color-accent-soft",
  "--wm-color-success": "--wm-color-success-soft",
  "--wm-color-warning-text": "--wm-color-warning-soft",
  "--wm-color-danger": "--wm-color-danger-soft",
  "--wm-control-on-text": null,
};

test("palette derivation starts from the theme's own default colors", () => {
  for (const appearance of ["light", "dark"]) {
    for (const [name, value] of Object.entries(themeDefaults[appearance])) {
      assert.equal(hex(value), hex(theme[appearance][name]), `${appearance} ${name}`);
    }
  }
});

test("every palette keeps text, code, syntax and status colors at 4.5:1 on its surfaces", () => {
  const failures = [];
  for (const preset of starterPresets) {
    for (const appearance of ["light", "dark"]) {
      const value = (name) => preset.themes[appearance][name] ?? theme[appearance][name];
      for (const [name, tint] of Object.entries(text)) {
        for (const background of tint ? [...surfaces, tint] : surfaces) {
          const ratio = contrastRatio(value(name), value(background));
          if (!(ratio >= 4.5))
            failures.push(
              `${preset.id} ${appearance} ${name} on ${background}: ${ratio?.toFixed(2)}`,
            );
        }
      }
    }
  }
  assert.deepEqual(failures, []);
});
