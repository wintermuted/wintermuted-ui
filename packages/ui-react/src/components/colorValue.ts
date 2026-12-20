/**
 * Turns a color typed by the user into a lowercase six-digit hex color.
 *
 * Surrounding whitespace and a missing leading `#` are accepted. Three-digit and eight-digit forms
 * are not.
 *
 * @returns The color, such as `#1a2b3c`, or `null` if the value isn't a six-digit hex color.
 */
export function normalizeHex(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return /^#[0-9a-fA-F]{6}$/.test(normalized) ? normalized.toLowerCase() : null;
}
