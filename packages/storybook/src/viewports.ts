import type { ViewportMap } from "storybook/viewport";

/** The Storybook viewport presets, including sizes on each side of the `FilterPanel` breakpoint. */
export const viewports = {
  narrow: {
    name: "Narrow (390 x 844)",
    styles: { width: "390px", height: "844px" },
    type: "mobile",
  },
  wide: {
    name: "Wide (1280 x 900)",
    styles: { width: "1280px", height: "900px" },
    type: "desktop",
  },
  filterBreakpoint: {
    name: "FilterPanel at 48rem (768 x 900)",
    styles: { width: "768px", height: "900px" },
    type: "tablet",
  },
  filterInline: {
    name: "FilterPanel above 48rem (769 x 900)",
    styles: { width: "769px", height: "900px" },
    type: "tablet",
  },
} satisfies ViewportMap;
