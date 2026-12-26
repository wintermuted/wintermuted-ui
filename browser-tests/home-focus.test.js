import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

test(
  "every focus stop on the home page shows a whole focus outline in light and dark",
  { timeout: 180000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const url = `http://127.0.0.1:${server.httpServer.address().port}/showcase/index.html`;
      for (const theme of ["light", "dark"]) {
        const context = await browser.newContext({
          viewport: { width: 1440, height: 1000 },
          colorScheme: theme,
        });
        await context.route(externalRequests, (route) =>
          route.fulfill({ body: "", contentType: "text/plain" }),
        );
        await context.route("**/releases/index.json", (route) =>
          route.fulfill({ json: { schemaVersion: 1, snapshots: [] } }),
        );
        const page = await context.newPage();
        await page.goto(url);
        await page.waitForFunction(
          (value) =>
            document.documentElement.dataset.theme === value &&
            document.querySelector("[data-home-component-code] .token.tag"),
          theme,
        );
        await page.locator(".home-main h1").evaluate((node) => {
          node.tabIndex = -1;
          node.focus();
        });
        const stops = new Map();
        for (let step = 0; step < 150; step += 1) {
          await page.keyboard.press("Tab");
          const stop = await page.evaluate(() => {
            const node = document.activeElement;
            if (!node.closest(".home-main")) return null;
            node.scrollIntoView({ block: "center" });
            const style = getComputedStyle(node);
            const label = (node.getAttribute("aria-label") || node.textContent)
              .trim()
              .replace(/\s+/g, " ")
              .slice(0, 40);
            const name = `${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ""} "${label}"`;
            if (style.outlineStyle === "none" || parseFloat(style.outlineWidth) < 2)
              return { name, problem: "no outline" };
            // The outline's outer edge, from the border box, its offset and its width.
            const grow = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
            const box = node.getBoundingClientRect();
            const outline = {
              left: box.left - grow,
              top: box.top - grow,
              right: box.right + grow,
              bottom: box.bottom + grow,
            };
            const cuts = [];
            for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
              const { overflowX, overflowY } = getComputedStyle(ancestor);
              if (overflowX === "visible" && overflowY === "visible") continue;
              // A container that hides or scrolls overflow clips at its padding box.
              const rect = ancestor.getBoundingClientRect();
              const left = rect.left + ancestor.clientLeft;
              const top = rect.top + ancestor.clientTop;
              const clip = {
                left,
                top,
                right: left + ancestor.clientWidth,
                bottom: top + ancestor.clientHeight,
              };
              const sides = [
                outline.left < clip.left - 0.5 && "left",
                outline.top < clip.top - 0.5 && "top",
                outline.right > clip.right + 0.5 && "right",
                outline.bottom > clip.bottom + 0.5 && "bottom",
              ].filter(Boolean);
              if (sides.length)
                cuts.push(
                  `${ancestor.tagName.toLowerCase()}.${[...ancestor.classList].join(".")} clips ${sides.join(", ")}`,
                );
            }
            return { name, id: node.id, className: node.className, problem: cuts.join("; ") };
          });
          if (!stop) break;
          stops.set(stop.name, stop);
        }
        const reached = [...stops.values()];
        for (const [selector, name] of [
          [".home-collage-viewport", "the preview collage link"],
          ["#home-data", "the workbench tab panel"],
          ["#home-component-buttons", "the component tab panel"],
        ]) {
          assert.ok(
            reached.some((stop) =>
              selector.startsWith("#")
                ? `#${stop.id}` === selector
                : String(stop.className).includes(selector.slice(1)),
            ),
            `${theme}: Tab reaches ${name}`,
          );
        }
        assert.ok(
          reached.length >= 20,
          `${theme}: Tab walks the home page (${reached.length} stops)`,
        );
        assert.deepEqual(
          reached.filter((stop) => stop.problem).map((stop) => `${stop.name}: ${stop.problem}`),
          [],
          `${theme}: focus outlines that are missing or clipped`,
        );
        await context.close();
      }
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
