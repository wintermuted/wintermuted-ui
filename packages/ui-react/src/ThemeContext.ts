import { createContext } from "react";
import type { ThemeContextValue } from "./interfaces.js";

/**
 * The React context that {@link ThemeProvider} fills with the current theme.
 *
 * It is `null` outside a `ThemeProvider`. Read it with {@link useTheme}.
 */
export const ThemeContext = createContext<ThemeContextValue | null>(null);
