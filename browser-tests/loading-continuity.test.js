import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { settleAnimations } from "./helpers/animations.js";
import { axeOptions } from "./helpers/axe.js";
import { externalRequests } from "./helpers/network.js";

test(
  "Skeleton stays visible with reduced motion and refresh/retry retain useful content",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
      const axeSource = await readFile(
        new URL("../node_modules/axe-core/axe.min.js", import.meta.url),
        "utf8",
      );
      for (const theme of ["light", "dark"]) {
        for (const width of [390, 1280]) {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            reducedMotion: "reduce",
          });
          const page = await context.newPage(),
            errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          await page.route(externalRequests, (route) =>
            route.fulfill({ body: "", contentType: "text/plain" }),
          );
          await page.goto(`${origin}/showcase/loading-continuity.html`);
          await page.locator("html").evaluate((node, value) => (node.dataset.theme = value), theme);
          const example = page.getByRole("region", { name: "Loading continuity example" });
          const skeleton = example.locator(".wm-skeleton");
          await skeleton.waitFor();
          const dimensions = await skeleton.evaluate((node) => {
            const style = getComputedStyle(node),
              rect = node.getBoundingClientRect();
            return {
              animation: style.animationName,
              height: rect.height,
              width: rect.width,
              parentWidth: node.parentElement.getBoundingClientRect().width,
              background: style.backgroundColor,
              opacity: style.opacity,
            };
          });
          assert.equal(dimensions.animation, "none");
          assert.equal(dimensions.opacity, "1");
          assert.equal(dimensions.height, 128);
          assert.equal(dimensions.width, dimensions.parentWidth);
          assert.ok(dimensions.width > 0);
          assert.notEqual(dimensions.background, "rgba(0, 0, 0, 0)");
          assert.equal(await skeleton.getAttribute("aria-hidden"), "true");
          assert.equal(await example.getByRole("status").count(), 1);
          assert.equal(await example.getByRole("alert").count(), 0);
          await page.emulateMedia({ reducedMotion: "no-preference" });
          assert.equal(
            await skeleton.evaluate((node) => getComputedStyle(node).animationName),
            "wm-skeleton-pulse",
          );
          await page.emulateMedia({ reducedMotion: "reduce" });
          const circle = page.locator(".wm-skeleton-circle");
          assert.equal(await circle.evaluate((node) => getComputedStyle(node).borderRadius), "50%");
          const overflow = await page.evaluate(() =>
            [...document.querySelectorAll("body *")]
              .filter((node) => node.getBoundingClientRect().right > innerWidth + 1)
              .map(
                (node) =>
                  `${node.tagName}.${node.className}: ${node.getBoundingClientRect().right}`,
              ),
          );
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            true,
            overflow.join("\n"),
          );
          await page.addScriptTag({ content: axeSource });
          async function accessible() {
            await page.waitForFunction(() =>
              [
                ...document.querySelectorAll("#loading-continuity-root button:not(:disabled)"),
              ].every((node) => getComputedStyle(node).opacity === "1"),
            );
            await settleAnimations(page);
            const violations = await example.evaluate(
              async (node, options) =>
                (await window.axe.run(node, options)).violations.map((item) => ({
                  id: item.id,
                  targets: item.nodes.map((node) => node.target),
                })),
              axeOptions,
            );
            assert.deepEqual(violations, [], `${theme}/${width}`);
          }
          await accessible();
          if (process.env.WM_BROWSER_ARTIFACT_DIR) {
            await mkdir(process.env.WM_BROWSER_ARTIFACT_DIR, { recursive: true });
            await page.screenshot({
              path: join(process.env.WM_BROWSER_ARTIFACT_DIR, `initial-${theme}-${width}.png`),
              fullPage: true,
            });
          }
          const fail = example.getByRole("button", { name: "Fail request" });
          await fail.click();
          assert.match(await example.getByRole("alert").textContent(), /could not be loaded/);
          assert.equal(await example.getByRole("status").count(), 0);
          assert.equal(await skeleton.count(), 0);
          const retry = example.getByRole("button", { name: "Retry records" });
          await retry.focus();
          await page.keyboard.press("Enter");
          assert.equal(await example.getByRole("alert").count(), 0);
          assert.equal(await skeleton.count(), 1);
          await example.getByRole("button", { name: "Complete request" }).click();
          const note = example.getByRole("textbox", { name: "Record note" });
          await note.fill("Keep this draft");
          const retained = await example.locator("[data-retained-content]").elementHandle();
          const refresh = example.getByRole("button", { name: "Refresh records" });
          await refresh.focus();
          await page.keyboard.press("Enter");
          assert.equal(
            await example.getByRole("button", { name: "Loading records" }).isDisabled(),
            true,
          );
          assert.equal(await example.getByRole("status").count(), 1);
          assert.equal(await skeleton.count(), 0);
          assert.equal(await note.inputValue(), "Keep this draft");
          await note.focus();
          await page.keyboard.type(" while refreshing");
          await fail.click();
          assert.match(await example.getByRole("alert").textContent(), /last successful snapshot/);
          assert.equal(await example.getByRole("status").count(), 0);
          assert.equal(await example.getByRole("button", { name: "Retry records" }).count(), 1);
          assert.equal(await retained.evaluate((node) => node.isConnected), true);
          assert.equal(await example.getByRole("table").isVisible(), true);
          assert.match(
            await example.locator("[data-retained-content]").textContent(),
            /snapshot 1/,
          );
          await accessible();
          if (process.env.WM_BROWSER_ARTIFACT_DIR) {
            await page.screenshot({
              path: join(
                process.env.WM_BROWSER_ARTIFACT_DIR,
                `retained-error-${theme}-${width}.png`,
              ),
              fullPage: true,
            });
          }
          await retry.focus();
          await page.keyboard.press("Enter");
          assert.equal(await example.getByRole("alert").count(), 0);
          assert.equal(await example.getByRole("status").count(), 1);
          await example.getByRole("button", { name: "Complete request" }).click();
          assert.match(
            await example.locator("[data-retained-content]").textContent(),
            /snapshot 2/,
          );
          assert.equal(await retained.evaluate((node) => node.isConnected), true);
          assert.equal(await note.inputValue(), "Keep this draft while refreshing");
          assert.equal(
            await example.locator('[role="alert"], [role="status"], [aria-live]').count(),
            0,
          );
          await accessible();
          assert.deepEqual(errors, []);
          await context.close();
        }
      }
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
