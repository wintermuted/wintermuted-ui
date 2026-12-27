import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { fileURLToPath } from "node:url";

const styles = new URL("../packages/ui-theme/styles/", import.meta.url);
const css = (
  await Promise.all(
    [
      "tokens.css",
      "components/button.css",
      "components/field.css",
      "components/table.css",
      "components/menu.css",
      "components/toggle-group.css",
    ].map((file) => readFile(new URL(file, styles), "utf8")),
  )
).join("\n");

function controls() {
  return `<div class="wm-field"><label>Project <input class="wm-input" value="Retained value"></label></div>
    <select class="wm-select" aria-label="Status"><option>Published</option></select>
    <button class="wm-btn">Save project</button><button class="btn">Legacy alias</button>
    <button class="wm-btn wm-btn-sm">Small</button><button class="wm-btn" disabled>Disabled</button>
    <div class="wm-toggle-group"><button class="wm-toggle-group-btn" aria-pressed="true">List</button></div>
    <table class="wm-table"><tbody><tr><th><button class="wm-sort-btn">Project</button>
      <button class="wm-sort-dir-btn" aria-label="Sort direction">↓</button></th><td>Published</td></tr></tbody></table>
    <ul class="wm-menu-items" role="menu" style="position:static" aria-label="Actions">
      <li role="none"><button role="menuitem">Duplicate project</button></li></ul>`;
}

async function measurements(scope) {
  return scope.evaluate((node) => {
    const result = {};
    for (const selector of [
      ".wm-input",
      ".wm-select",
      ".wm-btn:not(.wm-btn-sm)",
      ".btn",
      ".wm-btn-sm",
      ".wm-field",
      "td",
      ".wm-menu-items",
      "[role=menuitem]",
      ".wm-toggle-group-btn",
      ".wm-sort-dir-btn",
    ]) {
      const element = node.querySelector(selector),
        style = getComputedStyle(element);
      result[selector] = {
        minHeight: style.minHeight,
        paddingBlock: style.paddingTop,
        paddingInline: style.paddingLeft,
        gap: style.gap,
        fontSize: style.fontSize,
        lineHeight: style.lineHeight,
        height: element.getBoundingClientRect().height,
      };
    }
    return result;
  });
}

