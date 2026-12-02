import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";

test("showcase uses real local runtime adapters and rerenders after appearance changes", { timeout: 120000 }, async () => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
    server: { host: "127.0.0.1", port: 0 },
  });
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch();
    const context = await browser.newContext();
    const forbidden = [];
    await context.route(/https:\/\/(?:unpkg\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//, route => {
      forbidden.push(route.request().url());
      return route.abort();
    });
    await context.route(/https:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com|picsum\.photos)\//, route => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
    await page.goto(`${base}icons.html`);
    await page.waitForSelector(".icon-grid svg.lucide");
    assert.equal(await page.locator(".icon-grid i[data-lucide]").count(), 0);
    const toggle = page.locator("[data-theme-toggle]").first();
    await toggle.click();
    await page.waitForSelector('[data-theme-toggle] svg[data-lucide="sun"]');
    await page.goto(`${base}code-block.html`);
    await page.waitForSelector("code.language-javascript .token.keyword");
    await page.goto(`${base}mermaid.html`);
    await page.waitForSelector(".mermaid svg");
    const first = await page.locator(".mermaid svg").first().getAttribute("id");
    await page.locator("[data-theme-toggle]").first().click();
    await page.waitForFunction(previous => document.querySelector(".mermaid svg")?.id !== previous, first);
    assert.equal(await page.locator("[data-runtime-error]").count(), 0);
    assert.deepEqual(forbidden, []);
    assert.deepEqual(errors, []);
    await context.close();
  } finally {
    await browser?.close();
    await server.close();
  }
});
