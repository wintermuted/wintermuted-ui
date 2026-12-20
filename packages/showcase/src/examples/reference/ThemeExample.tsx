import React from "react";
import { createPortal } from "react-dom";
import { ThemeProvider, ThemeSelect, useTheme } from "@wintermuted/ui-react";

export function FooterAppearance() {
  const container = document.getElementById("site-appearance");
  return container ? createPortal(<ThemeSelect id="site-appearance-select" />, container) : null;
}

export function ThemePreference() {
  const { preference, resolvedTheme } = useTheme();
  return <><ThemeSelect label="Reference appearance" /><p>Preference: {preference}. Resolved: {resolvedTheme}.</p></>;
}

export default function ThemeExample() {
  return <ThemeProvider storageKey="wm-showcase-theme"><FooterAppearance /><ThemePreference /></ThemeProvider>;
}
