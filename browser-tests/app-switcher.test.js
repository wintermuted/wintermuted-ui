import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { axeOptions } from "./helpers/axe.js";
import { engines, launchEngine } from "./helpers/engines.js";

const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

const script = async () => {
  const [{ output }] = await build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      lib: {
        entry: fileURLToPath(new URL("../packages/ui-app-switcher/src/index.ts", import.meta.url)),
        name: "AppSwitcher",
        formats: ["iife"],
      },
    },
  });
  return `${output[0].code}\nAppSwitcher.defineAppSwitcher();`;
};

for (const engine of engines) {
  test(
    `${engine.name()}: the app popup opens above its button and closes accessibly`,
    { timeout: 120000 },
    async (t) => {
      const content = await script();
      const browser = await launchEngine(engine, t);
      t.after(() => browser.close());
      const page = await browser.newPage();
      await page.route("https://jnyeholt.io/apps.json", (route) => route.abort());
      for (const { width, height, dir, justify } of [
        { width: 1280, height: 720, dir: "ltr", justify: "flex-end" },
        { width: 320, height: 640, dir: "ltr", justify: "center" },
        { width: 320, height: 640, dir: "rtl", justify: "flex-start" },
        { width: 640, height: 256, dir: "ltr", justify: "flex-start" },
      ]) {
        const size = `${width}x${height} ${dir}`;
        await page.setViewportSize({ width, height });
        await page.setContent(`<!doctype html><html lang="en" dir="${dir}"><title>Test</title>
          <style>footer { position: fixed; inset: auto 0 0; display: flex; justify-content: ${justify}; overflow: hidden; transform: translateZ(0); } #outside { position: fixed; inset: 0 0 auto auto; }</style>
          <main><h1>Test</h1><button id="outside">Outside</button></main>
          <footer><wm-app-switcher label="Apps"></wm-app-switcher></footer></html>`);
        await page.addScriptTag({ content });
        const button = page.getByRole("button", { name: "Apps" });
        const list = page.getByRole("navigation", { name: "Apps" });
        await page.evaluate(() => {
          window.switcherKeys = [];
          window.addEventListener("keydown", (event) => window.switcherKeys.push(event.key));
        });
        await button.focus();
        await page.keyboard.press("Space");
        await list.waitFor();
        assert.deepEqual(await page.evaluate(() => window.switcherKeys), []);
        await page.keyboard.press("Escape");
        await list.waitFor({ state: "hidden" });
        await button.focus();
        await page.keyboard.press("Enter");
        await list.waitFor();
        const box = await list.boundingBox();
        assert.ok(box.x >= 0 && box.y >= 0, `${size}: ${JSON.stringify(box)}`);
        const anchor = await button.boundingBox();
        assert.ok(box.y + box.height <= anchor.y, `${size}: ${JSON.stringify({ box, anchor })}`);
        assert.ok(
          box.x + box.width <= width && box.y + box.height <= height,
          `${size}: ${JSON.stringify(box)}`,
        );
        assert.equal(
          await list.evaluate((element) => element.matches(":popover-open")),
          true,
          size,
        );
        assert.equal(await button.evaluate((element) => element.matches(":focus")), true, size);
        await page.keyboard.press("Tab");
        assert.equal(
          await list
            .locator("a")
            .first()
            .evaluate((element) => element.matches(":focus")),
          true,
          `${size}: ${await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 300))}`,
        );
        const home = list.getByRole("link", { name: "jnyeholt.io" });
        assert.equal(await home.getAttribute("href"), "https://jnyeholt.io/");
        await list
          .locator("a")
          .nth((await list.locator("a").count()) - 2)
          .focus();
        await page.keyboard.press("Tab");
        assert.equal(await home.evaluate((element) => element.matches(":focus")), true, size);
        await page.keyboard.press("Escape");
        await list.waitFor({ state: "hidden" });
        await page.keyboard.press("Enter");
        await list.waitFor();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Enter");
        await list.waitFor({ state: "hidden" });
        assert.equal(await button.evaluate((element) => element.matches(":focus")), true, size);
        await page.keyboard.press("Enter");
        await list.waitFor();
        await page.addScriptTag({ path: axePath });
        const { violations } = await page.evaluate((options) => axe.run(options), axeOptions);
        assert.deepEqual(violations, [], size);
        assert.equal(
          await list.evaluate((element) => {
            const items = element.querySelector("ul");
            for (let i = 0; i < 30; i++) items.append(items.firstElementChild.cloneNode(true));
            element.scrollTop = element.scrollHeight;
            return element.scrollTop > 0;
          }),
          true,
          size,
        );
        const outside = await page.getByRole("button", { name: "Outside" }).boundingBox();
        const open = await list.boundingBox();
        // A tall popup can cover the outside button, which then can't be clicked.
        if (
          open.x + open.width <= outside.x ||
          open.x >= outside.x + outside.width ||
          open.y >= outside.y + outside.height
        ) {
          await page.getByRole("button", { name: "Outside" }).click();
          await list.waitFor({ state: "hidden" });
          assert.notEqual(
            await button.evaluate((element) => element.matches(":focus")),
            true,
            size,
          );
          await button.click();
          await list.waitFor();
        }
        await page.keyboard.press("Escape");
        await list.waitFor({ state: "hidden" });
        assert.equal(
          await page.evaluate(() => document.activeElement.localName),
          "wm-app-switcher",
        );
      }
    },
  );
  test(`${engine.name()}: a live refresh retains focus on the home link`, async (t) => {
    const content = await script();
    const browser = await launchEngine(engine, t);
    t.after(() => browser.close());
    const page = await browser.newPage();
    let release;
    const response = new Promise((resolve) => {
      release = resolve;
    });
    await page.route("https://jnyeholt.io/apps.json", async (route) => {
      await response;
      await route.fulfill({
        json: [{ id: "new", name: "New app", url: "https://new.jnyeholt.io/" }],
      });
    });
    await page.setContent(
      '<!doctype html><html lang="en"><title>Test</title><wm-app-switcher label="Apps"></wm-app-switcher></html>',
    );
    await page.addScriptTag({ content });
    await page.getByRole("button", { name: "Apps" }).click();
    const list = page.getByRole("navigation", { name: "Apps" });
    const home = list.getByRole("link", { name: "jnyeholt.io" });
    await home.focus();
    release();
    await list.getByRole("link", { name: "New app" }).waitFor();
    assert.equal(await home.evaluate((element) => element.matches(":focus")), true);
    assert.deepEqual(await list.locator("a").allTextContents(), ["New app", "jnyeholt.io"]);
  });
}
