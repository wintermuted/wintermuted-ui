import React from "react";
import { createPortal } from "react-dom";
import { ThemeProvider, ThemeSelect, useTheme } from "@wintermuted/ui-react";

/** Shows a theme selector in the site footer's `#site-appearance` element, if the page has one. */
export function FooterAppearance() {
  const container = document.getElementById("site-appearance");
  return container ? createPortal(<ThemeSelect id="site-appearance-select" />, container) : null;
}

/** Shows a theme selector with the current preference and resolved theme. */
export function ThemePreference() {
  const { preference, resolvedTheme } = useTheme();
  return (
    <>
      <ThemeSelect label="Reference appearance" />
      <p>
        Preference: {preference}. Resolved: {resolvedTheme}.
      </p>
    </>
  );
}

/**
 * Shows the theme selectors inside a theme provider that stores the preference under
 * `wm-showcase-theme`.
 */
export default function ThemeExample() {
  return (
    <ThemeProvider storageKey="wm-showcase-theme">
      <FooterAppearance />
      <ThemePreference />
    </ThemeProvider>
  );
}
