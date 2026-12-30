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
    `${engine.name()}: the app list opens above its button, inside the window, from the keyboard`,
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
          <style>footer { position: fixed; inset: auto 0 0; display: flex; justify-content: ${justify}; }</style>
          <main><h1>Test</h1></main>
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
        const [above, box] = [await button.boundingBox(), await list.boundingBox()];
        assert.ok(box.y >= 0 && box.y + box.height <= above.y, `${size}: ${JSON.stringify(box)}`);
        assert.ok(box.x >= 0 && box.x + box.width <= width, `${size}: ${JSON.stringify(box)}`);
        await page.addScriptTag({ path: axePath });
        const { violations } = await page.evaluate((options) => axe.run(options), axeOptions);
        assert.deepEqual(violations, [], size);
        await page.keyboard.press("Escape");
        await list.waitFor({ state: "hidden" });
        assert.equal(
          await page.evaluate(() => document.activeElement.localName),
          "wm-app-switcher",
        );
      }
    },
  );
}
