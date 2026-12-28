import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";

const theme = new URL("../packages/ui-theme/", import.meta.url);
const tokens = await readFile(new URL("styles/tokens.css", theme), "utf8");
const labels = await readFile(new URL("styles/components/editorial-label.css", theme), "utf8");
const base = await readFile(new URL("styles/base.css", theme), "utf8");

test(
  "editorial labels wrap, scale and retain readable light/dark text without owning layout or semantics",
  { timeout: 60000 },
  async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
      for (const reset of ["", base]) {
        for (const appearance of ["light", "dark"]) {
          await page.setContent(`<html data-theme="${appearance}"><head><style>
          ${tokens} ${reset} ${labels}
          body { font-family: var(--wm-font-sans); background: var(--wm-color-bg); }
          main { width: 100%; max-width: 18rem; }
          h3 { margin-block: 1rem; padding: 0.25rem; }
          </style></head><body><main>
          <h2>Unchanged section heading</h2>
          <h3 class="wm-editorial-label">Open source projects and cross-disciplinary contributions</h3>
          <span class="wm-editorial-label">${"Internationalization".repeat(5)}</span>
          <p>Ordinary metadata November 2026</p>
          </main></body></html>`);
          const heading = page.getByRole("heading", {
            name: "Open source projects and cross-disciplinary contributions",
            level: 3,
          });
          const baseline = await heading.evaluate((node) => {
            const style = getComputedStyle(node);
            return {
              size: parseFloat(style.fontSize),
              margin: style.marginTop,
              padding: style.paddingTop,
            };
          });
          assert.deepEqual(baseline, { size: 14, margin: "16px", padding: "4px" });
          assert.equal(await page.getByRole("heading", { level: 2 }).count(), 1);
          assert.equal(await page.locator("span").getAttribute("role"), null);
          assert.equal(
            await page.locator("p").evaluate((node) => getComputedStyle(node).textTransform),
            "none",
          );

          for (const size of [16, 32]) {
            await page.evaluate((size) => {
              document.documentElement.style.fontSize = `${size}px`;
            }, size);
            for (const direction of ["ltr", "rtl"]) {
              await page.evaluate((direction) => {
                document.documentElement.dir = direction;
              }, direction);
              const result = await heading.evaluate((node) => {
                const style = getComputedStyle(node);
                const luminance = (color) => {
                  const channels = color
                    .match(/[\d.]+/g)
                    .slice(0, 3)
                    .map((value) => {
                      const channel = Number(value) / 255;
                      return channel <= 0.04045
                        ? channel / 12.92
                        : ((channel + 0.055) / 1.055) ** 2.4;
                    });
                  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
                };
                const foreground = luminance(style.color);
                const background = luminance(getComputedStyle(document.body).backgroundColor);
                return {
                  contrast:
                    (Math.max(foreground, background) + 0.05) /
                    (Math.min(foreground, background) + 0.05),
                  size: parseFloat(style.fontSize),
                  wrapped: node.getBoundingClientRect().height > parseFloat(style.lineHeight) * 2,
                  fits: document.documentElement.scrollWidth <= window.innerWidth,
                };
              });
              assert.ok(result.contrast >= 4.5, `${appearance}: ${result.contrast}`);
              assert.equal(result.size, size * 0.875);
              assert.ok(result.fits, `No overflow at ${size}px in ${direction}`);
              assert.ok(result.wrapped, "Long heading occupies multiple lines");
              assert.ok(
                await page.locator("span").evaluate((node) => {
                  const range = document.createRange();
                  range.selectNodeContents(node);
                  return range.getClientRects().length > 1;
                }),
                "Unbroken label wraps",
              );
            }
          }
          await page.addStyleTag({
            content:
              ".wm-editorial-label { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }",
          });
          assert.ok(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
            "User text-spacing overrides do not clip or overflow labels",
          );
          await page.emulateMedia({ forcedColors: "active" });
          assert.equal(
            await heading.evaluate((node) => getComputedStyle(node).forcedColorAdjust),
            "auto",
          );
          assert.ok(await heading.isVisible());
          await page.emulateMedia({ forcedColors: "none" });
        }
      }
    } finally {
      await browser.close();
    }
  },
);

test(
  "registered typography specimen uses aggregate CSS in both themes and narrow enlarged text",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
      await page.route("https://api.github.com/**", (route) => route.fulfill({ json: [] }));
      await page.goto(
        `http://127.0.0.1:${server.httpServer.address().port}/showcase/typography.html`,
      );
      const specimen = page.locator("[data-editorial-specimen]");
      await specimen.waitFor();
      for (const appearance of ["light", "dark"]) {
        await page.locator("html").evaluate((node, value) => {
          node.dataset.theme = value;
        }, appearance);
        for (const width of [1280, 320]) {
          await page.setViewportSize({ width, height: 1000 });
          const size = width === 320 ? 32 : 16;
          await page.evaluate((value) => {
            document.documentElement.style.fontSize = `${value}px`;
          }, size);
          const label = specimen.locator(".wm-editorial-label").first();
          assert.equal(
            await label.evaluate((node) => getComputedStyle(node).fontSize),
            `${size * 0.875}px`,
          );
          assert.equal(
            await label.evaluate((node) => getComputedStyle(node).textTransform),
            "uppercase",
          );
          assert.ok(
            await specimen.evaluate((node) => {
              const bounds = node.getBoundingClientRect();
              return (
                bounds.width <= window.innerWidth &&
                [...node.querySelectorAll(".wm-editorial-label")].every((label) => {
                  const range = document.createRange();
                  range.selectNodeContents(label);
                  return [...range.getClientRects()].every(
                    (rect) => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1,
                  );
                })
              );
            }),
            "Label text stays inside the showcase specimen",
          );
          if (process.env.WM_SCREENSHOT_DIR) {
            await mkdir(process.env.WM_SCREENSHOT_DIR, { recursive: true });
            await specimen.screenshot({
              path: join(
                process.env.WM_SCREENSHOT_DIR,
                `editorial-label-${appearance}-${width}.png`,
              ),
              animations: "disabled",
            });
          }
        }
      }
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
