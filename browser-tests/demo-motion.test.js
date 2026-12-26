import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

// WCAG 2.2.2 (#231): demos' spinners and skeletons start with the page and never finish loading,
// so their motion has to stop within 5 seconds. Reduced motion still removes it.
const pages = [
  "react.html",
  "feedback.html",
  "loading-actions.html",
  "loading-continuity.html",
  "toast.html",
  "reference-refresh-action.html",
  "reference-load-status.html",
  "reference-badge.html",
  "reference-alert.html",
  "reference-spinner.html",
  "reference-skeleton.html",
  "reference-progress-bar.html",
  "reference-toast.html",
];
const indicators = ["wm-spin", "wm-skeleton-pulse"];

test(
  "showcase demo animations stop within 5 seconds, and reduced motion removes the indicators",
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
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const page = await context.newPage();
      const seen = new Set();
      const animations = () =>
        page.evaluate(() =>
          document.getAnimations().map((animation) => ({
            name: animation.animationName ?? animation.transitionProperty,
            target:
              animation.effect?.target?.className?.baseVal ??
              animation.effect?.target?.className ??
              "",
            end: animation.effect?.getComputedTiming().endTime ?? 0,
          })),
        );
      for (const file of pages) {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.goto(`${base}${file}`, { waitUntil: "networkidle" });
        for (const { name, target, end } of await animations()) {
          if (indicators.includes(name)) seen.add(name);
          assert.ok(end <= 5000, `${file}: ${name} on .${target} runs for ${end} ms`);
        }
        await page.emulateMedia({ reducedMotion: "reduce" });
        const running = (await animations()).filter(({ name }) => indicators.includes(name));
        assert.deepEqual(running, [], `${file} with reduced motion`);
      }
      assert.deepEqual(
        [...seen].sort(),
        [...indicators].sort(),
        "the pages demonstrate both indicators",
      );
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
