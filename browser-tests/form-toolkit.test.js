import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { settleAnimations } from "./helpers/animations.js";
import { axeOptions } from "./helpers/axe.js";

const axeSource = await readFile(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);

test(
  "form toolkit preserves native keyboard, validation, reset and light/dark responsive styling",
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
      const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route("https://api.github.com/**", (route) => route.fulfill({ json: [] }));
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/showcase/react.html`);
      const section = page.locator("#form-toolkit");
      const form = section.locator("form");
      const terms = form.getByRole("checkbox", { name: "Accept terms" });
      const notes = form.getByRole("textbox", { name: "Project notes" });
      const contact = form.getByRole("radiogroup", { name: "Contact method" });
      const email = contact.getByRole("radio", { name: "Email" });
      const sms = contact.getByRole("radio", { name: "SMS" });
      const toggle = form.getByRole("switch", { name: "Email notifications" });
      const slider = form.getByRole("slider", { name: "Volume" });
      await terms.waitFor();
      await form.getByRole("button", { name: "Save preferences" }).click();
      assert.equal(await terms.evaluate((node) => node.validity.valueMissing), true);
      assert.equal(await form.getByRole("status").textContent(), "");
      await notes.fill("Unsaved\nmultiline notes");
      await terms.focus();
      await page.keyboard.press("Space");
      assert.equal(await terms.isChecked(), true);
      await email.focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await sms.isChecked(), true, "Native arrow navigation skips the disabled radio");
      assert.equal(await sms.evaluate((node) => node === document.activeElement), true);
      await toggle.focus();
      await page.keyboard.press("Space");
      assert.equal(await toggle.isChecked(), false);
      await slider.focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await slider.inputValue(), "30");
      assert.equal(
        await slider.evaluate((node) => node.style.getPropertyValue("--wm-slider-progress")),
        "30%",
      );
      assert.equal(await form.getByText("Current volume: 30%").count(), 1);
      await page.keyboard.press("End");
      assert.equal(await slider.inputValue(), "100");
      await page.keyboard.press("Home");
      assert.equal(await slider.inputValue(), "0");
      await form.getByRole("button", { name: "Save preferences" }).click();
      assert.equal(
        await form.getByRole("status").textContent(),
        "Saved sms preferences at 0% volume.",
      );
      await form.getByRole("button", { name: "Reset preferences" }).click();
      assert.equal(await notes.inputValue(), "A short project note.");
      assert.equal(await terms.isChecked(), false);
      assert.equal(await email.isChecked(), true);
      assert.equal(await toggle.isChecked(), true);
      assert.equal(await slider.inputValue(), "25");
      // Native reset restores the value before Slider's next-task fill synchronization.
      await page.waitForFunction(() => {
        const input = document.querySelector('#form-toolkit input[type="range"]');
        return (
          input.value === "25" && input.style.getPropertyValue("--wm-slider-progress") === "25%"
        );
      });
      assert.equal(
        await slider.evaluate((node) => node.style.getPropertyValue("--wm-slider-progress")),
        "25%",
      );
      const invalid = section.getByRole("radiogroup", { name: "Required contact method" });
      assert.equal(await invalid.getAttribute("aria-invalid"), "true");
      assert.equal(
        await invalid.getByRole("radio", { name: "Email" }).getAttribute("aria-describedby"),
        await invalid.getAttribute("aria-describedby"),
      );
      await page.addScriptTag({ content: axeSource });
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });
      for (const theme of ["light", "dark"]) {
        await page.getByRole("combobox", { name: "Appearance", exact: true }).selectOption(theme);
        await page.locator(`html[data-theme="${theme}"]`).waitFor({ state: "attached" });
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 1100 });
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
            true,
          );
          for (const control of [notes, slider]) {
            assert.equal(
              await control.evaluate((node) => {
                const rect = node.getBoundingClientRect();
                return rect.left >= 0 && rect.right <= innerWidth;
              }),
              true,
            );
          }
          await terms.focus();
          await page.keyboard.press("Tab");
          await page.keyboard.press("Shift+Tab");
          assert.equal(
            await terms.evaluate((node) => getComputedStyle(node).outlineStyle),
            "solid",
          );
          await settleAnimations(page, { within: section });
          const violations = await page.evaluate(
            async (options) =>
              (await window.axe.run("#form-toolkit", options)).violations.map((item) => ({
                id: item.id,
                targets: item.nodes.map((node) => node.target),
              })),
            axeOptions,
          );
          assert.deepEqual(violations, [], `Form toolkit axe findings (${theme}, ${width})`);
          if (artifacts)
            await section.screenshot({
              path: join(artifacts, `form-toolkit-${theme}-${width}.png`),
            });
        }
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(
        await toggle
          .locator("..")
          .locator(".wm-toggle-track")
          .evaluate((node) => getComputedStyle(node).transitionDuration),
        "0s",
      );
      assert.equal(
        await slider.evaluate((node) => getComputedStyle(node).transitionDuration),
        "0s",
      );
      assert.deepEqual(errors, []);
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
