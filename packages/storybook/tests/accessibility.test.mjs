import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { accessible } from "./accessibility.mjs";

test("the isolated scanner enforces WCAG 2.2 and propagates scan errors", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<main id="storybook-root" lang="en">
      <button style="width:10px;height:10px;padding:0;font-size:6px">A</button><button style="width:10px;height:10px;padding:0;font-size:6px">B</button>
    </main>`);
    await page.evaluate(() => {
      window.axe = { addonSentinel: true };
    });
    await assert.rejects(accessible(page, "undersized adjacent targets"), /target-size/);
    assert.equal(
      await page.evaluate(() => window.axe.addonSentinel),
      true,
      "Do not replace the addon instance",
    );
    await page.evaluate(() => {
      window.wmFirstGateAxe = window.wmStorybookGateAxe;
      for (const button of document.querySelectorAll("button")) {
        button.style.width = "44px";
        button.style.height = "44px";
        button.style.fontSize = "16px";
      }
    });
    await accessible(page, "corrected targets");
    assert.equal(
      await page.evaluate(() => window.wmFirstGateAxe === window.wmStorybookGateAxe),
      true,
      "Reuse one scanner in the document",
    );
    await page.evaluate(() => {
      window.wmStorybookGateAxe.run = async () => {
        throw new Error("Intentional scanner failure");
      };
    });
    await assert.rejects(accessible(page, "scanner failure"), /Intentional scanner failure/);
  } finally {
    await browser.close();
  }
});
