import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

async function focused(locator) {
  assert.ok(
    await locator.evaluate((node) => node === document.activeElement),
    "Expected keyboard focus",
  );
}

async function styles(locator, names) {
  return locator.evaluate((node, names) => {
    const style = getComputedStyle(node);
    return Object.fromEntries(names.map((name) => [name, style[name]]));
  }, names);
}

test(
  "direction-aware controls retain native behavior and visible forced-colors states",
  { timeout: 120000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const page = await browser.newPage();
      page.setDefaultTimeout(10000);
      await page.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      await page.goto(
        `http://127.0.0.1:${server.httpServer.address().port}/showcase/direction-contrast.html`,
      );
      await page.getByLabel("Demo direction", { exact: true }).waitFor();
      const region = page.locator("[data-direction-demo]");
      const main = page.getByRole("tablist", { name: "Inherited views" });
      const nested = page.getByRole("tablist", { name: "Nested views" });

      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        for (const theme of ["light", "dark"]) {
          await page.locator("html").evaluate((node, theme) => (node.dataset.theme = theme), theme);
          for (const forcedColors of ["none", "active"]) {
            await page.emulateMedia({ forcedColors });
            assert.equal(
              await page.evaluate(() => matchMedia("(forced-colors: active)").matches),
              forcedColors === "active",
            );
            for (const direction of ["ltr", "rtl"]) {
              await page.getByLabel("Demo direction", { exact: true }).selectOption(direction);
              assert.equal((await styles(main, ["direction"])).direction, direction);
              assert.equal(
                (await styles(nested, ["direction"])).direction,
                direction === "rtl" ? "ltr" : "rtl",
              );
              for (const [tabs, prefix, rtl] of [
                [main, "Inherited", direction === "rtl"],
                [nested, "Nested", direction !== "rtl"],
              ]) {
                const summary = tabs.getByRole("tab", { name: `${prefix} summary` });
                const details = tabs.getByRole("tab", { name: `${prefix} details` });
                const history = tabs.getByRole("tab", { name: `${prefix} history` });
                await summary.focus();
                await page.keyboard.press("Home");
                const note = page.getByLabel(`${prefix} retained note`, { exact: true });
                await note.fill("Retained after navigation");
                await summary.focus();
                await page.keyboard.press(rtl ? "ArrowLeft" : "ArrowRight");
                await focused(details);
                assert.equal(await details.getAttribute("aria-selected"), "true");
                assert.equal(await note.count(), 1);
                assert.equal(await note.isVisible(), false);
                await page.keyboard.press(rtl ? "ArrowLeft" : "ArrowRight");
                await focused(history);
                await page.keyboard.press(rtl ? "ArrowLeft" : "ArrowRight");
                await focused(summary);
                assert.equal(await note.inputValue(), "Retained after navigation");
                await page.keyboard.press(rtl ? "ArrowRight" : "ArrowLeft");
                await focused(history);
                await page.keyboard.press("Home");
                await focused(summary);
                await page.keyboard.press("End");
                await focused(history);
                const border = await styles(summary, ["borderLeftWidth", "borderRightWidth"]);
                assert.equal(border[rtl ? "borderLeftWidth" : "borderRightWidth"], "1px");
                assert.equal(border[rtl ? "borderRightWidth" : "borderLeftWidth"], "0px");
                if (forcedColors === "active") {
                  assert.equal(
                    (await styles(history, ["textDecorationLine"])).textDecorationLine,
                    "underline",
                  );
                  assert.equal((await styles(history, ["outlineStyle"])).outlineStyle, "solid");
                }
              }
              const first = region.getByRole("button", { name: "First action", exact: true });
              const last = region.getByRole("button", { name: "Last action", exact: true });
              assert.equal(
                (
                  await styles(first, [
                    direction === "rtl" ? "borderTopRightRadius" : "borderTopLeftRadius",
                  ])
                )[direction === "rtl" ? "borderTopRightRadius" : "borderTopLeftRadius"],
                "4px",
              );
              assert.equal((await styles(last, ["marginInlineStart"])).marginInlineStart, "-1px");
              const card = region.locator(".wm-card");
              const cardBorder = await styles(card, ["borderLeftWidth", "borderRightWidth"]);
              assert.equal(
                cardBorder[direction === "rtl" ? "borderRightWidth" : "borderLeftWidth"],
                "4px",
              );
              assert.equal(
                (await styles(region.locator(".wm-stat-card"), ["textAlign"])).textAlign,
                "start",
              );
              if (width === 1440) {
                const aside = await styles(region.locator("aside"), [
                  "borderLeftWidth",
                  "borderRightWidth",
                  "paddingInlineEnd",
                ]);
                assert.equal(
                  aside[direction === "rtl" ? "borderLeftWidth" : "borderRightWidth"],
                  "1px",
                );
                assert.equal(aside.paddingInlineEnd, "16px");
              }
              const checkbox = region.getByRole("switch", { name: "Show archived records" });
              await checkbox.focus();
              if (await checkbox.isChecked()) await page.keyboard.press("Space");
              await page.waitForFunction(
                () =>
                  getComputedStyle(document.querySelector(".wm-toggle-thumb")).insetInlineStart ===
                  "2px",
              );
              const thumbPosition = () =>
                region.locator(".wm-toggle-thumb").evaluate((node) => ({
                  x: node.getBoundingClientRect().x,
                  track: node.parentElement.getBoundingClientRect().x,
                }));
              const off = await thumbPosition();
              await checkbox.focus();
              await page.keyboard.press("Space");
              assert.equal(await checkbox.isChecked(), true);
              await page.waitForFunction(
                () =>
                  parseFloat(
                    getComputedStyle(document.querySelector(".wm-toggle-thumb")).insetInlineStart,
                  ) > 2,
              );
              const on = await thumbPosition();
              assert.ok(
                direction === "rtl"
                  ? on.x - on.track < off.x - off.track
                  : on.x - on.track > off.x - off.track,
                JSON.stringify({ direction, off, on }),
              );
              if (forcedColors === "active") {
                assert.equal(
                  (await styles(region.locator(".wm-toggle-track"), ["outlineStyle"])).outlineStyle,
                  "solid",
                );
                const selected = region.getByRole("button", { name: "Summary", exact: true });
                assert.equal(
                  (await styles(selected, ["textDecorationLine"])).textDecorationLine,
                  "underline",
                );
                const invalid = region.getByLabel("Record title", { exact: true });
                await invalid.focus();
                assert.equal(
                  (await styles(invalid, ["outlineStyle", "borderTopStyle"])).outlineStyle,
                  "solid",
                );
                assert.equal((await styles(invalid, ["borderTopStyle"])).borderTopStyle, "dashed");
                const chip = region.locator(".wm-toggle-group-swatch").first();
                assert.equal(
                  (await styles(chip, ["backgroundColor", "forcedColorAdjust"])).backgroundColor,
                  "rgb(42, 74, 138)",
                );
                assert.equal((await styles(chip, ["forcedColorAdjust"])).forcedColorAdjust, "none");
              }
            }
          }
        }
      }

      for (const direction of ["ltr", "rtl"]) {
        await page.getByLabel("Demo direction", { exact: true }).selectOption(direction);
        for (const forcedColors of ["none", "active"]) {
          await page.emulateMedia({ forcedColors });
          const terms = region.getByRole("checkbox", { name: "Accept record terms" });
          await terms.focus();
          await page.keyboard.press("Space");
          assert.equal(await terms.isChecked(), false);
          await page.keyboard.press("Space");
          assert.equal(await terms.isChecked(), true);
          const contact = region.getByRole("radiogroup", { name: "Record contact" });
          await contact.getByRole("radio", { name: "Email" }).focus();
          await page.keyboard.press("ArrowDown");
          const sms = contact.getByRole("radio", { name: "SMS" });
          await focused(sms);
          assert.equal(await sms.isChecked(), true);
          await page.keyboard.press("ArrowUp");
          assert.equal(await contact.getByRole("radio", { name: "Email" }).isChecked(), true);
          const slider = region.getByRole("slider", { name: "Record volume" });
          await slider.focus();
          await page.keyboard.press("Home");
          await page.keyboard.press(direction === "rtl" ? "ArrowLeft" : "ArrowRight");
          assert.equal(await slider.inputValue(), "5");
          assert.equal(
            await slider.evaluate((node) => node.style.getPropertyValue("--wm-slider-progress")),
            "5%",
          );
          if (forcedColors === "active") {
            assert.equal((await styles(slider, ["appearance", "outlineStyle"])).appearance, "auto");
            assert.equal((await styles(slider, ["outlineStyle"])).outlineStyle, "solid");
            for (const control of [terms, sms]) {
              await control.evaluate((node) => node.setAttribute("aria-invalid", "true"));
              assert.equal((await styles(control, ["outlineStyle"])).outlineStyle, "dashed");
              await control.evaluate((node) => node.removeAttribute("aria-invalid"));
            }
            assert.equal(
              (await styles(contact.getByRole("radio", { name: "Unavailable" }), ["opacity"]))
                .opacity,
              "1",
            );
            const toggle = region.getByRole("switch", { name: "Show archived records" });
            await toggle.evaluate((node) => node.setAttribute("aria-invalid", "true"));
            assert.equal(
              (await styles(region.locator(".wm-toggle-track"), ["borderTopStyle"])).borderTopStyle,
              "dashed",
            );
            await toggle.evaluate((node) => node.removeAttribute("aria-invalid"));
          } else {
            assert.equal((await styles(slider, ["appearance"])).appearance, "none");
            for (let i = 0; i < 9; i++)
              await page.keyboard.press(direction === "rtl" ? "ArrowLeft" : "ArrowRight");
            assert.equal(await slider.inputValue(), "50");
            await slider.evaluate((node) =>
              node.scrollIntoView({ block: "center", behavior: "instant" }),
            );
            const image = (await slider.screenshot()).toString("base64");
            const pixels = await slider.evaluate(async (node, image) => {
              // Chromium does not expose native range pseudo-element computed styles.
              const picture = new Image();
              picture.src = `data:image/png;base64,${image}`;
              await picture.decode();
              const canvas = document.createElement("canvas");
              canvas.width = picture.width;
              canvas.height = picture.height;
              const context = canvas.getContext("2d");
              context.drawImage(picture, 0, 0);
              const sample = (fraction) => [
                ...context.getImageData(
                  Math.floor(canvas.width * fraction),
                  Math.floor(canvas.height / 2),
                  1,
                  1,
                ).data,
              ];
              const left = sample(0.25),
                right = sample(0.75);
              const color = (token) => {
                context.fillStyle = getComputedStyle(node).getPropertyValue(token);
                context.fillRect(0, 0, 1, 1);
                return [...context.getImageData(0, 0, 1, 1).data];
              };
              return { left, right, on: color("--wm-control-on"), off: color("--wm-control-off") };
            }, image);
            assert.deepEqual(pixels.left, direction === "rtl" ? pixels.off : pixels.on);
            assert.deepEqual(pixels.right, direction === "rtl" ? pixels.on : pixels.off);
            await slider.focus();
            await page.keyboard.press("Home");
            await page.keyboard.press(direction === "rtl" ? "ArrowLeft" : "ArrowRight");
          }
          const notes = region.getByRole("textbox", { name: "Record notes" });
          await notes.fill("Retained multiline\nnotes");
          for (const [density, height, padding, gap] of [
            ["compact", "36px", "4px", "4px"],
            ["comfortable", "48px", "10px", "12px"],
            ["default", "44px", "8px", "8px"],
          ]) {
            await region.evaluate((node, density) => (node.dataset.density = density), density);
            const dimensions = await styles(notes, ["minHeight", "paddingTop"]);
            assert.equal(dimensions.minHeight, height);
            assert.equal(dimensions.paddingTop, padding);
            assert.equal((await styles(contact, ["gap"])).gap, gap);
            assert.equal(await notes.inputValue(), "Retained multiline\nnotes");
            assert.equal(await slider.inputValue(), "5");
          }
          await region.evaluate((node) => node.removeAttribute("data-density"));
        }
      }

      // CSS direction and label-local overrides must not be confused with ancestor dir.
      await page.getByLabel("Demo direction", { exact: true }).selectOption("ltr");
      await main.evaluate((node) => (node.style.direction = "rtl"));
      const summary = main.getByRole("tab", { name: "Inherited summary" });
      await summary.evaluate((node) => node.setAttribute("dir", "ltr"));
      await summary.focus();
      await page.keyboard.press("Home");
      await page.keyboard.press("ArrowLeft");
      await focused(main.getByRole("tab", { name: "Inherited details" }));
      await main.evaluate((node) => (node.style.direction = "ltr"));
      await page.keyboard.press("ArrowLeft");
      await focused(summary);

      for (const direction of ["ltr", "rtl"]) {
        await main.evaluate((node) => node.style.removeProperty("direction"));
        await page.getByLabel("Demo direction", { exact: true }).selectOption(direction);
        const trigger = region.getByRole("button", { name: "Record actions", exact: true });
        await trigger.focus();
        await page.keyboard.press("ArrowDown");
        await focused(page.getByRole("menuitem", { name: "Open record" }));
        await page.keyboard.press("ArrowDown");
        await focused(page.getByRole("menuitem", { name: "Copy record" }));
        await page.keyboard.press("Escape");
        await focused(trigger);
        const language = region.getByRole("button", { name: "Record language: English" });
        await language.focus();
        await page.keyboard.press("ArrowDown");
        await page.getByRole("option", { name: "English" }).waitFor();
        assert.equal(
          (await styles(region.locator(".wm-language-menu"), ["insetInlineEnd"])).insetInlineEnd,
          "0px",
        );
        await page.keyboard.press("ArrowDown");
        await focused(page.getByRole("option", { name: "Arabic" }));
        await page.keyboard.press("Escape");
        await focused(language);

        const opener = region.getByRole("button", { name: "Open contrast dialog" });
        await opener.click();
        const dialog = page.getByRole("dialog", { name: "Contrast dialog" });
        assert.ok(await dialog.evaluate((node) => node.matches(":modal")));
        for (const key of ["Tab", "Shift+Tab"]) {
          await page.keyboard.press(key);
          assert.ok(await dialog.evaluate((node) => node.contains(document.activeElement)));
        }
        assert.equal((await styles(dialog, ["borderTopWidth"])).borderTopWidth, "2px");
        await page.keyboard.press("Escape");
        await focused(opener);
      }
      await region.locator(".wm-color-picker-trigger").focus();
      await page.keyboard.press("Enter");
      const blue = region.locator(".wm-color-swatch").first();
      await blue.waitFor({ state: "visible" });
      assert.equal(
        (await styles(blue, ["backgroundColor", "outlineStyle"])).backgroundColor,
        "rgb(42, 74, 138)",
      );
      assert.equal((await styles(blue, ["outlineStyle"])).outlineStyle, "solid");
      await page.keyboard.press("Tab");
      await focused(blue);
      assert.equal((await styles(blue, ["outlineOffset"])).outlineOffset, "4px");
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        for (const direction of ["ltr", "rtl"]) {
          await page.getByLabel("Demo direction", { exact: true }).selectOption(direction);
          const picker = region.locator(".wm-color-picker");
          if (!(await picker.evaluate((node) => node.open))) {
            await picker.locator("summary").focus();
            await page.keyboard.press("Enter");
            await blue.waitFor({ state: "visible" });
          }
          await picker.evaluate((node) => node.classList.add("wm-color-picker-right"));
          const bounds = await picker.evaluate((node) => ({
            trigger: node.getBoundingClientRect().right,
            panel: node.querySelector(".wm-color-picker-panel").getBoundingClientRect().left,
          }));
          if (width === 1440)
            assert.ok(
              bounds.panel > bounds.trigger,
              "Explicit right placement stays physically right in both directions",
            );
          else
            assert.equal(
              (await styles(picker.locator(".wm-color-picker-panel"), ["insetInlineStart"]))
                .insetInlineStart,
              "0px",
            );
          await picker.evaluate((node) => node.classList.remove("wm-color-picker-right"));
        }
      }
      await page.keyboard.press("Escape");

      if (process.env.WM_SCREENSHOT_DIR) {
        await mkdir(process.env.WM_SCREENSHOT_DIR, { recursive: true });
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 1000 });
          for (const direction of ["ltr", "rtl"]) {
            await page.getByLabel("Demo direction", { exact: true }).selectOption(direction);
            for (const forcedColors of ["none", "active"]) {
              await page.emulateMedia({ forcedColors });
              await page.evaluate(() => window.scrollTo(0, 0));
              await page.screenshot({
                path: join(
                  process.env.WM_SCREENSHOT_DIR,
                  `direction-${width}-${direction}-${forcedColors}.png`,
                ),
                fullPage: true,
                animations: "disabled",
              });
            }
          }
        }
      }
      assert.deepEqual(failures, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "two-column tab choices work with modular CSS, long labels and nested default bars",
  { timeout: 30000 },
  async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent(`<div class="wm-tabs wm-tabs-grid">
      <div class="wm-tab-bar" role="tablist" aria-label="Grid choices">
        <button class="wm-tab-btn wm-tab-btn-active" type="button" role="tab" aria-selected="true">Buttons</button>
        <button class="wm-tab-btn" type="button" role="tab" aria-selected="false" tabindex="-1">Fields</button>
        <button class="wm-tab-btn" type="button" role="tab" aria-selected="false" tabindex="-1">VeryLongUnbrokenComponentNameForWrapping</button>
        <button class="wm-tab-btn" type="button" role="tab" aria-selected="false" tabindex="-1" disabled>Unavailable</button>
        <button class="wm-tab-btn" type="button" role="tab" aria-selected="false" tabindex="-1">Accordions</button>
      </div>
      <div class="wm-tabs"><div class="wm-tab-bar" role="tablist" aria-label="Nested default">
        <button class="wm-tab-btn" type="button" role="tab">One</button>
        <button class="wm-tab-btn" type="button" role="tab">Two</button>
      </div></div>
    </div>`);
      for (const file of ["tokens.css", "components/tab-bar.css"]) {
        await page.addStyleTag({
          content: await readFile(
            new URL(`../packages/ui-theme/styles/${file}`, import.meta.url),
            "utf8",
          ),
        });
      }
      const grid = page.getByRole("tablist", { name: "Grid choices" });
      const choices = grid.getByRole("tab");
      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of ["light", "dark"]) {
          for (const direction of ["ltr", "rtl"]) {
            await page.locator("html").evaluate(
              (node, { theme, direction }) => {
                node.dataset.theme = theme;
                node.dir = direction;
              },
              { theme, direction },
            );
            const cells = await choices.evaluateAll((nodes) =>
              nodes.map((node) => {
                const rect = node.getBoundingClientRect();
                return {
                  left: rect.left,
                  top: rect.top,
                  width: rect.width,
                  height: rect.height,
                  overflow: node.scrollWidth > node.clientWidth,
                };
              }),
            );
            assert.equal(cells[0].top, cells[1].top);
            assert.equal(cells[1].left > cells[0].left, direction === "ltr");
            assert.ok(Math.abs(cells[0].width - cells[1].width) < 1);
            assert.ok(cells[2].top > cells[0].top);
            assert.equal(
              cells[4].left,
              cells[0].left,
              "An odd last tab occupies the first cell of its row",
            );
            assert.equal(
              cells.some((cell) => cell.overflow || cell.height < 44),
              false,
            );
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
              true,
            );
            assert.equal(
              (await styles(page.getByRole("tablist", { name: "Nested default" }), ["display"]))
                .display,
              "flex",
            );
          }
        }
      }
      await choices.first().focus();
      assert.equal((await styles(choices.first(), ["outlineStyle"])).outlineStyle, "solid");
      assert.equal(await choices.nth(3).isDisabled(), true);
      await page.emulateMedia({ forcedColors: "active" });
      assert.equal(
        (await styles(choices.first(), ["textDecorationLine"])).textDecorationLine,
        "underline",
      );
      assert.equal((await styles(choices.nth(3), ["opacity"])).opacity, "1");
    } finally {
      await browser.close();
    }
  },
);

