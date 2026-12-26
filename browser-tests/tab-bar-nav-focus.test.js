import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

// Loaded in the aggregate's order: nav.css comes after tab-bar.css, so it wins any specificity tie.
const root = new URL("../packages/ui-theme/styles/", import.meta.url);
const sheets = await Promise.all(
  ["tokens.css", "base.css", "components/tab-bar.css", "components/nav.css"].map((file) =>
    readFile(new URL(file, root), "utf8"),
  ),
);

// A ui-react Nav given the tab bar classes renders this markup, as overworld's stop page does (#272).
const markup = `
  <nav id="nav" class="wm-nav wm-tab-bar" aria-label="Stop">
    <a id="current" class="wm-tab-btn wm-tab-btn-active" href="#arrivals" aria-current="page">Arrivals</a>
    <a id="other" class="wm-tab-btn" href="#departures">Departures</a>
  </nav>
  <nav id="legacy-nav" class="wm-nav tab-bar" aria-label="Legacy stop">
    <a id="legacy" class="tab-btn" href="#map">Map</a>
  </nav>`;

test("tab links in a Nav styled as a tab bar keep the whole inset focus outline", async (t) => {
  const browser = await chromium.launch();
  try {
    for (const theme of ["light", "dark"]) {
      await t.test(theme, async () => {
        const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
        await page.setContent(
          `<!doctype html><html lang="en" data-theme="${theme}"><head>${sheets
            .map((css) => `<style>${css}</style>`)
            .join("")}</head><body><main>${markup}</main></body></html>`,
        );
        for (const [id, bar] of [
          ["current", "nav"],
          ["other", "nav"],
          ["legacy", "legacy-nav"],
        ]) {
          // Keyboard focus, so :focus-visible matches.
          await page.evaluate(() => document.activeElement?.blur());
          for (let presses = 0; presses < 3; presses++) {
            await page.keyboard.press("Tab");
            if (await page.locator(`#${id}`).evaluate((node) => node === document.activeElement))
              break;
          }
          const result = await page.locator(`#${id}`).evaluate((node, barId) => {
            const style = getComputedStyle(node);
            const width = parseFloat(style.outlineWidth);
            const offset = parseFloat(style.outlineOffset);
            const link = node.getBoundingClientRect();
            const clip = document.getElementById(barId).getBoundingClientRect();
            const reach = width + offset;
            return {
              focusVisible: node.matches(":focus-visible"),
              style: style.outlineStyle,
              width,
              offset,
              inside:
                link.left - reach >= clip.left &&
                link.right + reach <= clip.right &&
                link.top - reach >= clip.top &&
                link.bottom + reach <= clip.bottom,
            };
          }, bar);
          assert.deepEqual(
            result,
            { focusVisible: true, style: "solid", width: 2, offset: -2, inside: true },
            `${theme} #${id}`,
          );
        }
        await page.close();
      });
    }
  } finally {
    await browser.close();
  }
});
