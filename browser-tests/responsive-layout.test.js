import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

test(
  "responsive layout guide demonstrates container-driven flow and keyboard table overflow",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ args: ["--disable-smooth-scrolling"] });
      const context = await browser.newContext();
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const page = await context.newPage();
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      await page.goto(`${base}layout.html`);
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((node, value) => (node.dataset.theme = value), theme);
        for (const width of [1440, 390, 320]) {
          await page.setViewportSize({ width, height: 900 });
          for (const demo of ["wide", "narrow"]) {
            const columns = await page
              .locator(`[data-responsive-demo="${demo}"] .wm-content-grid article`)
              .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().left));
            assert.equal(
              columns[0] === columns[1],
              demo === "narrow" || width <= 390,
              `${theme}/${width}/${demo}`,
            );
            assert.equal(
              await page
                .locator(`[data-responsive-demo="${demo}"]`)
                .evaluate((node) => node.scrollWidth <= node.clientWidth),
              true,
              `${theme}/${width}/${demo} overflow`,
            );
          }
          assert.equal(
            await page
              .locator("#responsive-composition")
              .evaluate((node) => node.getBoundingClientRect().right <= innerWidth),
            true,
            `${theme}/${width} guide containment`,
          );
          const table = page.locator("#responsive-table");
          if (width <= 390) {
            assert.equal(await table.evaluate((node) => node.scrollWidth > node.clientWidth), true);
            await table.focus();
            await table.evaluate((node) => node.scrollTo({ left: 0, behavior: "instant" }));
            assert.equal(
              await table.evaluate((node) => node.scrollLeft),
              0,
              `${theme}/${width} initial table scroll`,
            );
            await page.keyboard.press("ArrowRight");
            await page.waitForFunction(
              () => document.getElementById("responsive-table").scrollLeft > 0,
            );
            assert.notEqual(
              await table.evaluate((node) => getComputedStyle(node).outlineStyle),
              "none",
            );
          }
          if (artifacts && width !== 320) {
            await page.locator("#responsive-examples").screenshot({
              path: join(artifacts, `responsive-examples-${theme}-${width}.png`),
              animations: "disabled",
            });
          }
        }
      }

      // Text enlargement is separate from viewport reflow; neither simulates browser zoom.
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.locator("#responsive-examples").evaluate((node) => (node.style.fontSize = "200%"));
      for (const demo of ["wide", "narrow"]) {
        assert.equal(
          await page
            .locator(`[data-responsive-demo="${demo}"]`)
            .evaluate((node) => node.scrollWidth <= node.clientWidth),
          true,
          `${demo} enlarged text`,
        );
      }

      await page.goto(`${base}filters.html`);
      const toggle = page.getByRole("button", { name: "Open document filters", exact: true });
      const controls = page.locator("#document-filters");
      await page.setViewportSize({ width: 769, height: 900 });
      assert.equal(await toggle.isVisible(), false);
      assert.equal(await controls.isVisible(), true);
      await page.setViewportSize({ width: 768, height: 900 });
      assert.equal(await toggle.isVisible(), true);
      assert.equal(await controls.isVisible(), false);
      await toggle.click();
      assert.equal(await controls.isVisible(), true);
      await page.getByRole("button", { name: "Close document filters", exact: true }).click();
      assert.equal(await toggle.evaluate((node) => node === document.activeElement), true);
      await page.locator("html").evaluate((node) => (node.style.fontSize = "20px"));
      await page.setViewportSize({ width: 769, height: 900 });
      assert.equal(
        await toggle.isVisible(),
        false,
        "rem media queries do not follow the root CSS override",
      );

      await page.goto(`${base}layout-sidebar.html`);
      for (const [width, direction] of [
        [769, "row"],
        [768, "column"],
      ]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(
          await page
            .locator(".docs-main .sidebar-layout")
            .evaluate((node) => getComputedStyle(node).flexDirection),
          direction,
        );
      }
      await page.goto(`${base}layout-app-shell.html`);
      for (const [width, direction] of [
        [769, "row"],
        [768, "column"],
      ]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(
          await page
            .locator(".docs-main .app-header")
            .evaluate((node) => getComputedStyle(node).flexDirection),
          direction,
        );
      }
      await page.goto(`${base}layout-topnav.html`);
      for (const [width, wrap] of [
        [768, "nowrap"],
        [767, "wrap"],
      ]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(
          await page
            .locator(".docs-main .docs-topbar-inner")
            .evaluate((node) => getComputedStyle(node).flexWrap),
          wrap,
        );
      }
      assert.deepEqual(failures, []);
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
