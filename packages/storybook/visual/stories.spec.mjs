import { test, expect } from "@playwright/test";
import { environmentCases } from "./environment-cases.mjs";

const cases = [
  { id: "components-button--playground", role: "button", name: "Save changes" },
  { id: "components-button--disabled", role: "button", name: "Save changes", disabled: true },
  { id: "components-table--playground", role: "table", name: "Example project status" },
  { id: "components-tabs--playground", role: "tablist", name: "Project details" },
  {
    id: "components-fieldgroup--validation-error",
    role: "textbox",
    name: "Project name",
    invalid: true,
  },
  {
    id: "components-menu--playground",
    role: "button",
    name: "Project actions",
    open: { key: "ArrowDown", role: "menu", name: "Project actions" },
  },
  {
    id: "components-dialog--playground",
    role: "button",
    name: "Open dialog",
    open: { key: "Enter", role: "dialog", name: "Project details" },
  },
  {
    id: "components-multiselect--playground",
    role: "combobox",
    name: "Project teams",
    open: { key: "ArrowDown", role: "option", name: "Design" },
  },
  ...["default", "compact", "comfortable"].map((density) => ({
    id: `components-table--${density}-density`,
    role: "region",
    name: `${density} workspace`,
    async prepare(page, control) {
      await expect(control).toHaveAttribute("data-density", density);
      await expect(control.getByRole("textbox", { name: "Project name" })).toHaveValue(
        "Component library",
      );
      await expect(control.getByRole("combobox", { name: "Status" })).toHaveValue("review");
      await expect(
        control.getByRole("button", { name: "Unavailable", exact: true }),
      ).toBeDisabled();
      await expect(control.getByRole("button", { name: "List", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(control.getByRole("table", { name: "Project status" })).toBeVisible();
      await expect(control.getByRole("button", { name: "Always comfortable" })).toBeVisible();
      await expect(control.getByRole("button", { name: "Always original spacing" })).toBeVisible();
    },
  })),
  {
    id: "components-textarea--invalid",
    role: "textbox",
    name: "Project notes",
    async prepare(page, control) {
      await expect(control).toHaveAttribute("aria-invalid", "true");
      await expect(control).toHaveValue("Notes need revision");
      await expect(page.getByText("Shorten these notes.", { exact: true })).toBeVisible();
    },
  },
  {
    id: "components-checkbox--playground",
    role: "checkbox",
    name: "Accept terms",
    snapshot: "components-checkbox--playground-checked",
    async prepare(page, control) {
      await expect(control).not.toBeChecked();
      await control.focus();
      await page.keyboard.press("Space");
      await expect(control).toBeChecked();
      await expect(control).toBeFocused();
    },
  },
  {
    id: "components-radio-group--playground",
    role: "radio",
    name: "Email",
    snapshot: "components-radio-group--playground-sms-selected",
    async prepare(page, control) {
      await expect(control).toBeChecked();
      await expect(page.getByRole("radio", { name: "Fax", exact: true })).toBeDisabled();
      await control.focus();
      await page.keyboard.press("ArrowRight");
      const sms = page.getByRole("radio", { name: "SMS", exact: true });
      await expect(sms).toBeChecked();
      await expect(sms).toBeFocused();
      await expect(control).not.toBeChecked();
    },
  },
  {
    id: "components-switch--disabled",
    role: "switch",
    name: "Email notifications",
    disabled: true,
    async prepare(page, control) {
      await expect(control).toBeChecked();
    },
  },
  {
    id: "components-slider--playground",
    role: "slider",
    name: "Volume",
    snapshot: "components-slider--playground-30-percent",
    async prepare(page, control) {
      await expect(control).toHaveValue("25");
      await control.focus();
      await page.keyboard.press("ArrowRight");
      await expect(page.getByText("Current volume: 30%", { exact: true })).toBeVisible();
      await expect(control).toHaveValue("30");
      await expect(control).toBeFocused();
    },
  },
  {
    id: "components-filterpanel--narrow",
    role: "button",
    name: "Refine",
    viewport: "narrow",
    snapshot: "components-filterpanel--narrow-collapsed",
    async prepare(page, control) {
      await expect(control).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByRole("textbox", { name: "Find documents" })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Owner" })).toBeHidden();
    },
  },
  {
    id: "components-filterpanel--narrow",
    role: "button",
    name: "Refine",
    viewport: "narrow",
    snapshot: "components-filterpanel--narrow-open",
    open: { key: "Enter", role: "button", name: "Close refinement" },
    async prepare(page, control) {
      await expect(control).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByRole("textbox", { name: "Owner" })).toHaveValue("Ada");
      await expect(page.getByRole("combobox", { name: "Document type" })).toHaveValue("all");
      await expect(page.getByRole("button", { name: "Dismiss refinement" })).toBeVisible();
    },
  },
  {
    id: "components-filterpanel--wide",
    role: "textbox",
    name: "Owner",
    viewport: "wide",
    async prepare(page, control) {
      await expect(control).toHaveValue("Ada");
      await expect(page.getByRole("combobox", { name: "Document type" })).toHaveValue("all");
      await expect(page.getByRole("textbox", { name: "Find documents" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Refine", exact: true })).toBeHidden();
      await expect(page.getByRole("button", { name: "Dismiss refinement" })).toBeHidden();
    },
  },
  {
    id: "recipes-composition--settings",
    role: "textbox",
    name: "Workspace name",
    async prepare(page, control) {
      await expect(control).toHaveValue("Documentation workspace");
      await expect(
        page.getByRole("checkbox", { name: "Receive activity notifications" }),
      ).toBeChecked();
      await expect(page.getByRole("combobox", { name: "Digest frequency" })).toHaveValue("weekly");
      await expect(page.getByRole("button", { name: "Save settings" })).toBeDisabled();
      await expect(page.getByRole("button", { name: "Discard changes" })).toBeDisabled();
    },
  },
  {
    id: "recipes-composition--searchable-list",
    role: "searchbox",
    name: "Search documents",
    snapshot: "recipes-composition--searchable-list-filtered",
    async prepare(page, control) {
      await control.fill("reference");
      await expect(page.getByRole("status")).toHaveText("2 documents found");
      await expect(page.getByRole("listitem")).toHaveText([
        "Keyboard shortcuts reference",
        "Notification preferences reference",
      ]);
      await expect(page.getByRole("button", { name: "Clear search and filters" })).toBeEnabled();
    },
  },
  {
    id: "recipes-composition--sortable-table",
    role: "table",
    name: "Invoices",
    snapshot: "recipes-composition--sortable-table-total-descending",
    async prepare(page, control) {
      await control.getByRole("button", { name: "Total", exact: true }).click();
      await control.getByRole("button", { name: "Sort total descending" }).click();
      await expect(control.getByRole("columnheader").filter({ hasText: "Total" })).toHaveAttribute(
        "aria-sort",
        "descending",
      );
      await expect(control.locator("tbody td")).toHaveText([
        "$240.00",
        "$120.00",
        "$120.00",
        "$85.50",
      ]);
    },
  },
  {
    id: "recipes-composition--destructive-confirmation-flow",
    role: "button",
    name: "Delete draft reading list",
    open: { key: "Enter", role: "dialog", name: "Delete draft reading list?" },
    async prepare(page) {
      const dialog = page.getByRole("dialog", { name: "Delete draft reading list?" });
      await expect(dialog).toHaveJSProperty("open", true);
      await expect(dialog.getByRole("button", { name: "Keep list" })).toBeFocused();
      await expect(dialog.getByRole("button", { name: "Confirm delete" })).toBeEnabled();
    },
  },
  {
    id: "components-tooltip--scrolling-edge",
    role: "button",
    name: "Bookmark route",
    snapshot: "components-tooltip--scrolling-edge-open",
    async prepare(page, control) {
      await control.focus();
      const tooltip = page.getByRole("tooltip", {
        name: "Bookmark this route for later",
        exact: true,
      });
      await expect(tooltip).toBeVisible();
      expect(await tooltip.evaluate((node) => node.matches(":popover-open"))).toBe(true);
      const box = await tooltip.boundingBox();
      const viewport = page.viewportSize();
      expect(
        box.x >= 0 && box.x + box.width <= viewport.width,
        "the tooltip stays inside the viewport",
      ).toBe(true);
    },
  },
  ...environmentCases,
];

for (const state of cases) {
  test(state.snapshot || state.id, async ({ page, request, baseURL }, testInfo) => {
    test.skip(
      state.viewport && !testInfo.project.name.endsWith(`-${state.viewport}`),
      "Fixed responsive story is captured only at its documented viewport",
    );
    const theme = testInfo.project.name.startsWith("dark-") ? "dark" : "light";
    const index = await request.get(new URL("index.json", baseURL).href);
    expect(index.ok(), "Storybook index must exist").toBe(true);
    expect(
      (await index.json()).entries[state.id]?.type,
      `Missing canonical story: ${state.id}`,
    ).toBe("story");
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    // Local canvases have no external assets; fail rather than depending on remote catalogs or fonts.
    await page.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === new URL(baseURL).origin)
        return route.continue();
      errors.push(`Unexpected external request: ${route.request().url()}`);
      return route.abort();
    });
    const url = new URL("iframe.html", baseURL);
    url.search = new URLSearchParams({
      id: state.id,
      viewMode: "story",
      globals: `theme:${theme}`,
    }).toString();
    if (state.forcedColors) await page.emulateMedia({ forcedColors: "active" });
    const response = await page.goto(url.href);
    expect(response?.ok(), "Storybook canvas must exist").toBe(true);
    if (state.documentDirection) {
      await page.evaluate((direction) => {
        document.documentElement.dir = direction;
      }, state.documentDirection);
    }
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const control = state.selector
      ? page.locator(state.selector)
      : page.getByRole(state.role, { name: state.name, exact: true });
    await expect(control).toBeVisible();
    if (state.direction) await expect(control).toHaveCSS("direction", state.direction);
    if (state.forcedColors)
      expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
    if (state.disabled) await expect(control).toBeDisabled();
    if (state.invalid) {
      await expect(control).toHaveAttribute("aria-invalid", "true");
      await expect(
        page.getByText("Enter a project name before saving.", { exact: true }),
      ).toBeVisible();
    }
    if (state.open) {
      await control.focus();
      await page.keyboard.press(state.open.key);
      await expect(
        page.getByRole(state.open.role, { name: state.open.name, exact: true }),
      ).toBeVisible();
    }
    if (state.prepare) await state.prepare(page, control);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, (image) => image.decode()));
    });
    // Capture the whole viewport: native top-layer dialogs and portaled menus must not be cropped out.
    await expect(page).toHaveScreenshot(
      `${state.snapshot || `${state.id}${state.open ? "-open" : ""}`}.png`,
    );
    expect(errors, "Storybook canvas runtime or asset errors").toEqual([]);
  });
}
