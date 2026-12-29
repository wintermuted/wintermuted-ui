import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { site } from "../packages/showcase/src/site.config.mjs";
import { renderNotFound, renderPagesRoot } from "../packages/showcase/src/templates/layout.mjs";
import { axeOptions } from "./helpers/axe.js";
import { pageStructureOptions } from "./helpers/page-structure.js";

// scripts/stage-pages.mjs writes these two pages at the deployment root, outside the showcase, so
// the every-page axe gate doesn't reach them.
const axeSource = await readFile(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);
const pages = { "index.html": renderPagesRoot(site), "404.html": renderNotFound(site) };

test("the deployment root and 404 pages pass the WCAG 2.2 AA axe policy in light and dark", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      colorScheme: theme,
    });
    try {
      // The pages' images are decorative and load from the showcase, which isn't served here.
      await context.route("**/*", (route) => route.abort());
      const page = await context.newPage();
      for (const [file, html] of Object.entries(pages)) {
        await page.setContent(html);
        await page.addScriptTag({ content: axeSource });
        const violations = await page.evaluate(
          async (passes) => {
            const found = [];
            for (const options of passes)
              found.push(...(await window.axe.run(document, options)).violations);
            return found.map(
              (rule) => `${rule.id}: ${rule.nodes.map((node) => node.target.join(" ")).join(", ")}`,
            );
          },
          [axeOptions, pageStructureOptions],
        );
        assert.deepEqual(violations, [], `${file} (${theme}) axe violations`);
      }
    } finally {
      await context.close();
    }
  }
});
