import { expect } from "@playwright/test";

const tabs = {
  id: "components-tabs--right-to-left",
  role: "tablist",
  name: "Project details",
  direction: "rtl",
};
const slider = {
  id: "components-slider--right-to-left",
  role: "slider",
  name: "Volume",
  direction: "rtl",
};
const toggle = {
  id: "components-togglegroup--right-to-left",
  role: "group",
  name: "Project view",
  direction: "rtl",
};
const popover = {
  id: "components-popover--contextual-form",
  role: "button",
  name: "Edit project",
  open: { key: "Enter", role: "group", name: "Edit project" },
};

async function focusTab(page) {
  const tab = page.getByRole("tab", { name: "Overview", exact: true });
  await tab.focus();
  await expect(tab).toBeFocused();
  await expect(tab).toHaveAttribute("aria-selected", "true");
}

async function focusToggle(page) {
  const button = page.getByRole("button", { name: "List", exact: true });
  await button.focus();
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute("aria-pressed", "true");
}

async function focusSlider(page, control) {
  await control.focus();
  await expect(control).toBeFocused();
  await expect(control).toHaveValue("25");
}

async function focusedPopover(page) {
  const panel = page.getByRole("group", { name: "Edit project", exact: true });
  await expect(panel).toHaveJSProperty("popover", "manual");
  await expect(page.locator(".wm-popover:popover-open")).toHaveCount(1);
  await expect(page.getByRole("textbox", { name: "Project name", exact: true })).toBeFocused();
  await expect(page.getByRole("button", { name: "Save project", exact: true })).toBeVisible();
  await expect
    .poll(() =>
      panel.evaluate((node) => {
        const rect = node.getBoundingClientRect();
        return (
          rect.left >= 7 &&
          rect.top >= 7 &&
          rect.right <= innerWidth - 7 &&
          rect.bottom <= innerHeight - 7
        );
      }),
    )
    .toBe(true);
}

async function staticSkeleton(page, control) {
  await expect(control).toHaveAttribute("aria-hidden", "true");
  await expect(control).toHaveCSS("animation-name", "none");
  await expect(control).toHaveCSS("opacity", "1");
}

// Each case runs in the existing four pinned theme/viewport projects.
export const environmentCases = [
  { ...tabs, prepare: focusTab },
  { ...slider, prepare: focusSlider },
  { ...toggle, prepare: focusToggle },
  {
    ...tabs,
    snapshot: "components-tabs--right-to-left-forced-colors",
    forcedColors: true,
    prepare: focusTab,
  },
  {
    ...slider,
    snapshot: "components-slider--right-to-left-forced-colors",
    forcedColors: true,
    prepare: focusSlider,
  },
  {
    ...toggle,
    snapshot: "components-togglegroup--right-to-left-forced-colors",
    forcedColors: true,
    prepare: focusToggle,
  },
  { id: "components-skeleton--playground", selector: ".wm-skeleton", prepare: staticSkeleton },
  { id: "components-skeleton--circle", selector: ".wm-skeleton-circle", prepare: staticSkeleton },
  { ...popover, prepare: focusedPopover },
  {
    ...popover,
    id: "components-popover--edge-placement",
    prepare: async (page) => {
      await focusedPopover(page);
      await expect(page.locator(".wm-popover:popover-open")).toHaveAttribute(
        "data-placement",
        "above",
      );
    },
  },
  {
    ...popover,
    snapshot: "components-popover--contextual-form-rtl-open",
    documentDirection: "rtl",
    direction: "rtl",
    prepare: focusedPopover,
  },
  {
    ...popover,
    snapshot: "components-popover--contextual-form-forced-colors-open",
    forcedColors: true,
    prepare: focusedPopover,
  },
];
