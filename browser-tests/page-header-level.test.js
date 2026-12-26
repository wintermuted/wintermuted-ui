import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const root = new URL("../packages/ui-theme/styles/", import.meta.url);
const sheets = await Promise.all(
  ["tokens.css", "base.css", "components/view-header.css"].map((file) =>
    readFile(new URL(file, root), "utf8"),
  ),
);

// The markup React's PageHeader renders, with its title at each level (#270).
const header = (level) => `
  <header class="wm-view-header wm-page-header">
    <div>
      <div class="wm-page-header-title"><h${level}>Project documentation</h${level}></div>
      <p>Shared reference materials.</p>
    </div>
  </header>`;

test("the page header styles its title the same at every heading level", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(
      `<!doctype html><html lang="en"><head>${sheets
        .map((css) => `<style>${css}</style>`)
        .join("")}</head><body>${[1, 2, 3, 4, 5, 6].map(header).join("")}</body></html>`,
    );
    const styles = await page.locator(".wm-page-header-title > *").evaluateAll((nodes) =>
      nodes.map((node) => {
        const style = getComputedStyle(node);
        return [
          style.fontSize,
          style.fontWeight,
          style.letterSpacing,
          style.textTransform,
          style.marginBlockEnd,
        ].join(" ");
      }),
    );
    assert.equal(styles.length, 6);
    assert.deepEqual(new Set(styles), new Set([styles[0]]), styles.join(" | "));
    assert.equal(styles[0].split(" ")[0], "28px");
  } finally {
    await browser.close();
  }
});
