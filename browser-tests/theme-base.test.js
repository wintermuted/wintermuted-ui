import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { axeOptions } from "./helpers/axe.js";

const root = new URL("../packages/ui-theme/styles/", import.meta.url);
const tokens = await readFile(new URL("tokens.css", root), "utf8");
const base = await readFile(new URL("base.css", root), "utf8");
const axe = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

const markup = `
  <main>
    <p id="page-text">Body text on the page background.</p>
    <p><button id="unclassed" type="button">Unclassed action</button></p>
    <nav aria-label="Toolbar"><button id="author-styled" type="button">Author-styled action</button></nav>
  </main>`;

test(
  "base styles keep page text measurable and unclassed buttons readable in both themes",
  { timeout: 60000 },
  async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      // Pages that follow the theme contract set color-scheme with data-theme; pages that omit it keep the browser default.
      for (const theme of ["light", "dark"]) {
        for (const colorScheme of ["", theme]) {
          const label = `${theme}, color-scheme ${colorScheme || "unset"}`;
          await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}" style="color-scheme: ${colorScheme || "normal"}">
          <head><title>Theme base</title><style>${tokens}${base}
          nav button { background: transparent; }
          </style></head><body>${markup}</body></html>`);
          await page.addScriptTag({ content: axe });
          const results = await page.evaluate(async (options) => {
            const run = await window.axe.run(document, options);
            const nodes = (list, id) =>
              list
                .filter((rule) => rule.id === id)
                .flatMap((rule) => rule.nodes)
                .map((node) => ({
                  target: node.target.join(" "),
                  ratio: node.any[0]?.data?.contrastRatio,
                  reason: node.any[0]?.data?.messageKey,
                }));
            return {
              violations: run.violations.map((rule) => ({
                id: rule.id,
                targets: rule.nodes.map((node) => node.target.join(" ")),
              })),
              passes: nodes(run.passes, "color-contrast"),
              incomplete: nodes(run.incomplete, "color-contrast"),
            };
          }, axeOptions);
          assert.deepEqual(results.violations, [], `${label} axe violations`);
          assert.deepEqual(
            results.incomplete,
            [],
            `${label} color contrast must pass or fail, not stay incomplete`,
          );
          for (const target of ["#page-text", "#unclassed", "#author-styled"]) {
            const result = results.passes.find((node) => node.target === target);
            assert.ok(
              result && result.ratio >= 4.5,
              `${label} ${target} contrast ${result?.ratio}`,
            );
          }
          assert.deepEqual(
            await page.locator("#author-styled").evaluate((node) => {
              const style = getComputedStyle(node);
              return [style.backgroundColor, style.borderTopLeftRadius];
            }),
            ["rgba(0, 0, 0, 0)", "0px"],
            `${label} application button styles and shape still win`,
          );
        }
      }
    } finally {
      await browser.close();
    }
  },
);
