import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";

test(
  "the showcase footer opens the shared app switcher without changing its theme controls",
  { timeout: 120000 },
  async (t) => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    t.after(() => server.close());
    await listenTestServer(server);
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
    let requests = 0;
    await page.route("https://jnyeholt.io/apps.json", (route) => {
      requests++;
      return route.fulfill({
        json: [{ id: "example", name: "Example", url: "https://example.jnyeholt.io/" }],
      });
    });
    const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
    for (const file of ["index.html", "docs.html", "react.html"]) {
      await page.goto(`${base}${file}`);
      const footer = page.locator(".docs-site-footer");
      const switcher = footer.locator("wm-app-switcher");
      assert.equal(
        await footer.locator(":scope > :first-child").evaluate((node) => node.localName),
        "wm-app-switcher",
      );
      const button = switcher.getByRole("button", { name: "Apps" });
      await button.waitFor();
      assert.equal(requests, 0, `${file} must not fetch before interaction`);
      await button.focus();
      await page.keyboard.press("Enter");
      const list = switcher.getByRole("navigation", { name: "Apps" });
      await list.waitFor();
      await list.getByRole("link", { name: "Example" }).waitFor();
      assert.equal(await button.getAttribute("aria-expanded"), "true");
      await page.keyboard.press("Escape");
      assert.equal(await button.getAttribute("aria-expanded"), "false");
      assert.equal(await button.evaluate((node) => node.matches(":focus")), true);
      assert.ok(await footer.locator("#site-palette").count());
      requests = 0;
    }
  },
);
