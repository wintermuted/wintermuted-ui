import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { settleAnimations } from "./helpers/animations.js";

test(
  "settleAnimations waits on playState, ignores infinite animations and fails instead of hanging",
  { timeout: 30000 },
  async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>
      #fade { transition: opacity 300ms linear; }
      #spin { animation: spin 1s linear infinite; }
      @keyframes spin { to { rotate: 1turn; } }
    </style><main><p id="fade">Fade</p><p id="spin">Spin</p></main>`);
      // Reproduce animations whose `finished` promise never resolves after they end.
      await page.evaluate(() =>
        Object.defineProperty(Animation.prototype, "finished", {
          get: () => new Promise(() => {}),
        }),
      );
      await page.evaluate(() => {
        const fade = document.getElementById("fade");
        getComputedStyle(fade).opacity;
        fade.style.opacity = "0";
        if (!fade.getAnimations().length) throw new Error("expected a running transition");
      });
      await settleAnimations(page);
      assert.equal(
        await page.locator("#fade").evaluate((node) => getComputedStyle(node).opacity),
        "0",
      );
      await settleAnimations(page, { within: page.locator("main") });

      await page
        .locator("#fade")
        .evaluate((node) => node.animate([{ opacity: 1 }, { opacity: 0 }], 10000).pause());
      await assert.rejects(
        settleAnimations(page, { timeout: 500 }),
        /^Error: Animations did not finish within 500 ms: Animation on P \(paused\)$/,
      );
    } finally {
      await browser.close();
    }
  },
);
