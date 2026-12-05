import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";

test("the registered composition page runs all four shared recipes on desktop and mobile", { timeout: 120000 }, async () => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
    server: { host: "127.0.0.1", port: 0 },
  });
  let browser;
  try {
    await listenTestServer(server);
    browser = await chromium.launch();
    const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
    for (const width of [1440, 375]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 } });
      await context.route("https://api.github.com/**", route => route.fulfill({ json: [] }));
      await context.route(/https:\/\/(?:cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//,
        route => route.fulfill({ body: "", contentType: "text/javascript" }));
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(`${base}recipes.html`);
      const name = page.getByRole("textbox", { name: "Workspace name" });
      await name.waitFor();
      await name.fill("Shared reading room");
      await page.getByRole("button", { name: "Save settings" }).click();
      await page.getByRole("status").filter({ hasText: "Settings saved" }).waitFor();
      const search = page.getByRole("searchbox", { name: "Search documents" });
      await search.fill("SHORTCUTS");
      await page.getByRole("status").filter({ hasText: "1 document found" }).waitFor();
      assert.equal(await page.locator("#search-recipe li").count(), 1);
      await page.getByRole("button", { name: "Clear search and filters" }).click();
      assert.equal(await page.locator("#search-recipe li").count(), 4);
      await page.getByRole("button", { name: "Total", exact: true }).click();
      assert.deepEqual(await page.locator("#table-recipe tbody td").allTextContents(),
        ["$85.50", "$120.00", "$120.00", "$240.00"]);
      const trigger = page.getByRole("button", { name: "Delete draft reading list" });
      await trigger.click();
      const dialog = page.getByRole("dialog", { name: "Delete draft reading list?" });
      await dialog.waitFor();
      assert.equal(await page.getByRole("button", { name: "Keep list" }).evaluate(node => node === document.activeElement), true);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.equal(await trigger.evaluate(node => node === document.activeElement), true);
      await trigger.click();
      await page.getByRole("button", { name: "Confirm delete" }).click();
      await dialog.waitFor({ state: "hidden" });
      const result = page.getByRole("status").filter({ hasText: "Draft reading list deleted" });
      assert.equal(await result.evaluate(node => node === document.activeElement), true);
      assert.deepEqual(errors, [], `Recipe runtime errors at ${width}px`);
      await context.close();
    }
  } finally {
    await browser?.close();
    await server.close();
  }
});
