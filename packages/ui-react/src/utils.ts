import { useEffect, useLayoutEffect } from "react";

/** Returns the class names that are strings and not empty, joined with spaces. */
export const cx = (...values: (string | false | null | undefined)[]) => values.filter(Boolean).join(" ");
/**
 * Runs an effect after the DOM updates and before the browser paints.
 *
 * It is `useLayoutEffect` in a browser and `useEffect` outside one, so server rendering doesn't
 * warn.
 */
export const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Returns the locale to format with.
 *
 * An explicit `locale` wins. Otherwise it is the document's `lang`, when that is a valid language
 * tag, or `undefined` so `Intl` uses the runtime's default locale, as it does during server
 * rendering.
 */
export function resolveLocale(locale?: string): string | undefined {
  if (locale) return locale;
  const lang = typeof document === "undefined" ? "" : document.documentElement.lang;
  if (!lang) return undefined;
  try {
    return Intl.getCanonicalLocales(lang)[0];
  } catch {
    return undefined;
  }
}

/**
 * Formats a number for display in a locale, keeping every significant fraction digit.
 *
 * @param value - The number to format.
 * @param locale - The BCP 47 locale. Defaults to the document's `lang`; see {@link resolveLocale}.
 * @param options - Extra `Intl.NumberFormat` options, such as `useGrouping: false`.
 * @returns The formatted number.
 * @throws `RangeError` if `locale` isn't a valid language tag.
 */
export function formatNumber(value: number, locale?: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(resolveLocale(locale), { maximumFractionDigits: 20, ...options }).format(value);
}
