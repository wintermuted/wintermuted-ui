import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { navigationIcons } from "../packages/showcase/src/navigation-icons.mjs";
import { externalRequests } from "./helpers/network.js";

test(
  "global documentation search supports fuzzy content, keyboard navigation, recovery and responsive headers",
  { timeout: 240000 },
  async () => {
    const prefix = "/repo/previews/pr-47/showcase/";
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      base: prefix,
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        colorScheme: "light",
      });
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const page = await context.newPage();
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      const base = `http://127.0.0.1:${server.httpServer.address().port}${prefix}`;
      await page.goto(`${base}cards.html`);
      const trigger = page.getByRole("button", { name: "Search docs", exact: true });
      const input = page.getByRole("searchbox", { name: "Search documentation", exact: true });
      const results = page.locator("#docs-search-results a");
      const status = page.locator("#docs-search-status");
      await trigger.click();
      await input.waitFor();
      assert.equal(await input.evaluate((node) => node === document.activeElement), true);
      await page.waitForFunction(() =>
        document
          .getElementById("docs-search-status")
          .textContent.includes("documentation articles"),
      );
      await input.fill("butons");
      assert.equal(await results.first().locator("strong").textContent(), "Buttons");
      assert.equal(await results.first().locator("strong mark").textContent(), "Buttons");
      assert.equal(await results.first().getAttribute("title"), "Inputs and Actions");
      assert.equal(
        await results.first().locator("svg path").getAttribute("d"),
        navigationIcons.sliders,
      );
      assert.equal(await results.first().locator("svg").getAttribute("aria-hidden"), "true");
      await page.keyboard.press("ArrowDown");
      assert.equal(await results.first().evaluate((node) => node === document.activeElement), true);
      await page.keyboard.press("ArrowUp");
      assert.equal(await input.evaluate((node) => node === document.activeElement), true);
      await page.keyboard.press("Tab");
      assert.equal(
        await page
          .getByRole("button", { name: "Search", exact: true })
          .evaluate((node) => node === document.activeElement),
        true,
      );
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      assert.equal(await results.first().evaluate((node) => node === document.activeElement), true);
      await page.keyboard.press("Enter");
      await page.waitForURL(`${base}buttons.html`);
      await trigger.click();
      await input.fill("irreversible revoke");
      await page.waitForFunction(
        () =>
          document.querySelector("#docs-search-results strong")?.textContent === "Buttons" &&
          document.querySelector("#docs-search-results span")?.textContent.includes("irreversible"),
      );
      assert.match(await results.first().textContent(), /irreversible.*revoke/);
      const highlights = await results.first().locator("span mark").allTextContents();
      assert.ok(highlights.some((text) => text.toLowerCase() === "irreversible"));
      assert.ok(highlights.some((text) => text.toLowerCase() === "revoke"));
      await input.fill("layout top");
      assert.equal(
        await results.first().locator("svg path").getAttribute("d"),
        navigationIcons.layout,
      );
      assert.equal(await results.first().getAttribute("title"), "Layout");
      await input.fill("zzzxxyqq");
      assert.equal(await results.count(), 0);
      assert.match(await status.textContent(), /No articles found/);
      await input.fill("");
      assert.equal(await results.count(), 0);
      assert.match(await status.textContent(), /Search \d+ documentation articles/);
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("#docs-search-panel").isVisible(), false);
      assert.equal(await trigger.evaluate((node) => node === document.activeElement), true);
      await trigger.click();
      await page.locator(".page-title").click();
      assert.equal(await page.locator("#docs-search-panel").isVisible(), false);

      for (const [width, scheme, file] of [
        [1440, "light", "docs.html"],
        [390, "dark", "docs.html"],
        [320, "dark", "index.html"],
        [390, "dark", "react.html"],
      ]) {
        await page.setViewportSize({ width, height: 850 });
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(`${base}${file}`);
        await trigger.click();
        await input.fill("instalation");
        await page.waitForFunction(
          () =>
            document.querySelector("#docs-search-results strong")?.textContent === "Installation",
        );
        assert.equal(await results.first().locator("strong mark").textContent(), "Installation");
        assert.equal(
          await results.first().locator("svg path").getAttribute("d"),
          navigationIcons.start,
        );
        const box = await page.locator("#docs-search-panel").boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width + 1, `${width}: panel fits`);
        const header = await page.locator(".docs-topbar").boundingBox();
        assert.ok(box.y >= header.y + header.height, `${width}: panel is below header`);
        assert.equal(
          await page
            .locator(".docs-topbar")
            .evaluate((node) => node.scrollWidth <= node.clientWidth),
          true,
          `${width}: header fits`,
        );
        if (process.env.DOCS_SEARCH_SCREENSHOTS && file === "docs.html") {
          await mkdir(process.env.DOCS_SEARCH_SCREENSHOTS, { recursive: true });
          await page.screenshot({
            path: join(process.env.DOCS_SEARCH_SCREENSHOTS, `search-${width}-${scheme}.png`),
          });
        }
        await page.keyboard.press("Escape");
      }

      let attempts = 0;
      await page.route("**/search-index.json", async (route) => {
        attempts++;
        if (attempts === 1) return route.fulfill({ status: 503, body: "Unavailable" });
        return route.continue();
      });
      await page.goto(`${base}docs.html`);
      await trigger.click();
      const retry = page.getByRole("button", { name: "Retry search" });
      await retry.waitFor();
      assert.match(await status.textContent(), /could not load.*503/);
      await retry.click();
      await page.waitForFunction(() =>
        document
          .getElementById("docs-search-status")
          .textContent.includes("documentation articles"),
      );
      assert.equal(await input.evaluate((node) => node === document.activeElement), true);
      await input.fill("butons");
      assert.equal(await results.first().getAttribute("href"), "./buttons.html");
      assert.equal(
        await results.first().evaluate((node) => node.pathname),
        `${prefix}buttons.html`,
      );
      assert.equal(attempts, 2);

      const buttonRecord = (
        await (await context.request.get(`${base}search-index.json`)).json()
      ).find((record) => record.component?.name === "Button");
      assert.ok(buttonRecord);
      await input.fill("Button");
      await page.waitForFunction(
        (url) => document.querySelector("#docs-search-results a")?.getAttribute("href") === url,
        buttonRecord.url,
      );
      assert.match(await results.first().locator("small").textContent(), /Component/);
      const permalink = page.getByRole("link", { name: "Open search page" });
      assert.equal(await permalink.getAttribute("href"), `${prefix}search.html?q=Button`);
      await permalink.click();
      await page.waitForURL(`${base}search.html?q=Button`);
      await page.waitForFunction(
        (title) => document.querySelector("#docs-search-results strong")?.textContent === title,
        buttonRecord.title,
      );
      assert.equal(await input.inputValue(), "Button");
      await page.getByRole("button", { name: "Clear search" }).click();
      assert.equal(await input.inputValue(), "");
      assert.equal(new URL(page.url()).search, "");
      assert.equal(await input.evaluate((node) => node === document.activeElement), true);
      await input.fill("SSR");
      await page.locator('#docs-search-results a[href="./installation.html"]').waitFor();
      await input.fill("hydration mismatch");
      await page
        .locator('#docs-search-results a[href="./agent-docs/recipes/dark-mode-ssr.md"]')
        .waitFor();

      await input.fill("Build a complete settings form");
      const recipe = page.locator(
        '#docs-search-results a[href="./agent-docs/recipes/settings-form.md"]',
      );
      await recipe.waitFor();
      assert.equal(
        await recipe.evaluate((node) => node.pathname),
        `${prefix}agent-docs/recipes/settings-form.md`,
      );
      const recipeDocument = await context.request.get(
        `${base}agent-docs/recipes/settings-form.md`,
      );
      assert.equal(recipeDocument.status(), 200);
      assert.match(await recipeDocument.text(), /# Build a complete settings form/);
      await input.fill("--wm-layer-tooltip");
      await page.locator('#docs-search-results a[href="./agent-docs/theme.md"]').waitFor();
      assert.match(
        await results.first().locator("small").textContent(),
        /Token reference.*--wm-layer-tooltip/,
      );
      await input.fill("the");
      const more = page.getByRole("button", { name: "Show more results" });
      await more.waitFor();
      assert.equal(await results.count(), 20);
      await more.click();
      assert.equal(await results.count(), 40);
      assert.equal(await results.nth(20).evaluate((node) => node === document.activeElement), true);
      while (await more.isVisible()) await more.click();
      const total = Number((await status.textContent()).match(/^(\d+)/)[1]);
      assert.equal(await results.count(), total);
      await input.fill("zzzxxyqq");
      assert.equal(await results.count(), 0);
      assert.equal(await more.isVisible(), false);
      await page.goto(`${base}docs.html`);

      await page.unroute("**/search-index.json");
      await page.route("**/search-index.json", (route) =>
        route.fulfill({
          json: [
            {
              title: "<img src=x onerror=alert(1)> R\u00e9sum\u00e9",
              headings: "",
              text: `${"Earlier content. ".repeat(100)}Re\u0301sume\u0301 Buttons include <script>alert(1)</script> as literal text.`,
              url: "./buttons.html",
              section: "Inputs and Actions",
              icon: "sliders",
            },
          ],
        }),
      );
      await page.reload();
      await trigger.click();
      await input.fill("resume butons");
      await page.waitForFunction(
        () =>
          document.querySelector("#docs-search-results strong mark")?.textContent ===
          "R\u00e9sum\u00e9",
      );
      assert.equal(
        await results.first().locator("strong").textContent(),
        "<img src=x onerror=alert(1)> R\u00e9sum\u00e9",
      );
      assert.deepEqual(await results.first().locator("span mark").allTextContents(), [
        "Re\u0301sume\u0301",
        "Buttons",
      ]);
      assert.equal(await results.locator("img, script").count(), 0);
      await input.fill("resume resume");
      assert.equal(await results.first().locator("strong mark").count(), 1);
      await input.fill("<script>");
      assert.ok((await results.first().locator("span mark").allTextContents()).includes("script"));
      assert.equal(await results.locator("script").count(), 0);

      await page.unroute("**/search-index.json");
      await page.route("**/search-index.json", (route) =>
        route.fulfill({
          contentType: "application/json",
          body: JSON.stringify([
            { title: "Unsafe", headings: "", text: "", url: "javascript:alert(1)" },
          ]),
        }),
      );
      await page.reload();
      await trigger.click();
      await retry.waitFor();
      assert.match(await status.textContent(), /Invalid documentation index/);
      assert.equal(await results.count(), 0);
      assert.deepEqual(failures, []);
      const noScript = await browser.newContext({ javaScriptEnabled: false });
      const staticPage = await noScript.newPage();
      await staticPage.goto(`${base}cards.html`);
      await staticPage.locator("#docs-search-fallback").click();
      await staticPage.waitForURL(`${base}search.html`);
      await staticPage
        .getByRole("link", { name: "Component catalog and import details" })
        .waitFor();
      await noScript.close();
      const timeoutContext = await browser.newContext();
      await timeoutContext.addInitScript(() => {
        const fetch = window.fetch.bind(window),
          setTimeout = window.setTimeout.bind(window);
        window.setTimeout = (callback, delay, ...args) =>
          setTimeout(callback, delay === 15000 ? 25 : delay, ...args);
        window.fetch = (url, options) =>
          String(url).endsWith("search-index.json")
            ? new Promise((resolve, reject) =>
                options.signal.addEventListener("abort", () =>
                  reject(new Error("Request timed out")),
                ),
              )
            : fetch(url, options);
        delete HTMLElement.prototype.showPopover;
      });
      const timeoutPage = await timeoutContext.newPage();
      await timeoutPage.goto(`${base}search.html?q=Button`);
      await timeoutPage.getByRole("button", { name: "Retry search" }).waitFor();
      assert.match(
        await timeoutPage.locator("#docs-search-status").textContent(),
        /could not load.*timed out/,
      );
      assert.equal(
        await timeoutPage
          .getByRole("searchbox", { name: "Search documentation", exact: true })
          .inputValue(),
        "Button",
      );
      await timeoutContext.close();
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
