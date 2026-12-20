import { useContext } from "react";
import { ThemeContext } from "./ThemeContext.js";
import type { ThemeContextValue } from "./interfaces.js";

/**
 * Returns the current theme preference, the resolved theme and a function that changes the
 * preference.
 *
 * @throws `Error` if the component isn't inside a {@link ThemeProvider}.
 */
export function useTheme(): ThemeContextValue {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("useTheme must be used inside ThemeProvider.");
  return theme;
}
