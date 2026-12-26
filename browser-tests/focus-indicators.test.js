import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const root = new URL("../packages/ui-theme/styles/", import.meta.url);
const sheets = await Promise.all(
  [
    "tokens.css",
    "base.css",
    "components/button.css",
    "components/code-block.css",
    "components/tab-bar.css",
    "components/layout.css",
    "components/nav.css",
  ].map((file) => readFile(new URL(file, root), "utf8")),
);

const markup = `
  <main>
    <p><label><input id="checkbox" type="checkbox"> Bare checkbox</label></p>
    <p><label><input id="radio" type="radio" name="choice"> Bare radio button</label></p>
    <p>
      <button id="btn" class="btn" type="button">Legacy button</button>
      <button id="btn-neutral" class="btn btn-primary-neutral" type="button">Primary Neutral</button>
      <button id="wm-btn-neutral" class="wm-btn wm-btn-primary-neutral" type="button">Primary Neutral</button>
    </p>
    <div class="code-sample" data-lang="html">
      <button id="copy" class="code-copy-btn" type="button">Copy</button>
      <pre class="code-block" tabindex="0" role="region" aria-label="HTML code sample"><code>&lt;p&gt;Hello&lt;/p&gt;</code></pre>
    </div>
    <div class="wm-tab-bar" role="tablist" aria-label="Service">
      <button id="tab-active" class="wm-tab-btn wm-tab-btn-active" type="button" role="tab" aria-selected="true">All</button>
      <button id="tab" class="wm-tab-btn" type="button" role="tab" aria-selected="false">Max</button>
      <button class="wm-tab-btn" type="button" role="tab" aria-selected="false">Bus</button>
    </div>
  </main>
  <header class="wm-docs-topbar">
    <div class="wm-docs-topbar-inner">
      <nav class="wm-docs-topbar-nav" aria-label="Docs">
        <a id="topbar-link" class="wm-docs-topbar-link" href="#a">Components</a>
        <a class="wm-docs-topbar-link is-active" href="#b" aria-current="page">Layout</a>
        <a id="topbar-devdocs" class="wm-docs-topbar-link-devdocs" href="#c">Administration</a>
      </nav>
    </div>
  </header>`;

// Outlines can be drawn up to 6px outside an edge or 4px inside it.
const outside = 6;
const inside = 4;

/**
 * Returns, for each side of the target, the share of positions along the middle half of that
 * edge where some pixel near the edge changed by at least 3:1 between the two screenshots.
 */
async function changedSides(page, before, after, box) {
  return page.evaluate(
    async ({ before, after, box, outside, inside }) => {
      const decode = async (base64) => {
        const image = new Image();
        image.src = `data:image/png;base64,${base64}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height);
      };
      const [a, b] = await Promise.all([decode(before), decode(after)]);
      const channel = (value) => {
        const v = value / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      const luminance = (data, i) =>
        0.2126 * channel(data[i]) + 0.7152 * channel(data[i + 1]) + 0.0722 * channel(data[i + 2]);
      const changed = (x, y) => {
        if (x < 0 || y < 0 || x >= a.width || y >= a.height) return false;
        const i = (y * a.width + x) * 4;
        const [l1, l2] = [luminance(a.data, i), luminance(b.data, i)];
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) >= 3;
      };
      const share = (from, to, hit) => {
        let hits = 0;
        let total = 0;
        for (let p = Math.ceil(from); p <= Math.floor(to); p += 1) {
          total += 1;
          if (hit(p)) hits += 1;
        }
        return total ? hits / total : 0;
      };
      const across = (from, to, hit) => {
        for (let q = Math.floor(from); q <= Math.ceil(to); q += 1) if (hit(q)) return true;
        return false;
      };
      const { x, y, width, height } = box;
      const [x1, x2] = [x + width * 0.25, x + width * 0.75];
      const [y1, y2] = [y + height * 0.25, y + height * 0.75];
      return {
        top: share(x1, x2, (col) => across(y - outside, y + inside, (row) => changed(col, row))),
        bottom: share(x1, x2, (col) =>
          across(y + height - inside, y + height + outside, (row) => changed(col, row)),
        ),
        left: share(y1, y2, (row) => across(x - outside, x + inside, (col) => changed(col, row))),
        right: share(y1, y2, (row) =>
          across(x + width - inside, x + width + outside, (col) => changed(col, row)),
        ),
      };
    },
    { before, after, box, outside, inside },
  );
}

const targets = [
  ["#checkbox", "bare checkbox"],
  ["#radio", "bare radio button"],
  ["#btn", "legacy .btn"],
  ["#btn-neutral", ".btn-primary-neutral"],
  ["#wm-btn-neutral", ".wm-btn-primary-neutral"],
  ["#copy", "code block Copy button"],
  ["#tab-active", "selected tab in a bare .wm-tab-bar"],
  ["#tab", "tab in a bare .wm-tab-bar"],
  ["#topbar-link", "top-bar pill link"],
  ["#topbar-devdocs", "top-bar devdocs link"],
];

test(
  "keyboard focus draws a whole indicator of at least 3:1 around theme controls",
  { timeout: 120000 },
  async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
      const failures = [];
      for (const mode of ["light", "dark", "forced colors"]) {
        const theme = mode === "dark" ? "dark" : "light";
        await page.emulateMedia({ forcedColors: mode === "forced colors" ? "active" : "none" });
        for (const [selector, name] of targets) {
          await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}" style="color-scheme: ${theme}">
            <head><title>Focus indicators</title><style>${sheets.join("\n")}
            *, *::before, *::after { transition: none !important; }
            body { padding: 24px; }
            /* base.css stretches every input; applications size bare checkboxes and radios, as .wm-checkbox does. */
            input:is([type="checkbox"], [type="radio"]) { width: auto; }
            .code-sample { max-width: 360px; margin-block: 16px; }
            .wm-docs-topbar { margin-block-start: 16px; }
            </style></head><body>${markup}</body></html>`);
          await page.mouse.move(890, 690);
          const target = page.locator(selector);
          const box = await target.boundingBox();
          const clip = {
            x: Math.floor(box.x) - outside - 2,
            y: Math.floor(box.y) - outside - 2,
            width: Math.ceil(box.width) + 2 * outside + 4,
            height: Math.ceil(box.height) + 2 * outside + 4,
          };
          const before = (await page.screenshot({ clip })).toString("base64");
          let focused = false;
          for (let step = 0; step < 30 && !focused; step += 1) {
            await page.keyboard.press("Tab");
            focused = await target.evaluate((node) => node === document.activeElement);
          }
          assert.ok(focused, `${mode}: Tab reaches the ${name}`);
          assert.ok(
            await target.evaluate((node) => node.matches(":focus-visible")),
            `${mode}: the ${name} matches :focus-visible`,
          );
          const after = (await page.screenshot({ clip })).toString("base64");
          const sides = await changedSides(page, before, after, {
            x: box.x - clip.x,
            y: box.y - clip.y,
            width: box.width,
            height: box.height,
          });
          const weak = Object.entries(sides).filter(([, value]) => value < 0.9);
          if (weak.length) {
            failures.push(
              `${mode}: ${name} ${weak.map(([side, value]) => `${side} ${Math.round(value * 100)}%`).join(", ")}`,
            );
          }
        }
      }
      assert.deepEqual(failures, [], "sides where under 90% of the edge changed by 3:1");
    } finally {
      await browser.close();
    }
  },
);
