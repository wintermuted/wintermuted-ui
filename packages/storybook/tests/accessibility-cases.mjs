import assert from "node:assert/strict";
import { accessible } from "./accessibility.mjs";

async function focused(locator) {
  assert.ok(
    await locator.evaluate((node) => node === document.activeElement),
    "Expected keyboard focus",
  );
}

export const accessibilityChecks = [
  ...[
    ["first", "1", true, false],
    ["last", "20", false, true],
    ["one-page", "1", true, true],
    ["disabled", "6", true, true],
    ["huge-count", "4500000000000000", false, false],
    ["comfortable", "6", false, false],
    ["rtl", "6", false, false],
  ].map(([story, current, previousDisabled, nextDisabled]) => ({
    id: `components-pagination--${story}`,
    async run(page) {
      const nav = page.getByRole("navigation", { name: "Document pages", exact: true });
      await nav.waitFor();
      assert.equal(await nav.locator('[aria-current="page"]').textContent(), current);
      assert.equal(
        await nav.getByRole("button", { name: "Previous page", exact: true }).isDisabled(),
        previousDisabled,
      );
      assert.equal(
        await nav.getByRole("button", { name: "Next page", exact: true }).isDisabled(),
        nextDisabled,
      );
      assert.ok((await nav.locator("button").count()) <= 9);
      if (story === "disabled") {
        for (const button of await nav.locator("button").all())
          assert.equal(await button.isDisabled(), true);
      }
      if (story === "huge-count") {
        await page.setViewportSize({ width: 320, height: 900 });
        assert.equal(await nav.evaluate((node) => node.scrollWidth <= node.clientWidth), true);
      }
      await accessible(page, `${story} pagination`);
    },
  })),
  {
    id: "components-pagination--playground",
    async run(page) {
      const nav = page.getByRole("navigation", { name: "Document pages", exact: true });
      await nav.waitFor();
      await accessible(page, "controlled pagination middle window");
      const seven = nav.getByRole("button", { name: "Page 7", exact: true });
      await seven.focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () => document.querySelector('.wm-pagination [aria-current="page"]')?.textContent === "7",
      );
      const currentSeven = nav.getByRole("button", { name: "Page 7, current page", exact: true });
      await focused(currentSeven);
      await page.keyboard.press("Space");
      await focused(currentSeven);
      await accessible(page, "focused updated pagination");
      const next = nav.getByRole("button", { name: "Next page", exact: true });
      await next.focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () => document.querySelector('.wm-pagination [aria-current="page"]')?.textContent === "8",
      );
      await focused(next);
      await page.locator("#storybook-root").evaluate((node) => {
        node.dir = "rtl";
        node.dataset.density = "compact";
      });
      await page.setViewportSize({ width: 320, height: 900 });
      assert.equal(await nav.evaluate((node) => node.scrollWidth <= node.clientWidth), true);
      const pages = await nav.locator("button").allTextContents();
      const numbers = pages.filter((text) => text.trim()).map(Number);
      assert.deepEqual(
        numbers,
        [...numbers].sort((a, b) => a - b),
      );
      await accessible(page, "narrow compact RTL pagination");
    },
  },
  {
    id: "recipes-composition--paginated-document-list",
    async run(page) {
      const next = page.getByRole("button", { name: "Next document page", exact: true });
      await next.waitFor();
      await next.focus();
      await page.keyboard.press("Space");
      await page.getByRole("status").filter({ hasText: "Page 2 of 2" }).waitFor();
      assert.equal(await next.isDisabled(), true);
      await accessible(page, "last document page");
      const search = page.getByRole("searchbox", {
        name: "Search paginated documents",
        exact: true,
      });
      await search.fill("no matching record");
      await page.getByRole("status").filter({ hasText: "No matching documents." }).waitFor();
      assert.equal(await page.getByRole("navigation").count(), 0);
      await focused(search);
      await accessible(page, "empty paginated results");
      await search.fill("");
      await page.getByRole("status").filter({ hasText: "Page 1 of 2" }).waitFor();
      await focused(search);
      await accessible(page, "reset paginated results");
    },
  },
  {
    id: "components-drawer--long-content",
    async run(page) {
      const trigger = page.getByRole("button", { name: "Open drawer", exact: true });
      await trigger.waitFor();
      await trigger.focus();
      await page.keyboard.press("Enter");
      const drawer = page.getByRole("dialog", { name: "Review details", exact: true });
      await drawer.waitFor();
      const close = drawer.getByRole("button", { name: "Close details", exact: true });
      await focused(close);
      await accessible(page, "open long modal drawer");
      const last = drawer.getByRole("button", { name: "Done reviewing", exact: true });
      await last.focus();
      await page.keyboard.press("Tab");
      await focused(close);
      await page.keyboard.press("Shift+Tab");
      await focused(last);
      const nested = drawer.getByRole("button", { name: "Open confirmation", exact: true });
      await nested.click();
      await page.getByRole("dialog", { name: "Confirm review", exact: true }).waitFor();
      await accessible(page, "nested drawer confirmation");
      await page.keyboard.press("Escape");
      await page
        .getByRole("dialog", { name: "Confirm review", exact: true })
        .waitFor({ state: "hidden" });
      await focused(nested);
      assert.equal(await drawer.isVisible(), true);
      await page.keyboard.press("Escape");
      await drawer.waitFor({ state: "hidden" });
      await focused(trigger);
      await accessible(page, "dismissed modal drawer");
      const readingTrigger = page.getByRole("button", { name: "Open reading drawer", exact: true });
      await readingTrigger.focus();
      await page.keyboard.press("Enter");
      const reading = page.getByRole("dialog", { name: "Reading details", exact: true });
      await reading.waitFor();
      await page.keyboard.press("Tab");
      const body = reading.getByRole("region", { name: "Reading details", exact: true });
      await focused(body);
      await page.keyboard.press("PageDown");
      await page.waitForFunction(
        () => document.querySelector(".wm-drawer[open] > .wm-dialog-body").scrollTop > 0,
      );
      await accessible(page, "keyboard-scrolled text-only modal drawer");
      await page.keyboard.press("Escape");
      await reading.waitFor({ state: "hidden" });
      await focused(readingTrigger);
    },
  },
  {
    id: "integrations-react-runtimes--editable",
    async run(page) {
      await page.getByRole("img", { name: "Package pipeline", exact: true }).waitFor();
      await accessible(page, "optional React runtime components");
      const code = page.getByRole("textbox", { name: "Code source", exact: true });
      await code.fill("const updated: number = 7;");
      await page.waitForFunction(() => {
        const code = document.querySelector(".code-block code");
        return (
          code?.textContent === "const updated: number = 7;" && code.querySelector(".token.keyword")
        );
      });
      const source = page.getByRole("textbox", { name: "Diagram source", exact: true });
      await source.fill("");
      await page.getByRole("alert").waitFor();
      await accessible(page, "readable diagram error");
      await source.fill("flowchart LR\n Restored --> Ready");
      await page.getByRole("img", { name: "Package pipeline", exact: true }).waitFor();
      assert.equal(await page.getByRole("alert").count(), 0);
    },
  },
  {
    id: "components-codepreview--highlighted",
    async run(page) {
      await page.setViewportSize({ width: 320, height: 900 });
      const code = page.getByRole("region", { name: "html code sample", exact: true });
      await code.waitFor();
      await page.waitForFunction(() => document.querySelector(".code-block code .token"));
      assert.equal(
        await code.evaluate((node) => node.scrollWidth > node.clientWidth),
        true,
        "The highlighted line scrolls at 320 px",
      );
      await page.getByRole("button", { name: "Start a project", exact: true }).focus();
      await page.keyboard.press("Tab");
      await focused(code);
      assert.notEqual(await code.evaluate((node) => getComputedStyle(node).outlineStyle), "none");
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => document.querySelector(".code-block").scrollLeft > 0);
      await accessible(page, "keyboard-scrolled narrow highlighted code");
    },
  },
  {
    id: "components-button--playground",
    async run(page, theme) {
      const button = page.getByRole("button", { name: "Save changes", exact: true });
      await button.waitFor();
      await button.focus();
      const initial = await button.evaluate((node) => getComputedStyle(node).backgroundColor);
      await accessible(page, "focused primary button");
      await button.hover();
      assert.equal(await button.evaluate((node) => node.matches(":hover")), true);
      await accessible(page, "hovered primary button");
      const colors = await button.evaluate((node) => ({
        foreground: getComputedStyle(node).color,
        background: getComputedStyle(node).backgroundColor,
      }));
      assert.notEqual(colors.background, initial, "Primary hover remains a visible treatment");
      console.log(`Primary button (${theme}): ${JSON.stringify({ initial, ...colors })}`);
      await focused(button);
    },
  },
  {
    id: "components-popover--contextual-form",
    async run(page) {
      const trigger = page.getByRole("button", { name: "Edit project", exact: true });
      await trigger.waitFor();
      await accessible(page, "closed contextual form");
      await trigger.focus();
      await page.keyboard.press("Enter");
      const input = page.getByRole("textbox", { name: "Project name", exact: true });
      await input.waitFor();
      await focused(input);
      await input.fill("Retained accessible note");
      await accessible(page, "open edited contextual form");
      await page.getByRole("button", { name: "Save project", exact: true }).click();
      await input.waitFor({ state: "hidden" });
      await page
        .getByRole("status")
        .filter({ hasText: "Saved name: Retained accessible note" })
        .waitFor();
      await accessible(page, "saved contextual form");
      await trigger.focus();
      await page.keyboard.press("Enter");
      await input.waitFor();
      assert.equal(await input.inputValue(), "Retained accessible note");
      await accessible(page, "reopened saved contextual form");
      await page.keyboard.press("Escape");
      await input.waitFor({ state: "hidden" });
      await focused(trigger);
      await accessible(page, "dismissed contextual form");
    },
  },
  {
    id: "components-popover--nested",
    async run(page) {
      const outer = page.getByRole("button", { name: "Edit note", exact: true });
      await outer.waitFor();
      await outer.focus();
      await page.keyboard.press("Enter");
      const inner = page.getByRole("button", { name: "Edit nested note", exact: true });
      await inner.waitFor();
      await accessible(page, "open outer popover");
      await inner.focus();
      await page.keyboard.press("Enter");
      const input = page.getByRole("textbox", { name: "Note", exact: true });
      await input.waitFor();
      await input.fill("Nested draft");
      await accessible(page, "open nested popover");
      await page.keyboard.press("Escape");
      await input.waitFor({ state: "hidden" });
      await focused(inner);
      await accessible(page, "surviving outer popover");
      await page.keyboard.press("Escape");
      await inner.waitFor({ state: "hidden" });
      await focused(outer);
    },
  },
  {
    id: "components-popover--inside-dialog",
    async run(page) {
      const trigger = page.getByRole("button", { name: "Open workspace", exact: true });
      await trigger.waitFor();
      await trigger.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Workspace", exact: true });
      await dialog.waitFor();
      assert.equal(await dialog.evaluate((node) => node.matches(":modal")), true);
      await accessible(page, "modal before popover");
      const inner = dialog.getByRole("button", { name: "Edit note", exact: true });
      await inner.focus();
      await page.keyboard.press("Enter");
      const input = dialog.getByRole("textbox", { name: "Workspace note", exact: true });
      await input.waitFor();
      await input.fill("Workspace draft");
      await accessible(page, "popover in modal");
      await page.keyboard.press("Escape");
      await input.waitFor({ state: "hidden" });
      await focused(inner);
      assert.equal(await dialog.evaluate((node) => node.matches(":modal")), true);
      await accessible(page, "surviving modal");
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await focused(trigger);
    },
  },
  {
    id: "components-tooltip--playground",
    async run(page) {
      const trigger = page.getByRole("button", { name: "Save project", exact: true });
      await trigger.waitFor();
      await trigger.focus();
      const tooltip = page.getByRole("tooltip", { name: "Save the current project", exact: true });
      await tooltip.waitFor();
      const id = await tooltip.getAttribute("id");
      assert.ok((await trigger.getAttribute("aria-describedby"))?.split(/\s+/).includes(id));
      await accessible(page, "keyboard-visible tooltip");
      await page.keyboard.press("Escape");
      await tooltip.waitFor({ state: "hidden" });
      await focused(trigger);
      await accessible(page, "dismissed tooltip");
    },
  },
  {
    id: "components-colorpicker--playground",
    async run(page) {
      // Native summary is not mapped to button by every browser accessibility tree.
      const trigger = page.locator('summary[aria-label="Project accent"]');
      await trigger.waitFor();
      await trigger.focus();
      await page.keyboard.press("Enter");
      const hex = page.getByRole("textbox", { name: "Hex color", exact: true });
      await hex.waitFor();
      await accessible(page, "open color picker");
      await hex.fill("invalid");
      await page.keyboard.press("Enter");
      await page.getByRole("alert").filter({ hasText: "Enter a six-digit hex color" }).waitFor();
      assert.equal(await hex.getAttribute("aria-invalid"), "true");
      await accessible(page, "invalid hex draft");
      await hex.fill("#1d7249");
      await page.keyboard.press("Enter");
      await hex.waitFor({ state: "hidden" });
      await focused(trigger);
      await page.keyboard.press("Enter");
      await hex.waitFor();
      assert.equal(await hex.inputValue(), "#1d7249");
      await page.getByRole("button", { name: "Green ink", pressed: true }).waitFor();
      await accessible(page, "committed custom color");
      await page.getByRole("button", { name: "Blue ink", exact: true }).click();
      await hex.waitFor({ state: "hidden" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: "Blue ink", pressed: true }).waitFor();
      await accessible(page, "selected preset");
    },
  },
  {
    id: "components-toast--with-action",
    async run(page) {
      const status = page.getByRole("status").filter({ hasText: "Project archived." });
      await status.waitFor();
      const action = status.getByRole("button", { name: "Undo archive", exact: true });
      await action.focus();
      await focused(action);
      await accessible(page, "action notification");
      await page.getByRole("button", { name: "Dismiss notification", exact: true }).click();
      await status.waitFor({ state: "hidden" });
      await accessible(page, "dismissed notification");
      const trigger = page.getByRole("button", { name: "Show notification", exact: true });
      await trigger.focus();
      await page.keyboard.press("Enter");
      await status.waitFor();
      await accessible(page, "reopened action notification");
    },
  },
  {
    id: "components-actiondisclosure--with-icon-action",
    async run(page) {
      const toggle = page.getByRole("button", { name: "Record options", exact: true });
      await toggle.waitFor();
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      await accessible(page, "collapsed icon-action disclosure");
      const action = page.getByRole("button", { name: "Edit records", exact: true });
      await action.focus();
      await page.keyboard.press("Enter");
      const input = page.getByRole("textbox", { name: "Record name", exact: true });
      await input.waitFor();
      await input.fill("Retained record");
      await accessible(page, "expanded icon-action disclosure");
      await toggle.focus();
      await page.keyboard.press("Enter");
      await input.waitFor({ state: "hidden" });
      await focused(toggle);
      await accessible(page, "collapsed retained draft");
      await page.keyboard.press("Enter");
      await input.waitFor();
      assert.equal(await input.inputValue(), "Retained record");
      await accessible(page, "reopened retained draft");
    },
  },
  {
    id: "components-numberstepper--at-maximum",
    async run(page) {
      const decrease = page.getByRole("button", { name: "Decrease estimate", exact: true });
      const increase = page.getByRole("button", { name: "Increase estimate", exact: true });
      await decrease.waitFor();
      assert.equal(await increase.isDisabled(), true);
      await accessible(page, "maximum boundary");
      await decrease.focus();
      await page.keyboard.press("Enter");
      await page.getByText("9", { exact: true }).waitFor();
      assert.equal(await increase.isEnabled(), true);
      await accessible(page, "stepped below maximum");
    },
  },
  {
    id: "components-textarea--invalid",
    async run(page) {
      const input = page.getByRole("textbox", { name: "Project notes", exact: true });
      await input.waitFor();
      await input.focus();
      assert.equal(await input.getAttribute("aria-invalid"), "true");
      const descriptions = await input.evaluate((node) =>
        node
          .getAttribute("aria-describedby")
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent),
      );
      assert.deepEqual(descriptions, ["Up to 200 characters.", "Shorten these notes."]);
      await accessible(page, "invalid read-only textarea with hint and error");
    },
  },
  {
    id: "components-loadstatus--recovering",
    async run(page) {
      await page.getByRole("alert").filter({ hasText: "Records could not be loaded." }).waitFor();
      assert.equal(
        await page.getByRole("status").count(),
        0,
        "Recovery retains the error, not a duplicate loading announcement",
      );
      assert.equal(
        await page.getByRole("button", { name: "Retry records", exact: true }).isDisabled(),
        true,
      );
      await accessible(page, "recovering error with disabled retry");
    },
  },
  {
    id: "components-loadstatus--with-help",
    async run(page) {
      const trigger = page.getByRole("button", { name: "About excluded records", exact: true });
      await trigger.waitFor();
      await accessible(page, "warning with help action");
      await trigger.focus();
      const tooltip = page.getByRole("tooltip", {
        name: "Archived records are excluded.",
        exact: true,
      });
      await tooltip.waitFor();
      await accessible(page, "warning help tooltip");
      await page.keyboard.press("Escape");
      await tooltip.waitFor({ state: "hidden" });
      await focused(trigger);
    },
  },
];
