export function previewOptions() {
  const params = new URLSearchParams(location.search);
  return {
    showHeader: params.get("header") !== "off",
    stickyFooter: params.get("footer") === "sticky",
    longContent: params.get("content") === "long",
    theme: params.get("theme"),
  };
}

export function applyPreviewTheme(theme: string | null) {
  if (theme === "light" || theme === "dark") {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }
}
