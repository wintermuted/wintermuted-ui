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
