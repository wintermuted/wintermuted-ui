/**
 * The color theme a user has chosen.
 *
 * - `system`: follow the operating system's `prefers-color-scheme` setting.
 * - `light` and `dark`: always use that theme.
 */
export type ThemePreference = "system" | "light" | "dark";
/** The color theme applied to the page after `system` is resolved. */
export type ResolvedTheme = "light" | "dark";
/** The default `localStorage` key that stores the theme preference. */
export const DEFAULT_THEME_KEY: string = "wintermuted:theme";

/** Returns whether a value is a valid {@link ThemePreference}. */
export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

/**
 * Reads the saved theme preference from `localStorage`.
 *
 * Returns `system` outside a browser, when nothing valid is saved, or when storage can't be read.
 * A storage error is logged as a warning rather than thrown.
 *
 * @param storageKey - The `localStorage` key to read. Defaults to {@link DEFAULT_THEME_KEY}.
 * @returns The saved preference, or `system`.
 */
export function readThemePreference(storageKey = DEFAULT_THEME_KEY): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(storageKey);
    return isThemePreference(stored) ? stored : "system";
  } catch (error) {
    console.warn("Wintermuted theme preference could not be read.", error);
    return "system";
  }
}

/**
 * Returns the theme a preference resolves to.
 *
 * `system` resolves to `dark` when the browser reports `prefers-color-scheme: dark`, and to `light`
 * otherwise, including outside a browser.
 */
export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  return preference === "system"
    ? typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
    : preference;
}

/**
 * Applies a theme preference to the page.
 *
 * Sets `data-theme` and `color-scheme` on the document element. Outside a browser it only resolves
 * the preference. It doesn't save the preference.
 *
 * @returns The theme that was applied.
 */
export function applyTheme(preference: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(preference);
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
  }
  return resolved;
}

/**
 * Reads the saved theme preference and applies it to the page.
 *
 * Takes an optional `storageKey`, the `localStorage` key to read, which defaults to
 * {@link DEFAULT_THEME_KEY}.
 *
 * @returns The theme that was applied.
 */
export function initTheme({
  storageKey = DEFAULT_THEME_KEY,
}: { storageKey?: string } = {}): ResolvedTheme {
  return applyTheme(readThemePreference(storageKey));
}

/**
 * Returns an inline script that applies the saved theme before the page renders.
 *
 * The script does the same as {@link initTheme} without depending on this package, so a
 * server-rendered page can put it in a `<script>` element before its CSS to avoid a flash of the
 * wrong theme.
 *
 * @param storageKey - The `localStorage` key the script reads. Defaults to
 *   {@link DEFAULT_THEME_KEY}. It is escaped so it can't close the `<script>` element.
 * @returns The script's JavaScript source, without a `<script>` element.
 */
// Keep this synchronous bootstrap self-contained so SSR can emit it before CSS.
export function getThemeScript(storageKey = DEFAULT_THEME_KEY) {
  const key = JSON.stringify(storageKey).replace(/</g, "\\u003c");
  return `(function(){var p="system";try{var s=localStorage.getItem(${key});if(s==="light"||s==="dark")p=s;}catch(e){console.warn("Wintermuted theme preference could not be read.",e);}var t=p==="system"?(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):p;document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;})();`;
}
