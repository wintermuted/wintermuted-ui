import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";
import { accessible } from "./accessibility.mjs";

const output = new URL("../../../dist/packages/storybook/", import.meta.url);

test("the open app switcher uses theme tokens and supports keyboard dismissal", async (t) => {
  let server, browser;
  let base = process.env.STORYBOOK_TEST_URL;
  try {
    if (!base) {
      await access(new URL("iframe.html", output));
      server = await preview({
        configFile: false,
        build: { outDir: fileURLToPath(output) },
        preview: { host: "127.0.0.1", port: 0, open: false },
      });
      base = `http://127.0.0.1:${server.httpServer.address().port}/`;
    }
    assert.ok(base.endsWith("/"), "STORYBOOK_TEST_URL requires a trailing slash");
    browser = await chromium.launch();
    const backgrounds = [];
    for (const theme of ["light", "dark"]) {
      await t.test(theme, async () => {
        const page = await browser.newPage();
        try {
          const url = new URL("iframe.html", base);
          url.search = new URLSearchParams({
            id: "integrations-app-switcher--open-drawer",
            viewMode: "story",
            globals: `theme:${theme}`,
          }).toString();
          await page.goto(url.href);
          await page.waitForFunction(
            () => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === "finished",
          );
          assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
          const drawer = page.getByRole("navigation", { name: "Apps" });
          await drawer.waitFor({ state: "visible" });
          const colors = await drawer.evaluate((node) => {
            const probe = document.createElement("span");
            probe.style.color = "var(--wm-color-surface-solid)";
            node.append(probe);
            const expected = getComputedStyle(probe).color;
            probe.remove();
            return { actual: getComputedStyle(node).backgroundColor, expected };
          });
          assert.equal(colors.actual, colors.expected);
          backgrounds.push(colors.actual);
          await accessible(page, `open app switcher (${theme})`);
          await page.keyboard.press("Escape");
          await drawer.waitFor({ state: "hidden" });
          const trigger = page.getByRole("button", { name: "Apps" });
          assert.equal(await trigger.getAttribute("aria-expanded"), "false");
          assert.equal(await trigger.evaluate((node) => node.matches(":focus")), true);
        } finally {
          await page.close();
        }
      });
    }
    assert.notEqual(backgrounds[0], backgrounds[1], "Themes must use different surfaces");
  } finally {
    await browser?.close();
    if (server)
      await new Promise((resolve, reject) =>
        server.httpServer.close((error) => (error ? reject(error) : resolve())),
      );
  }
});
