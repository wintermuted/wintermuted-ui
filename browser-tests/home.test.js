import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

test("homepage workbench keeps keyboard, local state, copy feedback and responsive fallbacks usable", { timeout: 90000 }, async () => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
    server: { host: "127.0.0.1", port: 0, open: false },
  });
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: "light" });
    await context.route("https://**", route => route.fulfill({ body: "", contentType: "text/plain" }));
    await context.route("**/releases/index.json", route => route.fulfill({ json: { schemaVersion: 1, snapshots: [] } }));
    await context.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: {
        async writeText(text) {
          if (window.rejectCopy) throw new Error("Clipboard access denied");
          window.copiedCommand = text;
        },
      } });
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const url = `http://127.0.0.1:${server.httpServer.address().port}/showcase/index.html`;
    await page.goto(url);
    const data = page.getByRole("tab", { name: "Data", exact: true });
    const controls = page.getByRole("tab", { name: "Controls", exact: true });
    const navigation = page.getByRole("tab", { name: "Navigation", exact: true });
    assert.equal(await data.getAttribute("aria-selected"), "true");
    assert.equal(await page.getByRole("tabpanel", { name: "Data", exact: true }).isVisible(), true);
    assert.equal(await page.locator(".home-workbench input[type=radio], .home-workbench header").count(), 0);
    await data.focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await controls.evaluate(node => node === document.activeElement), true);
    await page.keyboard.press("End");
    assert.equal(await navigation.getAttribute("aria-selected"), "true");
    await page.keyboard.press("ArrowRight");
    assert.equal(await data.getAttribute("aria-selected"), "true");
    await page.keyboard.press("ArrowLeft");
    assert.equal(await navigation.getAttribute("aria-selected"), "true");
    await page.keyboard.press("Home");
    await page.locator('[role="tablist"]').evaluate(node => { node.dir = "rtl"; });
    await page.keyboard.press("ArrowLeft");
    assert.equal(await controls.getAttribute("aria-selected"), "true");
    await page.locator('[role="tablist"]').evaluate(node => { node.dir = "ltr"; });
    await page.keyboard.press("Tab");
    assert.equal(await page.getByRole("tabpanel", { name: "Controls" }).evaluate(node => node === document.activeElement), true);
    const workspace = page.getByRole("textbox", { name: "Workspace name", exact: true });
    const completed = page.getByRole("checkbox", { name: "Show completed projects", exact: true });
    await workspace.fill("Handcrafted workspace");
    await completed.uncheck();
    await page.getByRole("button", { name: "Update preview", exact: true }).click();
    assert.equal(await page.locator("[data-home-form] output").textContent(),
      "Preview updated for Handcrafted workspace. Nothing was sent or saved to a server.");
    assert.equal(page.url(), url);
    await data.click();
    await controls.click();
    assert.equal(await workspace.inputValue(), "Handcrafted workspace");
    assert.equal(await completed.isChecked(), false);
    await page.getByRole("button", { name: "Copy command", exact: true }).click();
    await page.waitForFunction(() => document.querySelector("[data-home-copy-status]").textContent === "Install command copied.");
    assert.equal(await page.evaluate(() => window.copiedCommand), "npm install @wintermuted/ui-theme");
    await page.evaluate(() => { window.rejectCopy = true; });
    await page.getByRole("button", { name: "Copy command", exact: true }).click();
    await page.waitForFunction(() => document.querySelector("[data-home-copy-status]").textContent.includes("Could not copy."));
    assert.match(await page.locator("[data-home-copy-status]").textContent(), /copy it manually/);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('[role="tab"][aria-selected="true"]'));
    const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
    if (artifacts) await mkdir(artifacts, { recursive: true });
    for (const width of [1440, 1024, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme: width < 500 ? "dark" : "light" });
      await page.waitForFunction(dark => document.documentElement.dataset.theme === (dark ? "dark" : "light"), width < 500);
      for (const icon of await page.locator(".home-foundation-title .docs-content-icon").all()) {
        const colors = await icon.evaluate(node => ({
          stroke: getComputedStyle(node).stroke,
          text: getComputedStyle(node.parentElement).color,
        }));
        assert.equal(colors.stroke, colors.text, "Callout icons match heading text in both appearances");
      }
      for (const name of ["Get started", "Find a component"]) {
        const action = page.getByRole("link", { name, exact: true });
        assert.equal(await action.evaluate(node => getComputedStyle(node).textDecorationLine), "none");
        await action.hover();
        assert.equal(await action.evaluate(node => getComputedStyle(node).textDecorationLine), "none");
        await action.focus();
        assert.equal(await action.evaluate(node => getComputedStyle(node).textDecorationLine), "none");
      }
      for (const tab of [data, controls, navigation]) {
        await tab.click();
        const geometry = await page.evaluate(() => {
          const header = document.querySelector(".docs-topbar-brand").getBoundingClientRect();
          const main = document.querySelector(".home-main").getBoundingClientRect();
          const gap = (first, second) => second.getBoundingClientRect().top - first.getBoundingClientRect().bottom;
          const input = document.getElementById("home-workspace-name");
          return {
            overflow: document.documentElement.scrollWidth > innerWidth,
            left: main.left, right: innerWidth - main.right, headerLeft: header.left,
            copyGap: gap(document.querySelector(".home-lead"), document.querySelector(".home-actions")),
            fieldGap: input.closest("[hidden]") ? null : gap(input.labels[0], input),
          };
        });
        assert.equal(geometry.overflow, false, `${width}: ${JSON.stringify(geometry)}`);
        assert.ok(Math.abs(geometry.left - geometry.headerLeft) <= 1, JSON.stringify(geometry));
        assert.ok(Math.abs(geometry.right - geometry.headerLeft) <= 1, JSON.stringify(geometry));
        assert.ok(geometry.copyGap >= 23, JSON.stringify(geometry));
        if (geometry.fieldGap !== null) assert.ok(geometry.fieldGap >= 7, JSON.stringify(geometry));
      }
      await data.click();
      await page.evaluate(() => window.scrollTo(0, 0));
      if (artifacts && [1440, 390].includes(width)) {
        await page.screenshot({ path: join(artifacts, `home-workbench-${width}.png`), fullPage: true, animations: "disabled" });
      }
    }
    assert.deepEqual(errors, []);
    const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 900 } });
    await plain.route("https://**", route => route.fulfill({ body: "", contentType: "text/plain" }));
    const staticPage = await plain.newPage();
    await staticPage.goto(url);
    assert.equal(await staticPage.locator("[data-home-views]").isVisible(), false);
    for (const panel of await staticPage.locator("[data-home-panel]").all()) assert.equal(await panel.isVisible(), true);
    assert.equal(await staticPage.getByRole("button", { name: "Update preview" }).isDisabled(), true);
    assert.equal(await staticPage.locator("[data-home-copy]").isVisible(), false);
    assert.equal(await staticPage.locator(".home-foundation-title svg").count(), 3);
    assert.equal(await staticPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await staticPage.getByRole("navigation", { name: "Example documentation navigation" }).getByRole("link", { name: "Architecture", exact: true }).click();
    assert.match(staticPage.url(), /\/architecture\.html$/);
    await staticPage.goto(url.replace("index.html", "buttons.html"));
    for (const name of ["Link Primary", "Link Secondary"]) {
      assert.equal(await staticPage.getByRole("link", { name, exact: true }).evaluate(node => getComputedStyle(node).textDecorationLine), "none");
    }
    for (const selector of [".component-source a", ".btn-link", ".wm-btn.wm-btn-link"]) {
      assert.equal(await staticPage.locator(selector).evaluate(node => getComputedStyle(node).textDecorationLine), "underline");
    }
    await plain.close();
    await context.close();
  } finally {
    await browser?.close();
    await server.close();
  }
});
