import { test } from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";
import {
  FORCE_REMOUNT, PLAY_FUNCTION_THREW_EXCEPTION, UPDATE_STORY_ARGS,
  STORY_FINISHED, STORY_RENDER_PHASE_CHANGED, UNHANDLED_ERRORS_WHILE_PLAYING,
} from "storybook/internal/core-events";

const require = createRequire(import.meta.url);
const axeSource = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");
const output = new URL("../../../dist/packages/storybook/", import.meta.url);

async function observePlay(page, storyId) {
  await page.addInitScript(({ storyId, events }) => {
    const state = () => ({ played: false, result: null, errors: [], updates: [] });
    window.wmStorybookPlay = state();
    // Attach before the first render so fast plays and caught assertion errors cannot be missed.
    Object.defineProperty(window, "__STORYBOOK_ADDONS_CHANNEL__", {
      configurable: true,
      set(channel) {
        Object.defineProperty(window, "__STORYBOOK_ADDONS_CHANNEL__", {
          configurable: true, writable: true, value: channel,
        });
        channel.on(events.phase, ({ storyId: id, newPhase }) => {
          if (id === storyId && newPhase === "played") window.wmStorybookPlay.played = true;
        });
        channel.on(events.finished, result => {
          // useArgs rerenders can finish while the outer play is still running.
          if (result.storyId === storyId && (window.wmStorybookPlay.played || result.status === "error")) {
            window.wmStorybookPlay.result = result;
          }
        });
        for (const event of [events.exception, events.unhandled]) {
          channel.on(event, error => {
            window.wmStorybookPlay.errors.push(error);
            window.wmStorybookPlay.result = { status: "error" };
          });
        }
        channel.on(events.args, ({ storyId: id, updatedArgs }) => {
          if (id === storyId) window.wmStorybookPlay.updates.push({ value: updatedArgs.value, open: updatedArgs.open });
        });
      },
    });
  }, {
    storyId,
    events: {
      phase: STORY_RENDER_PHASE_CHANGED, finished: STORY_FINISHED,
      exception: PLAY_FUNCTION_THREW_EXCEPTION, unhandled: UNHANDLED_ERRORS_WHILE_PLAYING,
      args: UPDATE_STORY_ARGS,
    },
  });
}

async function completedPlay(page) {
  await page.waitForFunction(() => window.wmStorybookPlay?.result != null);
  const state = await page.evaluate(() => window.wmStorybookPlay);
  assert.deepEqual(state.errors, [], `Storybook play failed: ${JSON.stringify(state.errors)}`);
  assert.equal(state.result.status, "success", `Storybook play result: ${JSON.stringify(state.result)}`);
  assert.equal(state.played, true, "Storybook must execute the complete play, not just render");
  return state;
}

async function replay(page, storyId) {
  await page.evaluate(({ event, storyId }) => {
    window.wmStorybookPlay = { played: false, result: null, errors: [], updates: [] };
    window.__STORYBOOK_ADDONS_CHANNEL__.emit(event, { storyId });
  }, { event: FORCE_REMOUNT, storyId });
}

async function focused(locator) {
  assert.ok(await locator.evaluate(node => node === document.activeElement), "Expected keyboard focus");
}