test(
  "forced-colors treatments also work with modular component CSS and no base reset",
  { timeout: 30000 },
  async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ forcedColors: "active" });
      await page.setContent(`<div dir="rtl">
      <button class="wm-btn wm-btn-primary">Action</button>
      <input class="wm-input" aria-label="Field" aria-invalid="true">
      <div class="wm-tabs"><div class="wm-tab-bar">
        <button class="wm-tab-btn wm-tab-btn-active" aria-selected="true">Selected</button>
        <button class="wm-tab-btn" disabled>Unavailable</button>
      </div></div>
    </div>`);
      for (const file of [
        "tokens.css",
        "components/button.css",
        "components/field.css",
        "components/tab-bar.css",
      ]) {
        await page.addStyleTag({
          content: await readFile(
            new URL(`../packages/ui-theme/styles/${file}`, import.meta.url),
            "utf8",
          ),
        });
      }
      const action = page.getByRole("button", { name: "Action" });
      await action.focus();
      assert.equal(
        (await styles(action, ["outlineStyle", "borderTopWidth"])).outlineStyle,
        "solid",
      );
      assert.equal((await styles(action, ["borderTopWidth"])).borderTopWidth, "1px");
      const field = page.getByLabel("Field");
      await field.focus();
      assert.equal((await styles(field, ["outlineStyle", "borderTopStyle"])).outlineStyle, "solid");
      assert.equal((await styles(field, ["borderTopStyle"])).borderTopStyle, "dashed");
      const selected = page.getByRole("button", { name: "Selected" });
      assert.equal(
        (await styles(selected, ["textDecorationLine"])).textDecorationLine,
        "underline",
      );
      assert.equal((await styles(selected, ["borderLeftWidth"])).borderLeftWidth, "1px");
      assert.equal(
        (await styles(page.getByRole("button", { name: "Unavailable" }), ["opacity"])).opacity,
        "1",
      );
    } finally {
      await browser.close();
    }
  },
);
