import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

// WCAG 1.4.10: at 320 px the recipe stress workspace and the app shell's table must not make the
// page scroll sideways or hide a column (#226).
test(
  "showcase examples reflow at 320 px with every table column reachable",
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
      const context = await browser.newContext({ viewport: { width: 320, height: 800 } });
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const page = await context.newPage();
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;

      await page.goto(`${base}recipes.html`);
      const workspace = page.getByRole("region", { name: "Composition stress workspace" });
      await workspace.waitFor();
      const recipes = await workspace.evaluate((node) => ({
        scrollWidth: document.documentElement.scrollWidth,
        right: node.getBoundingClientRect().right,
        text: Math.max(
          ...[...node.querySelectorAll("h3, p")].map((text) => text.getBoundingClientRect().right),
        ),
      }));
      assert.ok(
        recipes.scrollWidth <= 320,
        `recipes.html scrolls sideways to ${recipes.scrollWidth} px`,
      );
      assert.ok(recipes.right <= 320, `the stress workspace ends at ${recipes.right} px`);
      assert.ok(recipes.text <= 320, `the stress workspace's text ends at ${recipes.text} px`);

      await page.goto(`${base}layout-example-app-shell.html`);
      const region = page.getByRole("region", { name: "Recent activity" });
      const shell = await region.evaluate((node) => {
        const box = node.getBoundingClientRect();
        const card = node.closest(".wm-card").getBoundingClientRect();
        return {
          scrollWidth: document.documentElement.scrollWidth,
          inside: box.left >= card.left - 0.5 && box.right <= card.right + 0.5,
          scrolls: node.scrollWidth > node.clientWidth,
          tabIndex: node.tabIndex,
        };
      });
      assert.ok(
        shell.scrollWidth <= 320,
        `the app shell scrolls sideways to ${shell.scrollWidth} px`,
      );
      assert.deepEqual(
        { inside: shell.inside, scrolls: shell.scrolls, tabIndex: shell.tabIndex },
        { inside: true, scrolls: true, tabIndex: 0 },
        "the table scrolls in a focusable region inside its card",
      );
      await region.focus();
      for (let press = 0; press < 5; press += 1) await page.keyboard.press("ArrowRight");
      await page.waitForFunction(
        (node) => Math.ceil(node.scrollLeft) + node.clientWidth >= node.scrollWidth,
        await region.elementHandle(),
      );
      const status = await region.evaluate((node) => {
        const header = [...node.querySelectorAll("th")].find(
          (th) => th.textContent.trim() === "Status",
        );
        const cell = header.getBoundingClientRect();
        const box = node.getBoundingClientRect();
        return { left: cell.left, right: cell.right, boxLeft: box.left, boxRight: box.right };
      });
      assert.ok(
        status.left >= status.boxLeft - 0.5 && status.right <= status.boxRight + 0.5,
        `the Status column (${status.left}-${status.right}) is not visible in the region (${status.boxLeft}-${status.boxRight})`,
      );
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