test(
  "CSS-only density preserves defaults, nests and resets scopes, and retains accessible control geometry",
  { timeout: 60000 },
  async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>body { font: 16px/1.6 Arial; } ${css}</style>
      <section id="outside">${controls()}</section>
      <section id="compact" data-density="compact">${controls()}
        <section id="reset" data-density="default">${controls()}</section>
        <section id="nested" data-density="comfortable">${controls()}</section>
      </section>
      <section id="comfortable" data-density="comfortable">${controls()}</section>`);
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((node, theme) => {
          node.dataset.theme = theme;
        }, theme);
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 900 });
          const baseline = await measurements(page.locator("#outside"));
          const compact = await measurements(page.locator("#compact"));
          const comfortable = await measurements(page.locator("#comfortable"));
          assert.deepEqual(await measurements(page.locator("#reset")), baseline);
          assert.deepEqual(await measurements(page.locator("#nested")), comfortable);
          assert.equal(baseline[".wm-input"].minHeight, "44px");
          assert.equal(baseline[".wm-input"].paddingBlock, "8px");
          assert.equal(baseline[".wm-input"].paddingInline, "12px");
          assert.equal(baseline[".wm-btn:not(.wm-btn-sm)"].paddingBlock, "11.2px");
          assert.equal(baseline["td"].paddingBlock, "12px");
          assert.equal(baseline["td"].paddingInline, "16px");
          assert.equal(baseline[".wm-menu-items"].paddingBlock, "4px");
          assert.equal(baseline["[role=menuitem]"].paddingBlock, "8px");
          for (const selector of [".wm-input", ".wm-select", ".wm-btn:not(.wm-btn-sm)"]) {
            assert.ok(
              compact[selector].height < baseline[selector].height,
              `${selector}: compact shrinks control`,
            );
            assert.ok(
              comfortable[selector].height >= 48,
              `${selector}: comfortable standard control >= 48px`,
            );
            assert.equal(compact[selector].fontSize, baseline[selector].fontSize);
            assert.equal(comfortable[selector].lineHeight, baseline[selector].lineHeight);
          }
          for (const selector of ["[role=menuitem]", ".wm-toggle-group-btn", ".wm-sort-dir-btn"]) {
            assert.ok(
              comfortable[selector].height >= 44,
              `${selector}: comfortable action >= 44px`,
            );
          }
          for (const values of [baseline, compact, comfortable]) {
            assert.deepEqual(
              values[".btn"],
              values[".wm-btn:not(.wm-btn-sm)"],
              "Legacy button alias shares density",
            );
            assert.deepEqual(
              values[".wm-btn-sm"],
              baseline[".wm-btn-sm"],
              "Explicit small size is preserved",
            );
          }
          assert.equal(compact["td"].paddingBlock, "8px");
          assert.equal(comfortable["td"].paddingBlock, "16px");
          assert.equal(compact[".wm-field"].gap, "4px");
          assert.equal(comfortable[".wm-field"].gap, "12px");
          assert.equal(comfortable[".wm-menu-items"].paddingBlock, "8px");
          const input = page.locator("#compact > .wm-field input");
          await input.focus();
          assert.equal(await input.evaluate((node) => getComputedStyle(node).outlineWidth), "2px");
          assert.equal(await input.evaluate((node) => getComputedStyle(node).outlineOffset), "2px");
          await page.locator("#compact").evaluate((node) => {
            node.dataset.density = "comfortable";
          });
          assert.equal(await input.inputValue(), "Retained value");
          assert.ok(await input.evaluate((node) => node === document.activeElement));
          await page.locator("#compact").evaluate((node) => {
            node.removeAttribute("data-density");
          });
          assert.deepEqual(
            await measurements(page.locator("#compact")),
            baseline,
            "Removing root preset restores original appearance",
          );
          await page.locator("#compact").evaluate((node) => {
            node.dataset.density = "compact";
          });
        }
      }
      await page.locator("#nested").evaluate((node) => {
        node.removeAttribute("data-density");
      });
      assert.deepEqual(
        await measurements(page.locator("#nested")),
        await measurements(page.locator("#compact")),
        "Removing a nested preset resumes ancestor inheritance",
      );
      await page.locator("#nested").evaluate((node) => {
        node.dataset.density = "unknown";
      });
      assert.deepEqual(
        await measurements(page.locator("#nested")),
        await measurements(page.locator("#compact")),
        "Unknown values do not reset an ancestor",
      );
      await page.locator("#outside > .wm-field input").evaluate((node) => {
        node.dataset.density = "compact";
      });
      assert.equal(
        await page
          .locator("#outside > .wm-field input")
          .evaluate((node) => getComputedStyle(node).minHeight),
        "36px",
        "Density works on the control itself, not only descendant selectors",
      );
      const growingButton = page.locator("#comfortable > .wm-btn").first();
      await growingButton.evaluate((node) => {
        node.style.width = "6rem";
        node.textContent = "Save this project with a longer action description";
      });
      assert.ok(
        await growingButton.evaluate((node) => node.getBoundingClientRect().height > 48),
        "Minimum heights allow wrapped content to grow",
      );
    } finally {
      await browser.close();
    }
  },
);

test(
  "showcase density chooser preserves values, nested scopes and menu keyboard behavior at narrow widths",
  { timeout: 60000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route("https://api.github.com/**", (route) => route.fulfill({ json: [] }));
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/showcase/density.html`);
      const chooser = page.getByLabel("Example density");
      const initialHeight = await chooser.evaluate((node) => node.getBoundingClientRect().height);
      const input = page.getByLabel("Project name", { exact: true });
      await input.fill("Retained project");
      for (const density of ["comfortable", "default", "compact"]) {
        await chooser.selectOption(density);
        assert.equal(
          await page.locator("#density-workspace").getAttribute("data-density"),
          density,
        );
        assert.equal(await input.inputValue(), "Retained project");
        assert.equal(
          await chooser.evaluate((node) => node.getBoundingClientRect().height),
          initialHeight,
        );
        assert.equal(
          await page
            .getByRole("button", { name: "Always comfortable" })
            .evaluate((node) => getComputedStyle(node).minHeight),
          "48px",
        );
        assert.equal(
          await page
            .getByRole("button", { name: "Always original spacing" })
            .evaluate((node) => getComputedStyle(node).minHeight),
          "44px",
        );
        const trigger = page.getByRole("button", { name: "Project actions", exact: true });
        await trigger.focus();
        await page.keyboard.press("ArrowDown");
        const menu = page.getByRole("menu", { name: "Project actions" });
        await menu.waitFor();
        await page.keyboard.press("ArrowDown");
        assert.ok(
          await menu
            .getByRole("menuitem", { name: "Menu documentation" })
            .evaluate((node) => node === document.activeElement),
          "Disabled menu item is skipped",
        );
        await page.keyboard.press("Escape");
        assert.ok(await trigger.evaluate((node) => node === document.activeElement));
      }
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
