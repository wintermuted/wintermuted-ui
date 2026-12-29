import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { chromium } from "playwright";
import { buildMovedSite } from "../scripts/build-moved-site.mjs";
import { axeOptions } from "./helpers/axe.js";
import { pageStructureOptions } from "./helpers/page-structure.js";

// The notices that replace the old GitHub Pages site, served the way Pages serves them: a folder's
// index, a page without .html, and the root 404 page with a 404 status for anything else.
const oldSite = "https://wintermuted.github.io/wintermuted-ui/";
const movedTo = "https://docs.example.test/";
const axeSource = await readFile(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);
const types = { ".html": "text/html", ".svg": "image/svg+xml", ".png": "image/png" };

function notices(t) {
  const root = mkdtempSync(join(tmpdir(), "wm-moved-browser-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const file of [
    "index.html",
    "showcase/index.html",
    "showcase/search.html",
    "showcase/theme-playground.html",
    "storybook/index.html",
    "storybook/iframe.html",
  ]) {
    mkdirSync(dirname(join(root, "old", file)), { recursive: true });
    writeFileSync(join(root, "old", file), "old page");
  }
  const outDir = join(root, "out");
  buildMovedSite({ oldSiteDir: join(root, "old"), outDir, siteUrl: oldSite, movedTo });
  return outDir;
}

async function serve(context, outDir) {
  const elsewhere = [];
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (!url.href.startsWith(oldSite)) {
      elsewhere.push(url.href);
      return route.abort();
    }
    let path = decodeURIComponent(url.pathname.slice(new URL(oldSite).pathname.length));
    if (path === "" || path.endsWith("/")) path += "index.html";
    const file = [path, `${path}.html`]
      .map((candidate) => join(outDir, candidate))
      .find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
    const served = file ?? join(outDir, "404.html");
    await route.fulfill({
      status: file ? 200 : 404,
      contentType: types[served.slice(served.lastIndexOf("."))] ?? "text/plain",
      body: await readFile(served),
    });
  });
  return elsewhere;
}

test("each notice links to the same page at the new address, with its query and fragment, and never goes there itself", async (t) => {
  const outDir = notices(t);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  for (const javaScriptEnabled of [true, false]) {
    const context = await browser.newContext({ javaScriptEnabled });
    try {
      const elsewhere = await serve(context, outDir);
      const page = await context.newPage();
      for (const [path, status, withScript, withoutScript] of [
        ["", 200, movedTo, movedTo],
        [
          "storybook/?path=/story/components-button--primary",
          200,
          `${movedTo}storybook/?path=/story/components-button--primary`,
          `${movedTo}storybook/`,
        ],
        [
          "showcase/theme-playground.html#preset=nord",
          200,
          `${movedTo}showcase/theme-playground#preset=nord`,
          `${movedTo}showcase/theme-playground`,
        ],
        [
          "showcase/search?q=button#results",
          200,
          `${movedTo}showcase/search?q=button#results`,
          `${movedTo}showcase/search`,
        ],
        ["badges/accessibility.json", 404, `${movedTo}showcase/`, `${movedTo}showcase/`],
      ]) {
        const url = `${oldSite}${path}`;
        const response = await page.goto(url);
        assert.equal(response.status(), status, path);
        const link = page.getByRole("link", { name: /at the new address/ });
        await assert.doesNotReject(link.waitFor(), path);
        assert.equal(
          await link.getAttribute("href"),
          javaScriptEnabled ? withScript : withoutScript,
          `${path} with JavaScript ${javaScriptEnabled ? "on" : "off"}`,
        );
        await page.waitForTimeout(1500);
        assert.equal(page.url(), url, `${path} navigated by itself`);
      }
      assert.deepEqual(elsewhere, []);
    } finally {
      await context.close();
    }
  }
});

test("the notice and the 404 notice pass the WCAG 2.2 AA axe policy in light and dark", async (t) => {
  const outDir = notices(t);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      colorScheme: theme,
    });
    try {
      await serve(context, outDir);
      const page = await context.newPage();
      for (const path of ["storybook/?path=/story/components-button--primary", "no-such-page"]) {
        await page.goto(`${oldSite}${path}`);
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
        assert.deepEqual(violations, [], `${path} (${theme}) axe violations`);
      }
    } finally {
      await context.close();
    }
  }
});
