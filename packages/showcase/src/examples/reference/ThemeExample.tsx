import React from "react";
import { ThemeProvider, ThemeSelect, useTheme } from "@wintermuted/ui-react";

export function ThemePreference() {
  const { preference, resolvedTheme } = useTheme();
  return <><ThemeSelect label="Reference appearance" /><p>Preference: {preference}. Resolved: {resolvedTheme}.</p></>;
}

export default function ThemeExample() {
  return <ThemeProvider storageKey="wm-showcase-theme"><ThemePreference /></ThemeProvider>;
}
