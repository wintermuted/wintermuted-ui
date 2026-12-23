import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { axeOptions } from "./helpers/axe.js";
import { listenTestServer } from "../scripts/vite-test-server.mjs";

// Both Mermaid adapters document the Wintermuted theme as optional, so their labels must meet
// 4.5:1 with Mermaid's own styles alone (#205).
test(
  "Mermaid edge labels from both adapters meet 4.5:1 in light and dark without the Wintermuted theme",
  { timeout: 120000 },
  async (t) => {
    const server = await createServer({
      configFile: false,
      root: fileURLToPath(new URL("../", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
      logLevel: "warn",
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const page = await browser.newPage();
      page.setDefaultTimeout(30000);
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(
        `http://127.0.0.1:${server.httpServer.address().port}/browser-tests/fixtures/mermaid-labels.html`,
      );
      await page.waitForFunction(() => typeof window.renderDiagrams === "function");
      await page.addScriptTag({
        content: await readFile(
          createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
          "utf8",
        ),
      });
      assert.equal(
        await page.evaluate(() =>
          getComputedStyle(document.documentElement).getPropertyValue("--wm-color-text"),
        ),
        "",
        "no Wintermuted theme styles are loaded",
      );

      // Light after dark checks that the dark default doesn't stay in Mermaid's global configuration.
      for (const theme of ["dark", "light", "dark"]) {
        await page.evaluate((value) => window.renderDiagrams(value), theme);
        const labels = page.locator(".edgeLabel p", { hasText: "styles" });
        assert.equal(await labels.count(), 2, `${theme}: one labelled edge from each adapter`);

        // Mermaid's light label background is translucent, which axe can't see through inside an SVG, so
        // composite the label's background layers over the page and measure the ratio here.
        const measured = await labels.evaluateAll((nodes) =>
          nodes.map((node) => {
            const rgba = (value) => {
              const [r, g, b, a = 1] = value.match(/[\d.]+/g).map(Number);
              return { r, g, b, a };
            };
            const luminance = (color) => {
              const [r, g, b] = [color.r, color.g, color.b].map((channel) => {
                const value = channel / 255;
                return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const layers = [];
            for (let element = node; element.localName !== "svg"; element = element.parentElement) {
              layers.unshift(rgba(getComputedStyle(element).backgroundColor));
            }
            const page = rgba(getComputedStyle(document.documentElement).backgroundColor);
            const background = layers.reduce(
              (under, layer) => ({
                r: layer.r * layer.a + under.r * (1 - layer.a),
                g: layer.g * layer.a + under.g * (1 - layer.a),
                b: layer.b * layer.a + under.b * (1 - layer.a),
              }),
              page.a ? page : { r: 255, g: 255, b: 255 },
            );
            const [light, dark] = [
              luminance(rgba(getComputedStyle(node).color)),
              luminance(background),
            ].sort((a, b) => b - a);
            return {
              color: getComputedStyle(node).color,
              ratio: Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100,
            };
          }),
        );
        assert.ok(
          measured.every(({ ratio }) => ratio >= 4.5),
          `${theme}: edge-label contrast ${JSON.stringify(measured)}`,
        );
        t.diagnostic(
          `${theme}: ${measured.map(({ color, ratio }) => `${color} at ${ratio}:1`).join(", ")}`,
        );

        if (theme === "dark") {
          const contrast = await page.evaluate(async () => {
            const { passes, incomplete, violations } = await window.axe.run(".edgeLabel p", {
              runOnly: ["color-contrast"],
            });
            return {
              passes: passes
                .flatMap((rule) => rule.nodes)
                .map((node) => node.any[0].data.contrastRatio),
              other: [...incomplete, ...violations]
                .flatMap((rule) => rule.nodes)
                .map((node) => node.any[0].data),
            };
          });
          assert.deepEqual(
            contrast.other,
            [],
            "dark: axe resolves the opaque edge-label background",
          );
          assert.equal(
            contrast.passes.length,
            2,
            `dark: axe edge-label contrast ${contrast.passes.join(", ")}`,
          );
        }

        const violations = await page.evaluate(
          async (options) =>
            (await window.axe.run(document, options)).violations.map(
              ({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`,
            ),
          axeOptions,
        );
        assert.deepEqual(violations, [], `${theme}: axe violations`);

        const backgrounds = await labels.evaluateAll((nodes) =>
          nodes.map((node) => getComputedStyle(node).backgroundColor),
        );
        assert.deepEqual(
          backgrounds,
          Array(2).fill(theme === "dark" ? "rgb(75, 75, 75)" : "rgba(232, 232, 232, 0.8)"),
          `${theme}: the adapters' dark default, or Mermaid's own light background`,
        );
      }
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
