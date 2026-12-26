import assert from "node:assert/strict";
import { test } from "node:test";
import { access, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";
import { site } from "../../packages/showcase/src/site.config.mjs";
import { starterPresets } from "../../packages/showcase/src/examples/theme-playground-presets.js";
import { settleAnimations } from "../helpers/animations.js";
import { axeOptions } from "../helpers/axe.js";
import { externalRequests } from "../helpers/network.js";

// The every-page scan covers the default palette. This one scans each other palette in the Theme
// menu on pages that show code, syntax highlighting, tables, form errors and status colors.
const output = new URL("../../dist/packages/showcase/showcase/", import.meta.url);
const axeSource = await readFile(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);
const pages = ["index.html", "code-block.html", "tables.html", "forms.html", "feedback.html"];
const palettes = starterPresets.filter(({ id }) => id !== "original").map(({ id }) => id);
const themes = ["light", "dark"];
// Pages scanned at once in one browser.
const concurrency = 4;

test(
  `every Theme menu palette passes the WCAG 2.2 AA axe policy on ${pages.join(", ")}`,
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
        `Scanning ${palettes.length} palettes on ${pages.length} pages in ${themes.join(" and ")} at ${base}`,
      );
      const scans = palettes.flatMap((palette) =>
        themes.flatMap((theme) =>
          pages.map((file) =>
            t.test(`${palette} ${file} (${theme})`, { timeout: 60000 }, async () => {
              const context = await browser.newContext({
                viewport: { width: 1280, height: 900 },
                colorScheme: theme,
              });
              try {
                await context.route(externalRequests, (route) =>
                  route.fulfill({ body: "", contentType: "text/plain" }),
                );
                await context.addInitScript(
                  ([key, value, id]) => {
                    localStorage.setItem(key, value);
                    localStorage.setItem(`${key}:palette`, id);
                  },
                  [site.themeStorageKey, theme, palette],
                );
                const page = await context.newPage();
                page.setDefaultTimeout(20000);
                await page.goto(new URL(file, base).href);
                await page.waitForLoadState("networkidle");
                await page.evaluate(() => document.fonts.ready.then(() => undefined));
                await settleAnimations(page);
                const root = page.locator("html");
                assert.equal(await root.getAttribute("data-theme"), theme, "document theme");
                assert.equal(await root.getAttribute("data-site-palette"), palette, "palette");
                await page.addScriptTag({ content: axeSource });
                const violations = await page.evaluate(
                  async (options) =>
                    (await window.axe.run(document, options)).violations.map((rule) => ({
                      rule: rule.id,
                      nodes: rule.nodes.map(
                        (node) =>
                          `${node.target.join(" ")}: ${node.failureSummary.split("\n").slice(1).join(" ").trim()}`,
                      ),
                    })),
                  axeOptions,
                );
                assert.deepEqual(violations, [], `${palette} ${file} (${theme}) axe violations`);
              } finally {
                await context.close();
              }
            }),
          ),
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
