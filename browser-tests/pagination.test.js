import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

test(
  "Pagination modular CSS supports themes, density, RTL, focus and narrow layouts without base/button CSS",
  { timeout: 60000 },
  async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      const requested = [];
      await page.route("https://pagination.test/**", async (route) => {
        const file = new URL(route.request().url()).pathname.slice(1);
        assert.ok(["tokens.css", "components/pagination.css"].includes(file), file);
        requested.push(file);
        await route.fulfill({
          contentType: "text/css",
          body: await readFile(
            new URL(`../packages/ui-theme/styles/${file}`, import.meta.url),
            "utf8",
          ),
        });
      });
      await page.setContent(`<link rel="stylesheet" href="https://pagination.test/tokens.css">
      <link rel="stylesheet" href="https://pagination.test/components/pagination.css">
      <nav class="wm-pagination" aria-label="Modular pages">
        <button type="button" class="wm-pagination-button" aria-label="Previous page">
          <svg class="wm-pagination-icon" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16"><path d="m10 3-5 5 5 5" fill="none" stroke="currentColor"/></svg>
        </button>
        ${[1, 4, 5, 6, 7, 8, 20].map((n) => `<button type="button" class="wm-pagination-button" aria-label="Page ${n}" ${n === 6 ? 'aria-current="page"' : ""}>${n}</button>`).join("")}
        <button type="button" class="wm-pagination-button" aria-label="Next page">Next</button>
      </nav>`);
      const nav = page.getByRole("navigation");
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector(".wm-pagination")).display === "flex",
      );
      for (const theme of ["light", "dark"]) {
        for (const dir of ["ltr", "rtl"]) {
          for (const [density, height] of [
            ["default", 44],
            ["compact", 36],
            ["comfortable", 48],
          ]) {
            await page.locator("html").evaluate(
              (node, settings) => {
                node.dataset.theme = settings.theme;
                node.dir = settings.dir;
                node.dataset.density = settings.density;
              },
              { theme, dir, density },
            );
            for (const width of [1280, 320]) {
              await page.setViewportSize({ width, height: 900 });
              assert.equal(
                await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
                true,
              );
              assert.equal(
                await nav
                  .getByRole("button", { name: "Page 6", exact: true })
                  .evaluate((node) => node.getBoundingClientRect().height),
                height,
              );
              const icon = nav.locator("svg");
              assert.equal(
                await icon.evaluate((node) => getComputedStyle(node).transform === "none"),
                dir === "ltr",
              );
              const buttons = await nav.locator("button").allTextContents();
              assert.deepEqual(buttons.slice(1, -1), ["1", "4", "5", "6", "7", "8", "20"]);
            }
          }
        }
      }
      await page.keyboard.press("Tab");
      const previous = nav.getByRole("button", { name: "Previous page" });
      assert.equal(await previous.evaluate((node) => node === document.activeElement), true);
      assert.equal(await previous.evaluate((node) => getComputedStyle(node).outlineStyle), "solid");
      await page.emulateMedia({ forcedColors: "active" });
      assert.equal(await previous.evaluate((node) => getComputedStyle(node).outlineStyle), "solid");
      assert.deepEqual(requested.sort(), ["components/pagination.css", "tokens.css"]);
    } finally {
      await browser.close();
    }
  },
);

test(
  "Pagination React showcase preserves native keyboard focus and application-owned filtering resets",
  { timeout: 60000 },
  async () => {
    const cacheDir = await mkdtemp(join(tmpdir(), "wm-pagination-vite-"));
    let server, browser;
    try {
      server = await createServer({
        cacheDir,
        configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
        server: { host: "127.0.0.1", port: 0, open: false },
      });
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      await page.goto(`${base}pagination.html#react-pagination`);
      const nav = page.getByRole("navigation", { name: "Example document pages" });
      await nav.waitFor();
      const seven = nav.getByRole("button", { name: "Page 7", exact: true });
      await seven.focus();
      await page.keyboard.press("Enter");
      const currentSeven = nav.getByRole("button", { name: "Page 7, current page", exact: true });
      assert.equal(await currentSeven.getAttribute("aria-current"), "page");
      assert.equal(await currentSeven.evaluate((node) => node === document.activeElement), true);
      await page.keyboard.press("Space");
      await page.getByRole("status").filter({ hasText: "Selected page: 7" }).waitFor();
      await page.locator("main").evaluate((node) => {
        node.dir = "rtl";
      });
      assert.equal(
        await nav
          .locator("svg")
          .first()
          .evaluate((node) => getComputedStyle(node).transform !== "none"),
        true,
      );
      await page.setViewportSize({ width: 320, height: 900 });
      assert.equal(await nav.evaluate((node) => node.scrollWidth <= node.clientWidth), true);
      await page.goto(`${base}recipes.html#pagination`);
      const recipe = page.getByRole("region", { name: "Paginated document library" });
      const next = recipe.getByRole("button", { name: "Next document page" });
      await next.focus();
      await page.keyboard.press("Space");
      await recipe.getByRole("status").filter({ hasText: "Page 2 of 2" }).waitFor();
      assert.equal(await next.isDisabled(), true);
      assert.equal(
        await recipe.getByText("Keyboard shortcuts reference", { exact: true }).count(),
        1,
      );
      const search = recipe.getByRole("searchbox", { name: "Search paginated documents" });
      await search.fill("Getting");
      await recipe.getByRole("status").filter({ hasText: "Page 1 of 1" }).waitFor();
      assert.equal(
        await recipe.getByRole("button", { name: "Previous document page" }).isDisabled(),
        true,
      );
      await search.fill("no matching record");
      await recipe.getByRole("status").filter({ hasText: "No matching documents." }).waitFor();
      assert.equal(await recipe.getByRole("navigation").count(), 0);
      assert.equal(await search.evaluate((node) => node === document.activeElement), true);
      await search.fill("");
      await recipe.getByRole("status").filter({ hasText: "Page 1 of 2" }).waitFor();
      if (process.env.WM_PAGINATION_SCREENSHOTS) {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.locator("#pagination").screenshot({
          path: join(process.env.WM_PAGINATION_SCREENSHOTS, "pagination-after.png"),
        });
        await page.goto(`${base}pagination.html#react-pagination`);
        await nav.waitFor();
        await page.locator("html").evaluate((node) => {
          node.dataset.theme = "dark";
        });
        await page.locator('[data-reference-example="PaginationExample"]').screenshot({
          path: join(process.env.WM_PAGINATION_SCREENSHOTS, "pagination-context-dark.png"),
        });
      }
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await server?.close();
      await rm(cacheDir, { recursive: true, force: true });
    }
  },
);
