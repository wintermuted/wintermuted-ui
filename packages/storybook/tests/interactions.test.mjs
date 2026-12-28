import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";
import { accessible } from "./accessibility.mjs";
import { accessibilityChecks } from "./accessibility-cases.mjs";
import {
  FORCE_REMOUNT,
  PLAY_FUNCTION_THREW_EXCEPTION,
  RESET_STORY_ARGS,
  UPDATE_STORY_ARGS,
  STORY_FINISHED,
  STORY_RENDER_PHASE_CHANGED,
  UNHANDLED_ERRORS_WHILE_PLAYING,
} from "storybook/internal/core-events";

const output = new URL("../../../dist/packages/storybook/", import.meta.url);

async function observePlay(page, storyId) {
  await page.addInitScript(
    ({ storyId, events }) => {
      const state = () => ({ played: false, result: null, errors: [], updates: [] });
      window.wmStorybookPlay = state();
      // Attach before the first render so fast plays and caught assertion errors cannot be missed.
      Object.defineProperty(window, "__STORYBOOK_ADDONS_CHANNEL__", {
        configurable: true,
        set(channel) {
          Object.defineProperty(window, "__STORYBOOK_ADDONS_CHANNEL__", {
            configurable: true,
            writable: true,
            value: channel,
          });
          channel.on(events.phase, ({ storyId: id, newPhase }) => {
            if (id === storyId && newPhase === "played") window.wmStorybookPlay.played = true;
          });
          channel.on(events.finished, (result) => {
            // useArgs rerenders can finish while the outer play is still running.
            if (
              result.storyId === storyId &&
              (window.wmStorybookPlay.played || result.status === "error")
            ) {
              window.wmStorybookPlay.result = result;
            }
          });
          for (const event of [events.exception, events.unhandled]) {
            channel.on(event, (error) => {
              window.wmStorybookPlay.errors.push(error);
              window.wmStorybookPlay.result = { status: "error" };
            });
          }
          channel.on(events.args, ({ storyId: id, updatedArgs }) => {
            if (id === storyId)
              window.wmStorybookPlay.updates.push({
                value: updatedArgs.value,
                open: updatedArgs.open,
              });
          });
        },
      });
    },
    {
      storyId,
      events: {
        phase: STORY_RENDER_PHASE_CHANGED,
        finished: STORY_FINISHED,
        exception: PLAY_FUNCTION_THREW_EXCEPTION,
        unhandled: UNHANDLED_ERRORS_WHILE_PLAYING,
        args: UPDATE_STORY_ARGS,
      },
    },
  );
}

async function completedPlay(page) {
  await page.waitForFunction(() => window.wmStorybookPlay?.result != null);
  const state = await page.evaluate(() => window.wmStorybookPlay);
  assert.deepEqual(state.errors, [], `Storybook play failed: ${JSON.stringify(state.errors)}`);
  assert.equal(
    state.result.status,
    "success",
    `Storybook play result: ${JSON.stringify(state.result)}`,
  );
  assert.equal(state.played, true, "Storybook must execute the complete play, not just render");
  return state;
}

async function replay(page, storyId) {
  await page.evaluate(
    ({ event, storyId }) => {
      window.wmStorybookPlay = { played: false, result: null, errors: [], updates: [] };
      window.__STORYBOOK_ADDONS_CHANNEL__.emit(event, { storyId });
    },
    { event: FORCE_REMOUNT, storyId },
  );
}

async function focused(locator) {
  assert.ok(
    await locator.evaluate((node) => node === document.activeElement),
    "Expected keyboard focus",
  );
}