async function accessible(page, state) {
  const results = await page.evaluate(async () => {
    const { violations, incomplete } = await window.wmStorybookTestAxe.run("#storybook-root", {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    return { violations, incomplete };
  });
  const describe = result => ({
    rule: result.id,
    impact: result.impact,
    help: result.helpUrl,
    nodes: result.nodes.map(node => ({ target: node.target, summary: node.failureSummary })),
  });
  if (results.incomplete.length) {
    console.log(`${state}: axe requires manual review: ${JSON.stringify(results.incomplete.map(describe))}`);
  }
  assert.deepEqual(results.violations.map(describe), [], `${state}: automated axe violations`);
}

const checks = [
  ...[
    ["components-tabs--controlled-interaction", "value", "overview", "settings"],
    ["components-dialog--open-and-close", "open", false, true],
  ].map(([id, arg, initial, changed]) => ({
    id,
    play: true,
    async run(page, theme) {
      for (const attempt of ["initial play", "replay"]) {
        if (attempt === "replay") await replay(page, id);
        const state = await completedPlay(page);
        assert.ok(state.updates.some(update => update[arg] === changed), `${attempt}: controlled arg changed`);
        assert.equal(state.updates.at(-1)?.[arg], initial, `${attempt}: controlled arg restored`);
        await accessible(page, `${id} ${attempt}`);
      }
      if (arg === "value" && theme === "light") {
        // Exercise Storybook's caught-play-error path, not only uncaught pageerror events.
        await page.evaluate(() => {
          const story = window.__STORYBOOK_PREVIEW__.currentRender.story;
          window.wmOriginalPlay = story.playFunction;
          story.playFunction = async context => {
            await window.wmOriginalPlay(context);
            throw new Error("Intentional play failure probe");
          };
        });
        try {
          await replay(page, id);
          await assert.rejects(completedPlay(page), /Intentional play failure probe/);
        } finally {
          await page.evaluate(() => {
            window.__STORYBOOK_PREVIEW__.currentRender.story.playFunction = window.wmOriginalPlay;
            delete window.wmOriginalPlay;
          });
        }
        await replay(page, id);
        await completedPlay(page);
      }
    },
  })),
  ...["compact", "comfortable"].map(density => ({
    id: `components-table--${density}-density`,
    async run(page) {
      const input = page.getByRole("textbox", { name: "Project name" });
      await input.waitFor();
      await input.fill("Retained project");
      const trigger = page.getByRole("button", { name: "Project actions" });
      await trigger.focus();
      await page.keyboard.press("ArrowDown");
      const menu = page.getByRole("menu", { name: "Project actions" });
      await menu.waitFor();
      await focused(menu.getByRole("menuitem", { name: "Duplicate project" }));
      await page.keyboard.press("ArrowDown");
      await focused(menu.getByRole("menuitem", { name: "Export project" }));
      if (density === "comfortable") {
        assert.ok(await input.evaluate(node => node.getBoundingClientRect().height >= 48));
        assert.ok(await menu.getByRole("menuitem", { name: "Export project" })
          .evaluate(node => node.getBoundingClientRect().height >= 44));
      } else {
        assert.equal(await input.evaluate(node => getComputedStyle(node).minHeight), "36px");
      }
      await accessible(page, `open ${density} density menu`);
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
      await focused(trigger);
      assert.equal(await input.inputValue(), "Retained project");
      await page.getByRole("button", { name: "Board", exact: true }).click();
      assert.equal(await page.getByRole("button", { name: "Board", exact: true }).getAttribute("aria-pressed"), "true");
    },
  })),
  {
    id: "components-textarea--playground",
    async run(page) {
      const control = page.getByRole("textbox", { name: "Project notes" });
      await control.waitFor();
      await control.fill("A multiline\nproject note");
      await page.waitForFunction(() => document.querySelector("textarea")?.value === "A multiline\nproject note");
      assert.equal(await control.inputValue(), "A multiline\nproject note");
      await accessible(page, "controlled textarea");
    },
  },
  {
    id: "components-checkbox--playground",
    async run(page) {
      const control = page.getByRole("checkbox", { name: "Accept terms" });
      await control.waitFor();
      await page.keyboard.press("Tab");
      await focused(control);
      await page.keyboard.press("Space");
      await page.getByRole("checkbox", { name: "Accept terms", checked: true }).waitFor();
      assert.equal(await control.isChecked(), true);
      await accessible(page, "controlled checkbox");
    },
  },
  {
    id: "components-switch--playground",
    async run(page) {
      const control = page.getByRole("switch", { name: "Email notifications" });
      await control.waitFor();
      await page.keyboard.press("Tab");
      await focused(control);
      await page.keyboard.press("Space");
      await page.getByRole("switch", { name: "Email notifications", checked: true }).waitFor();
      assert.equal(await control.isChecked(), true);
      await accessible(page, "controlled switch");
    },
  },
  {
    id: "components-slider--playground",
    async run(page) {
      const control = page.getByRole("slider", { name: "Volume" });
      await control.waitFor();
      await page.keyboard.press("Tab");
      await focused(control);
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => document.querySelector('input[type="range"]')?.value === "30");
      assert.equal(await control.inputValue(), "30");
      assert.equal(await control.evaluate(node => node.style.getPropertyValue("--wm-slider-progress")), "30%");
      assert.equal(await page.getByText("Current volume: 30%").count(), 1);
      await accessible(page, "controlled slider");
    },
  },
  {
    id: "components-radio-group--playground",
    async run(page) {
      const group = page.getByRole("radiogroup", { name: "Contact method" });
      const email = group.getByRole("radio", { name: "Email" });
      const sms = group.getByRole("radio", { name: "SMS" });
      await email.waitFor();
      await page.keyboard.press("Tab");
      await focused(email);
      await page.keyboard.press("ArrowRight");
      await group.getByRole("radio", { name: "SMS", checked: true }).waitFor();
      await focused(sms);
      assert.equal(await sms.isChecked(), true);
      assert.equal(await email.isChecked(), false);
      await accessible(page, "controlled radio group");
    },
  },
  {
    id: "components-tabs--playground",
    async run(page) {
      const tabs = page.getByRole("tablist", { name: "Project details" });
      const overview = tabs.getByRole("tab", { name: "Overview" });
      const settings = tabs.getByRole("tab", { name: "Settings" });
      await overview.waitFor();
      await page.keyboard.press("Tab");
      await focused(overview);
      assert.equal(await tabs.getByRole("tab", { name: "Billing" }).isDisabled(), true);
      await accessible(page, "initial tabs");
      for (const [key, selected, name] of [
        ["ArrowRight", settings, "Settings"],
        ["ArrowRight", overview, "Overview"],
        ["End", settings, "Settings"],
        ["Home", overview, "Overview"],
        ["ArrowLeft", settings, "Settings"],
      ]) {
        await page.keyboard.press(key);
        await tabs.getByRole("tab", { name, selected: true }).waitFor();
        await focused(selected);
        assert.equal(await selected.getAttribute("tabindex"), "0");
        assert.equal(await page.getByRole("tabpanel", { name }).count(), 1);
      }
      await page.keyboard.press("Tab");
      await focused(page.getByRole("tabpanel", { name: "Settings" }));
      await accessible(page, "controlled tab selection");
    },
  },
  {
    id: "components-menu--playground",
    async run(page) {
      const trigger = page.getByRole("button", { name: "Project actions" });
      const menu = page.getByRole("menu", { name: "Project actions" });
      await trigger.waitFor();
      await page.keyboard.press("Tab");
      await focused(trigger);
      await accessible(page, "closed menu");
      await page.keyboard.press("ArrowDown");
      await menu.waitFor();
      await focused(menu.getByRole("menuitem", { name: "Edit project" }));
      assert.equal(await menu.getByRole("menuitem", { name: "Archive project" }).getAttribute("aria-disabled"), "true");
      await page.keyboard.press("ArrowDown");
      await focused(menu.getByRole("menuitem", { name: "Duplicate project" }));
      await page.keyboard.press("ArrowDown");
      await focused(menu.getByRole("menuitem", { name: "Edit project" }));
      await page.keyboard.press("End");
      await focused(menu.getByRole("menuitem", { name: "Duplicate project" }));
      await accessible(page, "open menu");
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
      await focused(trigger);
      assert.equal(await trigger.getAttribute("aria-expanded"), "false");
      await page.keyboard.press("ArrowUp");
      await menu.waitFor();
      await focused(menu.getByRole("menuitem", { name: "Duplicate project" }));
      await page.keyboard.press("Enter");
      await menu.waitFor({ state: "hidden" });
      await focused(trigger);
    },
  },
  ...[
    ["components-dialog--playground", "Open dialog", "Project details", "Close dialog"],
    ["components-dialog--custom-close-action", "Open preferences", "Preferences", "Close preferences"],
  ].map(([id, triggerName, title, closeName]) => ({
    id,
    async run(page) {
      const trigger = page.getByRole("button", { name: triggerName });
      const dialog = page.getByRole("dialog", { name: title });
      await trigger.waitFor();
      await page.keyboard.press("Tab");
      await focused(trigger);
      for (const dismiss of ["Escape", "Enter"]) {
        await page.keyboard.press("Enter");
        await dialog.waitFor();
        const close = dialog.getByRole("button", { name: closeName });
        await focused(close);
        await page.keyboard.press("Tab");
        await focused(close);
        await page.keyboard.press("Shift+Tab");
        await focused(close);
        await accessible(page, `open ${title} dialog`);
        await page.keyboard.press(dismiss);
        await dialog.waitFor({ state: "hidden" });
        await focused(trigger);
      }
      await accessible(page, `dismissed ${title} dialog`);
    },
  })),
  {
    id: "components-fieldgroup--validation-error",
    async run(page) {
      const input = page.getByRole("textbox", { name: "Project name" });
      await input.waitFor();
      await page.keyboard.press("Tab");
      await focused(input);
      assert.equal(await input.getAttribute("aria-invalid"), "true");
      const description = await input.evaluate(node =>
        node.getAttribute("aria-describedby").split(/\s+/).map(id => document.getElementById(id)?.textContent));
      assert.deepEqual(description, ["Use a name your team will recognize.", "Enter a project name before saving."]);
      await page.keyboard.type("Documentation checks");
      assert.equal(await input.inputValue(), "Documentation checks");
      await accessible(page, "labeled invalid field with hint and error");
    },
  },
  {
    id: "components-multiselect--playground",
    async run(page) {
      const input = page.getByRole("combobox", { name: "Project teams" });
      await input.waitFor();
      await page.keyboard.press("Tab");
      await focused(input);
      await accessible(page, "empty labeled multi-select");
      await page.keyboard.press("ArrowDown");
      await page.getByRole("option", { name: "Design", exact: true }).waitFor();
      await accessible(page, "open multi-select options");
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: "Remove Design" }).waitFor();
      await focused(input);
      await input.fill("Engineering");
      await page.getByRole("option", { name: "Engineering", exact: true }).waitFor();
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: "Remove Engineering" }).waitFor();
      assert.equal(await page.getByRole("button", { name: "Remove Design" }).count(), 1);
      await page.keyboard.press("Backspace");
      await page.getByRole("button", { name: "Remove Engineering" }).waitFor({ state: "hidden" });
      assert.equal(await page.getByRole("button", { name: "Remove Design" }).count(), 1);
      await accessible(page, "controlled multi-selection and keyboard removal");
    },
  },
];

