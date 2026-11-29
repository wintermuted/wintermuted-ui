import { test, expect } from "@playwright/test";
import { environmentCases } from "./environment-cases.mjs";

const cases = [
  { id: "components-button--playground", role: "button", name: "Save changes" },
  { id: "components-button--disabled", role: "button", name: "Save changes", disabled: true },
  { id: "components-table--playground", role: "table", name: "Example project status" },
  { id: "components-tabs--playground", role: "tablist", name: "Project details" },
  { id: "components-fieldgroup--validation-error", role: "textbox", name: "Project name", invalid: true },
  {
    id: "components-menu--playground", role: "button", name: "Project actions",
    open: { key: "ArrowDown", role: "menu", name: "Project actions" },
  },
  {
    id: "components-dialog--playground", role: "button", name: "Open dialog",
    open: { key: "Enter", role: "dialog", name: "Project details" },
  },
  {
    id: "components-multiselect--playground", role: "combobox", name: "Project teams",
    open: { key: "ArrowDown", role: "option", name: "Design" },
  },
  ...environmentCases,
];

for (const state of cases) {
  test(state.snapshot ?? state.id, async ({ page, request, baseURL }, testInfo) => {
    const theme = testInfo.project.name.startsWith("dark-") ? "dark" : "light";
    const index = await request.get(new URL("index.json", baseURL).href);
    expect(index.ok(), "Storybook index must exist").toBe(true);
    expect((await index.json()).entries[state.id]?.type, `Missing canonical story: ${state.id}`).toBe("story");
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    // Local canvases have no external assets; fail rather than depending on remote catalogs or fonts.
    await page.route("**/*", route => {
      if (new URL(route.request().url()).origin === new URL(baseURL).origin) return route.continue();
      errors.push(`Unexpected external request: ${route.request().url()}`);
      return route.abort();
    });
    const url = new URL("iframe.html", baseURL);
    url.search = new URLSearchParams({ id: state.id, viewMode: "story", globals: `theme:${theme}` }).toString();
    if (state.forcedColors) await page.emulateMedia({ forcedColors: "active" });
    const response = await page.goto(url.href);
    expect(response?.ok(), "Storybook canvas must exist").toBe(true);
    if (state.documentDirection) {
      await page.evaluate(direction => { document.documentElement.dir = direction; }, state.documentDirection);
    }
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const control = state.selector ? page.locator(state.selector) : page.getByRole(state.role, { name: state.name, exact: true });
    await expect(control).toBeVisible();
    if (state.direction) await expect(control).toHaveCSS("direction", state.direction);
    if (state.forcedColors) expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
    if (state.disabled) await expect(control).toBeDisabled();
    if (state.invalid) {
      await expect(control).toHaveAttribute("aria-invalid", "true");
      await expect(page.getByText("Enter a project name before saving.", { exact: true })).toBeVisible();
    }
    if (state.open) {
      await control.focus();
      await page.keyboard.press(state.open.key);
      await expect(page.getByRole(state.open.role, { name: state.open.name, exact: true })).toBeVisible();
    }
    if (state.prepare) await state.prepare(page, control);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, image => image.decode()));
    });
    // Capture the whole viewport: native top-layer dialogs and portaled menus must not be cropped out.
    await expect(page).toHaveScreenshot(`${state.snapshot ?? state.id}${state.open ? "-open" : ""}.png`);
    expect(errors, "Storybook canvas runtime or asset errors").toEqual([]);
  });
}
