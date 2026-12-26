import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";
import { starterPresets } from "../packages/showcase/src/examples/theme-playground-presets.js";

// WCAG 1.4.1: a selected tab, toggle-group button or status toggle needs a cue besides its hue (#222).
const examples = {
  "navigation.html": [
    {
      selected: ".tab-bar .tab-btn-active",
      other: ".tab-bar .tab-btn:not(.tab-btn-active)",
      cue: "bar",
    },
    {
      selected: ".wm-tab-bar .wm-tab-btn-active",
      other: ".wm-tab-bar .wm-tab-btn:not(.wm-tab-btn-active)",
      cue: "bar",
    },
    {
      selected: ".status-toggle-btn-active",
      other: ".status-toggle-btn:not(.status-toggle-btn-active)",
      cue: "check",
    },
  ],
  "toggle-group.html": [
    {
      selected: ".wm-toggle-group-btn-active",
      other: ".wm-toggle-group-btn:not(.wm-toggle-group-btn-active)",
      cue: "bar",
    },
  ],
};

function luminance(color) {
  const srgb = color.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/);
  const values = srgb
    ? srgb.slice(1, 4).map((value) => Number(value) * 255)
    : color
        .match(/[\d.]+/g)
        .slice(0, 3)
        .map(Number);
  const [r, g, b] = values.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(first, second) {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

test(
  "selected tabs, toggle-group buttons and status toggles show a cue besides hue in every palette",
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
      for (const theme of ["light", "dark"]) {
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
        await context.route(externalRequests, (route) =>
          route.fulfill({ body: "", contentType: "text/plain" }),
        );
        await context.addInitScript(
          (value) => localStorage.setItem("wm-showcase-theme", value),
          theme,
        );
        const page = await context.newPage();
        for (const [file, cases] of Object.entries(examples)) {
          await page.goto(`${base}${file}`);
          await page.waitForFunction(
            (value) => document.documentElement.dataset.theme === value,
            theme,
          );
          await page.locator("#site-palette:not([disabled])").waitFor({ state: "attached" });
          for (const preset of starterPresets) {
            await page.evaluate((id) => {
              const select = document.getElementById("site-palette");
              select.value = id;
              select.dispatchEvent(new Event("change"));
            }, preset.id);
            const accent = preset.themes?.[theme]?.["--wm-color-accent"];
            if (accent) {
              assert.equal(
                await page.evaluate(() =>
                  getComputedStyle(document.documentElement)
                    .getPropertyValue("--wm-color-accent")
                    .trim(),
                ),
                accent,
                `${preset.id}/${theme} palette applies`,
              );
            }
            for (const example of cases) {
              const label = `${file} ${example.selected} ${preset.id}/${theme}`;
              const read = (selector) =>
                page
                  .locator(selector)
                  .first()
                  .evaluate((node) => {
                    const style = getComputedStyle(node);
                    const before = getComputedStyle(node, "::before");
                    return {
                      background: style.backgroundColor,
                      boxShadow: style.boxShadow,
                      content: before.content,
                      mask: before.maskImage,
                      mark: before.backgroundColor,
                      width: parseFloat(before.width),
                    };
                  });
              const [selected, other] = await Promise.all([
                read(example.selected),
                read(example.other),
              ]);
              assert.match(
                selected.background,
                /^(rgb\(|color\(srgb [\d.]+ [\d.]+ [\d.]+\)$)/,
                `${label} has an opaque fill`,
              );
              if (example.cue === "bar") {
                const bar = selected.boxShadow.match(/^(.+\)) 0px -2px 0px 0px inset$/);
                assert.ok(bar, `${label} has a bottom bar: ${selected.boxShadow}`);
                assert.equal(other.boxShadow, "none", `${label} unselected items have no bar`);
                assert.ok(
                  contrast(bar[1], selected.background) >= 3,
                  `${label} bar contrast ${contrast(bar[1], selected.background).toFixed(2)}:1`,
                );
              } else {
                assert.ok(
                  selected.content === '""' && selected.mask.includes("svg") && selected.width > 0,
                  `${label} has a check mark`,
                );
                assert.equal(other.content, "none", `${label} unselected items have no check mark`);
                assert.ok(
                  contrast(selected.mark, selected.background) >= 3,
                  `${label} check mark contrast ${contrast(selected.mark, selected.background).toFixed(2)}:1`,
                );
              }
            }
          }
        }
        await context.close();
      }
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
