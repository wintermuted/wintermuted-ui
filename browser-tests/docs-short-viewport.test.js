import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium, devices } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

// WCAG 1.4.10 and 2.4.11: the docs header, footer, Menu tab and outline tab must leave the page and the
// focused control visible at 400% zoom (320 × 256 CSS px), on a phone and on a desktop (#216).
const environments = [
  ["400% zoom", { viewport: { width: 320, height: 256 } }, 0.1],
  ["phone", devices["Pixel 7"], 0.2],
  ["desktop", { viewport: { width: 1280, height: 1024 } }, 0.15],
];

function coveredFocus() {
  const node = document.activeElement;
  if (!node || node === document.body) return null;
  const rect = node.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const name = `${node.tagName.toLowerCase()} "${(node.getAttribute("aria-label") || node.textContent || "").trim().slice(0, 40)}"`;
  if (rect.bottom <= 0 || rect.top >= innerHeight) return `${name} is outside the view`;
  for (const bar of document.querySelectorAll(
    ".docs-topbar, .docs-site-footer, .docs-outline-rail, body > .docs-sidebar-toggle",
  )) {
    if (bar.contains(node) || !["fixed", "sticky"].includes(getComputedStyle(bar).position))
      continue;
    const cover = bar.getBoundingClientRect();
    if (
      rect.left >= cover.left &&
      rect.right <= cover.right &&
      rect.top >= cover.top &&
      rect.bottom <= cover.bottom
    ) {
      return `${name} is under ${bar.className}`;
    }
  }
  return null;
}

test(
  "docs bars leave the page and focused controls visible at 400% zoom, on a phone and on a desktop",
  { timeout: 240000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
      logLevel: "warn",
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      for (const [label, options, limit] of environments) {
        const context = await browser.newContext(options);
        await context.route(externalRequests, (route) =>
          route.fulfill({ body: "", contentType: "text/plain" }),
        );
        const page = await context.newPage();
        for (const file of ["tables.html", "accordion.html"]) {
          await page.goto(`${base}${file}`);
          await page.waitForFunction(
            () =>
              document.documentElement.style.getPropertyValue("--docs-topbar-height") &&
              document.querySelector(".docs-outline-rail"),
          );
          await page.evaluate(() => scrollTo({ top: 600, behavior: "instant" }));
          const layout = await page.evaluate(() => {
            const visible = (selector) => {
              const rect = document.querySelector(selector).getBoundingClientRect();
              return Math.max(0, Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top));
            };
            const rail = document.querySelector(".docs-outline-rail").getBoundingClientRect();
            const main = document.querySelector(".docs-main").getBoundingClientRect();
            return {
              covered: (visible(".docs-topbar") + visible(".docs-site-footer")) / innerHeight,
              railOverlap: innerWidth <= 1200 ? main.right - rail.left : 0,
            };
          });
          assert.ok(
            layout.covered <= limit,
            `${label} ${file}: after scrolling, the header and footer cover ${Math.round(layout.covered * 100)}% of the view`,
          );
          assert.ok(
            layout.railOverlap <= 0,
            `${label} ${file}: the outline tab covers ${layout.railOverlap}px of the content`,
          );

          await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
          const covered = new Set();
          for (const key of [...Array(60).fill("Tab"), ...Array(60).fill("Shift+Tab")]) {
            await page.keyboard.press(key);
            const problem = await page.evaluate(coveredFocus);
            if (problem) covered.add(`${key}: ${problem}`);
          }
          assert.deepEqual([...covered], [], `${label} ${file}: focused controls stay visible`);
        }
        await context.close();
      }
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
