/**
 * Returns the template preview options from the page's query string.
 *
 * - `showHeader`: `false` when `header=off`.
 * - `stickyFooter`: `true` when `footer=sticky`.
 * - `longContent`: `true` when `content=long`.
 * - `theme`: the `theme` parameter, or `null` when there is none.
 */
export function previewOptions() {
  const params = new URLSearchParams(location.search);
  return {
    showHeader: params.get("header") !== "off",
    stickyFooter: params.get("footer") === "sticky",
    longContent: params.get("content") === "long",
    theme: params.get("theme"),
  };
}

/** Applies a `light` or `dark` theme to the page. Other values, including `null`, are ignored. */
export function applyPreviewTheme(theme: string | null) {
  if (theme === "light" || theme === "dark") {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }
}