test("documented Storybook controls preserve keyboard behavior and automated accessibility", { timeout: 180000 }, async t => {
  let server, browser;
  let base = process.env.STORYBOOK_TEST_URL;
  try {
    if (!base) {
      // Serve CI's existing output; this command never builds packages or Storybook.
      await access(new URL("iframe.html", output));
      await access(new URL("index.json", output));
      server = await preview({
        configFile: false,
        build: { outDir: fileURLToPath(output) },
        preview: { host: "127.0.0.1", port: 0, open: false },
      });
      base = `http://127.0.0.1:${server.httpServer.address().port}/`;
    }
    assert.ok(base.endsWith("/"), "STORYBOOK_TEST_URL must include the base path and trailing slash");
    browser = await chromium.launch();
    for (const theme of ["light", "dark"]) {
      for (const check of checks) {
        await t.test(`${check.id} (${theme})`, { timeout: 25000 }, async () => {
          const context = await browser.newContext();
          try {
            const page = await context.newPage();
            page.setDefaultTimeout(5000);
            const errors = [];
            page.on("pageerror", error => errors.push(error.message));
            if (check.play) await observePlay(page, check.id);
            const url = new URL("iframe.html", base);
            url.search = new URLSearchParams({ id: check.id, viewMode: "story", globals: `theme:${theme}` }).toString();
            await page.goto(url.href);
            await page.locator(`html[data-theme="${theme}"]`).waitFor({ state: "attached" });
            // Keep the gate's scanner independent of the addon's concurrent manual scans.
            await page.addScriptTag({ content: `(() => {
              const previous = window.axe;
              ${axeSource}
              window.wmStorybookTestAxe = window.axe;
              window.axe = previous;
            })();` });
            await check.run(page, theme);
            assert.deepEqual(errors, [], "Storybook canvas runtime errors");
          } finally {
            await context.close();
          }
        });
      }
    }
  } finally {
    await browser?.close();
    if (server) await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
  }
});
