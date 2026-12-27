import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { Decorator } from "@storybook/react-vite";
import { useGlobals } from "storybook/preview-api";
import { ThemeProvider, useTheme } from "@wintermuted/ui-react";
import { resolveTheme, type ResolvedTheme } from "@wintermuted/ui-react/theme";

/**
 * Keeps the story's theme provider in sync with the Storybook toolbar in both directions.
 *
 * Applies the toolbar's `theme` to the provider, and calls `onThemeChange` with the resolved
 * theme when the story changes the theme itself. Shows `children` unchanged.
 */
function ThemeScope({
  theme,
  onThemeChange,
  children,
}: {
  theme: ResolvedTheme;
  onThemeChange: (theme: ResolvedTheme) => void;
  children: ReactNode;
}) {
  const { preference, resolvedTheme, setPreference } = useTheme();
  const previousTheme = useRef<ResolvedTheme | null>(null);
  const previousSelection = useRef({ preference, resolvedTheme });
  useLayoutEffect(() => {
    if (previousTheme.current === theme) return;
    previousTheme.current = theme;
    if (resolveTheme(preference) !== theme) setPreference(theme);
  }, [theme, preference, setPreference]);
  useLayoutEffect(() => {
    const previous = previousSelection.current;
    previousSelection.current = { preference, resolvedTheme };
    if (previous.preference !== preference || previous.resolvedTheme !== resolvedTheme) {
      onThemeChange(resolvedTheme);
    }
  }, [preference, resolvedTheme, onThemeChange]);
  return <>{children}</>;
}

/**
 * Wraps each story in its own `ThemeProvider`, synced with the `theme` toolbar global.
 *
 * Each story stores its theme preference under its own storage key.
 */
export const withThemeProvider: Decorator = (Story, context) => {
  const [globals, updateGlobals] = useGlobals();
  const theme = globals.theme === "dark" ? "dark" : "light";
  return (
    <ThemeProvider key={context.id} storageKey={`wintermuted:storybook:${context.id}`}>
      <ThemeScope theme={theme} onThemeChange={(next) => updateGlobals({ theme: next })}>
        <Story />
      </ThemeScope>
    </ThemeProvider>
  );
};
