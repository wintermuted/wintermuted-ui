import assert from "node:assert/strict";
import { test } from "node:test";
import { access, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";
import { site } from "../../packages/showcase/src/site.config.mjs";
import { settleAnimations } from "../helpers/animations.js";
import { axeOptions } from "../helpers/axe.js";
import { pageStructureContext, pageStructureOptions } from "../helpers/page-structure.js";
import { externalRequests } from "../helpers/network.js";

// Scanning every page takes minutes on the Vite dev server, so this suite lives outside
// `npm run test:browser` and scans CI's built showcase through `npm run test:showcase-axe`.
const output = new URL("../../dist/packages/showcase/showcase/", import.meta.url);
const axeSource = await readFile(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);
const themes = ["light", "dark"];
// Pages scanned at once in one browser.
const concurrency = 4;

/** Waits until the page has loaded, rendered its diagrams and finished its animations. */
async function settle(page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // Classic diagrams are replaced by an SVG, or by their source and an alert when rendering fails;
  // React diagrams are busy until their SVG is current.
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll(".mermaid")].every((diagram) =>
        diagram.querySelector(":scope > svg, [role=alert]"),
      ) && !document.querySelector('figure[aria-busy="true"]'),
  );
  await settleAnimations(page);
}

test(
  `every registered showcase page passes the WCAG 2.2 AA axe policy in ${themes.join(" and ")}`,
  { timeout: 900000, concurrency },
  async (t) => {
    let server, browser;
    let base = process.env.SHOWCASE_TEST_URL;
    try {
      if (!base) {
        // Serve CI's existing output; this command never builds the showcase.
        await access(new URL("index.html", output)).catch(() => {
          throw new Error(
            "No built showcase in dist/packages/showcase/showcase. Scan CI's output, or set SHOWCASE_TEST_URL to a running showcase such as http://127.0.0.1:4174/showcase/.",
          );
        });
        server = await preview({
          configFile: false,
          base: "/showcase/",
          logLevel: "warn",
          build: { outDir: fileURLToPath(output) },
          preview: { host: "127.0.0.1", port: 0, open: false },
        });
        base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      }
      assert.ok(
        base.endsWith("/"),
        "SHOWCASE_TEST_URL must include the base path and trailing slash",
      );
      browser = await chromium.launch();
      t.diagnostic(
        `Scanning ${site.pages.length} pages in ${themes.join(" and ")} themes at ${base}`,
      );
      const scans = site.pages.flatMap(({ file, layout }) =>
        themes.map((theme) =>
          t.test(`${file} (${theme})`, { timeout: 60000 }, async () => {
            const context = await browser.newContext({
              viewport: { width: 1280, height: 900 },
              colorScheme: theme,
            });
            try {
              await context.route(externalRequests, (route) =>
                route.fulfill({ body: "", contentType: "text/plain" }),
              );
              await context.addInitScript(
                ([key, value]) => localStorage.setItem(key, value),
                [site.themeStorageKey, theme],
              );
              const page = await context.newPage();
              page.setDefaultTimeout(20000);
              await page.goto(new URL(file, base).href);
              if (layout === "standalone") {
                // Standalone previews have no theme runtime; their host page or consumer sets the theme.
                await page
                  .locator("html")
                  .evaluate((root, value) => (root.dataset.theme = value), theme);
              }
              await settle(page);
              assert.equal(
                await page.locator("html").getAttribute("data-theme"),
                theme,
                "document theme",
              );
              await page.addScriptTag({ content: axeSource });
              const violations = await page.evaluate(
                async (passes) => {
                  // axe can't run two scans at once.
                  const found = [];
                  for (const [context, options] of passes)
                    found.push(...(await window.axe.run(context ?? document, options)).violations);
                  return found.map((rule) => ({
                    rule: rule.id,
                    nodes: rule.nodes.map(
                      (node) =>
                        `${node.target.join(" ")}: ${node.failureSummary.split("\n").slice(1).join(" ").trim()}`,
                    ),
                  }));
                },
                [
                  [null, axeOptions],
                  [pageStructureContext, pageStructureOptions],
                ],
              );
              assert.deepEqual(violations, [], `${file} (${theme}) axe violations`);
            } finally {
              await context.close();
            }
          }),
        ),
      );
      await Promise.all(scans);
    } finally {
      await browser?.close();
      if (server)
        await new Promise((resolve, reject) =>
          server.httpServer.close((error) => (error ? reject(error) : resolve())),
        );
    }
  },
);