const checks = [
  ...accessibilityChecks,
  ...[
    ["components-tabs--controlled-interaction", "value", "overview", "settings"],
    ["components-dialog--open-and-close", "open", false, true],
    ["components-drawer--open-and-close", "open", false, true],
  ].map(([id, arg, initial, changed]) => ({
    id,
    play: true,
    async run(page, theme) {
      for (const attempt of ["initial play", "replay"]) {
        if (attempt === "replay") await replay(page, id);
        const state = await completedPlay(page);
        assert.ok(
          state.updates.some((update) => update[arg] === changed),
          `${attempt}: controlled arg changed`,
        );
        assert.equal(state.updates.at(-1)?.[arg], initial, `${attempt}: controlled arg restored`);
        if (arg === "value") {
          assert.deepEqual(
            state.updates.map((update) => update.value),
            [changed, initial],
            `${attempt}: selecting the active tab must not schedule a redundant arg rerender`,
          );
        }
        await accessible(page, `${id} ${attempt}`);
      }
      if (arg === "value" && theme === "light") {
        // Exercise Storybook's caught-play-error path, not only uncaught pageerror events.
        await page.evaluate(() => {
          const story = window.__STORYBOOK_PREVIEW__.currentRender.story;
          window.wmOriginalPlay = story.playFunction;
          story.playFunction = async (context) => {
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
  {
    id: "components-slider--right-to-left",
    async run(page) {
      const control = page.getByRole("slider", { name: "Volume" });
      await control.waitFor();
      await control.focus();
      await page.keyboard.press("ArrowLeft");
      await page.getByText("Current volume: 30%", { exact: true }).waitFor();
      assert.equal(await control.inputValue(), "30");
      assert.equal(
        await control.evaluate((node) => node.style.getPropertyValue("--wm-slider-progress")),
        "30%",
      );
      await accessible(page, "native RTL slider");
      await page.emulateMedia({ forcedColors: "active" });
      assert.equal(await control.evaluate((node) => getComputedStyle(node).appearance), "auto");
      await page.keyboard.press("Home");
      await page.getByText("Current volume: 0%", { exact: true }).waitFor();
      assert.equal(await control.inputValue(), "0");
      assert.equal(
        await control.evaluate((node) => node.style.getPropertyValue("--wm-slider-progress")),
        "0%",
      );
      await page.keyboard.press("ArrowLeft");
      await page.getByText("Current volume: 5%", { exact: true }).waitFor();
      assert.equal(await control.inputValue(), "5");
      assert.equal(
        await control.evaluate((node) => node.style.getPropertyValue("--wm-slider-progress")),
        "5%",
      );
      await focused(control);
    },
  },
  {
    id: "components-skeleton--playground",
    async run(page) {
      const placeholder = page.locator("#storybook-root .wm-skeleton");
      await placeholder.waitFor();
      assert.equal(await placeholder.getAttribute("aria-hidden"), "true");
      assert.equal(await page.getByRole("status").count(), 0);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      assert.equal(
        await placeholder.evaluate((node) => getComputedStyle(node).animationName),
        "wm-skeleton-pulse",
      );
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(
        await placeholder.evaluate((node) => getComputedStyle(node).animationName),
        "none",
      );
      assert.equal(await placeholder.evaluate((node) => node.getBoundingClientRect().height), 24);
      assert.equal(await placeholder.isVisible(), true);
      await accessible(page, "static reduced-motion skeleton");
    },
  },
  ...["initial-load", "background-refresh"].map((scenario) => ({
    id: `recipes-loading-continuity--${scenario}`,
    async run(page) {
      const example = page.getByRole("region", { name: "Loading continuity example" });
      await example.waitFor();
      if (scenario === "initial-load") {
        assert.equal(await example.locator(".wm-skeleton").count(), 1);
        assert.equal(await example.getByRole("status").count(), 1);
        await example.getByRole("button", { name: "Complete request" }).click();
      }
      const note = example.getByRole("textbox", { name: "Record note" });
      await note.fill("Retained draft");
      await example.getByRole("button", { name: "Refresh records" }).focus();
      await page.keyboard.press("Enter");
      assert.equal(await example.locator(".wm-skeleton").count(), 0);
      assert.equal(await example.getByRole("status").count(), 1);
      assert.equal(await example.getByRole("table").isVisible(), true);
      await example.getByRole("button", { name: "Fail request" }).click();
      assert.match(await example.getByRole("alert").textContent(), /last successful snapshot/);
      assert.equal(await note.inputValue(), "Retained draft");
      const retry = example.getByRole("button", { name: "Retry records" });
      await page.waitForFunction(() =>
        [...document.querySelectorAll("#storybook-root button:not(:disabled)")].every(
          (node) => getComputedStyle(node).opacity === "1",
        ),
      );
      await accessible(page, "retained snapshot after failure");
      await retry.focus();
      await page.keyboard.press("Enter");
      assert.equal(await example.getByRole("alert").count(), 0);
      await example.getByRole("button", { name: "Complete request" }).click();
      assert.equal(await note.inputValue(), "Retained draft");
      assert.match(await example.locator("[data-retained-content]").textContent(), /snapshot 2/);
    },
  })),
  ...["compact", "comfortable"].map((density) => ({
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
        assert.ok(await input.evaluate((node) => node.getBoundingClientRect().height >= 48));
        assert.ok(
          await menu
            .getByRole("menuitem", { name: "Export project" })
            .evaluate((node) => node.getBoundingClientRect().height >= 44),
        );
      } else {
        assert.equal(await input.evaluate((node) => getComputedStyle(node).minHeight), "36px");
      }
      await accessible(page, `open ${density} density menu`);
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
      await focused(trigger);
      assert.equal(await input.inputValue(), "Retained project");
      await page.getByRole("button", { name: "Board", exact: true }).click();
      assert.equal(
        await page.getByRole("button", { name: "Board", exact: true }).getAttribute("aria-pressed"),
        "true",
      );
    },
  })),
  {
    id: "components-textarea--playground",
    async run(page) {
      const control = page.getByRole("textbox", { name: "Project notes" });
      await control.waitFor();
      await control.fill("A multiline\nproject note");
      await page.waitForFunction(
        () => document.querySelector("textarea")?.value === "A multiline\nproject note",
      );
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
      await page.waitForFunction(
        () => document.querySelector('input[type="range"]')?.value === "30",
      );
      assert.equal(await control.inputValue(), "30");
      assert.equal(
        await control.evaluate((node) => node.style.getPropertyValue("--wm-slider-progress")),
        "30%",
      );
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
  ...[
    ["components-tabs--right-to-left", "ArrowLeft"],
    ["components-tabs--nested-direction", "ArrowRight"],
  ].map(([id, forward]) => ({
    id,
    async run(page) {
      const tabs = page.getByRole("tablist", { name: "Project details" });
      const overview = tabs.getByRole("tab", { name: "Overview" });
      const settings = tabs.getByRole("tab", { name: "Settings" });
      await overview.waitFor();
      await overview.focus();
      await page.keyboard.press(forward);
      await tabs.getByRole("tab", { name: "Settings", selected: true }).waitFor();
      await focused(settings);
      await page.keyboard.press("Home");
      await tabs.getByRole("tab", { name: "Overview", selected: true }).waitFor();
      await focused(overview);
      await accessible(page, "direction-aware controlled tabs");
      await page.emulateMedia({ forcedColors: "active" });
      assert.equal(await page.evaluate(() => matchMedia("(forced-colors: active)").matches), true);
      const style = await overview.evaluate((node) => {
        const style = getComputedStyle(node);
        return { outline: style.outlineStyle, underline: style.textDecorationLine };
      });
      assert.equal(style.outline, "solid");
      assert.equal(style.underline, "underline");
      await page.keyboard.press("End");
      await tabs.getByRole("tab", { name: "Settings", selected: true }).waitFor();
      await focused(settings);
    },
  })),
  {
    id: "recipes-composition--settings",
    async run(page) {
      const name = page.getByRole("textbox", { name: "Workspace name" });
      await name.waitFor();
      await page.keyboard.press("Tab");
      await focused(name);
      await accessible(page, "initial settings recipe");
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.press("Backspace");
      await page.getByRole("button", { name: "Save settings" }).click();
      await focused(name);
      assert.equal(await name.getAttribute("aria-invalid"), "true");
      await accessible(page, "settings validation errors");
      await page.keyboard.type("Shared reading room");
      await page.getByRole("checkbox", { name: "Receive activity notifications" }).click();
      assert.equal(
        await page.getByRole("combobox", { name: "Digest frequency" }).isDisabled(),
        true,
      );
      await page.getByRole("button", { name: "Save settings" }).click();
      await page.getByRole("status").filter({ hasText: "Settings saved" }).waitFor();
      assert.equal(await page.getByRole("button", { name: "Save settings" }).isDisabled(), true);
      await accessible(page, "saved settings recipe");
      await name.fill("Discard this draft");
      await page.getByRole("button", { name: "Discard changes" }).click();
      assert.equal(await name.inputValue(), "Shared reading room");
    },
  },
  {
    id: "recipes-composition--searchable-list",
    async run(page) {
      await page.setViewportSize({ width: 375, height: 812 });
      const search = page.getByRole("searchbox", { name: "Search documents" });
      await search.waitFor();
      await search.fill("reference");
      assert.equal(await page.getByRole("status").textContent(), "2 documents found");
      const trigger = page.getByRole("button", { name: "Show filters" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      const references = page.getByRole("checkbox", { name: /References/ });
      await references.check();
      await accessible(page, "mobile open list filters");
      await page.getByRole("button", { name: "Close filters" }).click();
      await focused(trigger);
      await search.fill("does not match");
      await page.getByText("No matching documents.").waitFor();
      await trigger.click();
      assert.equal(await references.isChecked(), true);
      assert.equal(await references.isDisabled(), false);
      await accessible(page, "mobile no-results with retained selection");
      await page.getByRole("button", { name: "Close filters" }).click();
      await page.getByRole("button", { name: "Clear search and filters" }).click();
      assert.equal(await search.inputValue(), "");
      assert.equal(await page.getByRole("status").textContent(), "4 documents found");
    },
  },
  {
    id: "recipes-composition--sortable-table",
    async run(page) {
      const total = page.getByRole("button", { name: "Total", exact: true });
      await total.waitFor();
      await total.focus();
      await page.keyboard.press("Enter");
      assert.equal(
        await page.getByRole("columnheader", { name: /Total/ }).getAttribute("aria-sort"),
        "ascending",
      );
      const values = () =>
        page.getByRole("table", { name: "Invoices" }).locator("tbody td").allTextContents();
      assert.deepEqual(await values(), ["$85.50", "$120.00", "$120.00", "$240.00"]);
      await page.getByRole("button", { name: "Sort total descending" }).focus();
      await page.keyboard.press("Enter");
      assert.deepEqual(await values(), ["$240.00", "$120.00", "$120.00", "$85.50"]);
      await accessible(page, "sorted recipe table");
    },
  },
  {
    id: "recipes-composition--destructive-confirmation-flow",
    async run(page) {
      const trigger = page.getByRole("button", { name: "Delete draft reading list" });
      await trigger.waitFor();
      await page.keyboard.press("Tab");
      await focused(trigger);
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Delete draft reading list?" });
      await dialog.waitFor();
      await focused(dialog.getByRole("button", { name: "Keep list" }));
      await accessible(page, "open destructive confirmation");
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await focused(trigger);
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      await page.keyboard.press("Tab");
      await focused(dialog.getByRole("button", { name: "Confirm delete" }));
      await page.keyboard.press("Tab");
      await focused(dialog.getByRole("button", { name: "Keep list" }));
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Enter");
      await dialog.waitFor({ state: "hidden" });
      await focused(page.getByRole("status"));
      await accessible(page, "deleted list surviving focus target");
    },
  },
  ...[
    ["recipes-composition--settings-save-failure", "Save settings", "Settings could not be saved."],
    ["recipes-composition--delete-failure", "Confirm delete", "The list could not be deleted."],
  ].map(([id, action, error]) => ({
    id,
    async run(page) {
      if (id.includes("settings")) {
        const name = page.getByRole("textbox", { name: "Workspace name" });
        await name.fill("Retained retry draft");
      } else {
        await page.getByRole("button", { name: "Delete draft reading list" }).click();
      }
      await page.getByRole("button", { name: action }).click();
      await page.getByRole("alert").filter({ hasText: error }).waitFor();
      if (id.includes("settings")) {
        assert.equal(
          await page.getByRole("textbox", { name: "Workspace name" }).inputValue(),
          "Retained retry draft",
        );
      } else {
        assert.equal(await page.getByRole("dialog").isVisible(), true);
        assert.equal(await page.getByRole("button", { name: "Confirm delete" }).isEnabled(), true);
      }
      await accessible(page, `${id} recovery`);
    },
  })),
  ...[
    ["recipes-composition--empty-list", "No matching documents."],
    ["recipes-composition--empty-table", "No invoices available."],
  ].map(([id, text]) => ({
    id,
    async run(page) {
      await page.getByText(text).waitFor();
      await accessible(page, id);
    },
  })),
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
      assert.equal(
        await menu.getByRole("menuitem", { name: "Archive project" }).getAttribute("aria-disabled"),
        "true",
      );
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
  {
    id: "components-dialog--nested-dialogs",
    async run(page) {
      const opener = page.getByRole("button", { name: "Open workspace", exact: true });
      const parent = page.getByRole("dialog", { name: "Workspace", exact: true });
      await opener.waitFor();
      await opener.focus();
      await page.keyboard.press("Enter");
      await parent.waitFor();
      const trigger = parent.getByRole("button", { name: "Open note details" });
      const child = page.getByRole("dialog", { name: "Note details", exact: true });
      for (const attempt of ["open", "reopen"]) {
        await trigger.focus();
        await page.keyboard.press("Enter");
        await child.waitFor();
        assert.equal(await child.evaluate((node) => node.matches(":modal")), true);
        const close = child.getByRole("button", { name: "Close dialog" });
        await focused(close);
        for (const key of ["Tab", "Shift+Tab"]) {
          await page.keyboard.press(key);
          await focused(close);
        }
        await accessible(page, `${attempt} nested dialog`);
        await page.keyboard.press("Escape");
        await child.waitFor({ state: "hidden" });
        await focused(trigger);
        assert.equal(await parent.evaluate((node) => node.matches(":modal")), true);
      }
      await accessible(page, "surviving parent dialog");
      await page.keyboard.press("Escape");
      await parent.waitFor({ state: "hidden" });
      await focused(opener);
    },
  },
  ...[
    ["components-dialog--playground", "Open dialog", "Project details", "Close dialog"],
    [
      "components-dialog--custom-close-action",
      "Open preferences",
      "Preferences",
      "Close preferences",
    ],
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
    // While Storybook is still rendering, the story's own open request and a later Controls
    // change or reset are all queued, and Storybook renders only the latest args. The drawer
    // must follow that latest change instead of waiting for its own request to render.
    id: "components-drawer--playground",
    name: "components-drawer--playground: Controls and reset win over a pending open",
    async run(page) {
      const storyId = "components-drawer--playground";
      const trigger = page.getByRole("button", { name: "Open drawer", exact: true });
      const drawer = page.getByRole("dialog", { name: "Review details" });
      const settled = () =>
        page.waitForFunction(() => {
          const render = window.__STORYBOOK_PREVIEW__.currentRender;
          return render?.phase === "finished" && !render.rerenderEnqueued;
        });
      await trigger.waitFor();
      for (const change of ["Controls", "reset"]) {
        await settled();
        const button = await trigger.elementHandle();
        await page.evaluate(
          ({ button, change, storyId, events }) => {
            const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
            // An unchanged arg update starts a render, so the next updates are queued behind it.
            channel.emit(events.update, { storyId, updatedArgs: { title: "Review details" } });
            if (!window.__STORYBOOK_PREVIEW__.currentRender.isPending())
              throw new Error("Expected a render in progress");
            button.click();
            if (change === "Controls")
              channel.emit(events.update, { storyId, updatedArgs: { open: false } });
            else channel.emit(events.reset, { storyId });
          },
          {
            button,
            change,
            storyId,
            events: { update: UPDATE_STORY_ARGS, reset: RESET_STORY_ARGS },
          },
        );
        await settled();
        const args = await page.evaluate(
          (id) => window.__STORYBOOK_PREVIEW__.storyStoreValue.args.get(id),
          storyId,
        );
        assert.equal(args.open, false, `${change}: open arg`);
        assert.equal(
          await drawer.isVisible(),
          false,
          `${change}: the drawer follows the latest open arg`,
        );
      }
    },
  },
  {
    // Mermaid draws edge labels as HTML paragraphs on its own label background (#200).
    id: "integrations-runtime-adapters--diagrams",
    async run(page, theme) {
      const label = page.locator(".edgeLabel p", { hasText: "styles" });
      await label.waitFor();
      assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
      await accessible(page, `${theme} Mermaid diagram with a labelled edge`);
    },
  },
  {
    id: "components-fieldgroup--validation-error",
    async run(page) {
      const input = page.getByRole("textbox", { name: "Project name" });
      await input.waitFor();
      await page.keyboard.press("Tab");
      await focused(input);
      assert.equal(await input.getAttribute("aria-invalid"), "true");
      const description = await input.evaluate((node) =>
        node
          .getAttribute("aria-describedby")
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent),
      );
      assert.deepEqual(description, [
        "Use a name your team will recognize.",
        "Enter a project name before saving.",
      ]);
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
  ...[
    ["components-multiselect--grouped-options", "Product", "listbox", ""],
    ["components-multiselect--no-matching-options", "No options", null, ""],
    ["components-multiselect--no-options", "No options", null, "No options"],
    ["components-multiselect--loading", "Loading...", null, "Loading..."],
  ].map(([id, text, role, status]) => ({
    id,
    play: true,
    async run(page) {
      await completedPlay(page);
      const menu = page.locator("[id$='-listbox']");
      await menu.getByText(text, { exact: true }).waitFor();
      assert.equal(await menu.getAttribute("role"), role, "only a menu with options is a list box");
      assert.equal(
        await page.getByRole("status").textContent(),
        status,
        "the status announces only what react-select's live region doesn't",
      );
      const input = page.getByRole("combobox", { name: "Project teams" });
      assert.equal(await input.getAttribute("aria-controls"), await menu.getAttribute("id"));
      await accessible(page, `open menu showing ${text}`);
    },
  })),
];

// Each case has its own time limit and the suite has none. A shared deadline for every case
// stopped fitting as cases were added, and slower runners ran out of it partway through the
// dark-theme pass (#167).
describe("documented Storybook controls preserve keyboard behavior and automated accessibility", () => {
  let server, browser, base;

  before(
    async () => {
      base = process.env.STORYBOOK_TEST_URL;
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
      assert.ok(
        base.endsWith("/"),
        "STORYBOOK_TEST_URL must include the base path and trailing slash",
      );
      browser = await chromium.launch();
    },
    { timeout: 60000 },
  );

  after(async () => {
    await browser?.close();
    if (server)
      await new Promise((resolve, reject) =>
        server.httpServer.close((error) => (error ? reject(error) : resolve())),
      );
  });

  test("every case has a canonical story in the Storybook index", { timeout: 25000 }, async () => {
    const context = await browser.newContext();
    try {
      const response = await context.request.get(new URL("index.json", base).href);
      assert.ok(response.ok(), "Local Storybook index must exist");
      const index = await response.json();
      for (const check of checks) {
        assert.equal(index.entries[check.id]?.type, "story", `Missing canonical story ${check.id}`);
      }
    } finally {
      await context.close();
    }
  });

  for (const theme of ["light", "dark"]) {
    for (const check of checks) {
      test(`${check.name ?? check.id} (${theme})`, { timeout: 25000 }, async () => {
        const context = await browser.newContext();
        try {
          const page = await context.newPage();
          page.setDefaultTimeout(5000);
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (check.play) await observePlay(page, check.id);
          const url = new URL("iframe.html", base);
          url.search = new URLSearchParams({
            id: check.id,
            viewMode: "story",
            globals: `theme:${theme}`,
          }).toString();
          await page.goto(url.href);
          await page.locator(`html[data-theme="${theme}"]`).waitFor({ state: "attached" });
          await check.run(page, theme);
          assert.deepEqual(errors, [], "Storybook canvas runtime errors");
        } finally {
          await context.close();
        }
      });
    }
  }
});
