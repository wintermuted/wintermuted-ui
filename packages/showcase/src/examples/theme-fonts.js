export const fontRoles = [
  { name: "--wm-font-sans", label: "Body font" },
  { name: "--wm-font-heading", label: "Heading font" },
  { name: "--wm-font-mono", label: "Code font" },
];

export const fontStacks = [
  { label: "System sans", value: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
  { label: "Classic sans", value: '"Helvetica Neue", Arial, sans-serif' },
  { label: "Editorial serif", value: 'Georgia, "Times New Roman", serif' },
  { label: "System mono", value: 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace' },
];

export const fontStackLimit = 512;
const family = String.raw`(?:"[\p{L}\p{N} _.-]+"|'[\p{L}\p{N} _.-]+'|(?!(?:inherit|initial|unset|revert|revert-layer|default)(?:\s*,|\s*$))-?[\p{L}_][\p{L}\p{N}_-]*(?: +-?[\p{L}_][\p{L}\p{N}_-]*)*)`;
export const fontStackPattern = new RegExp(String.raw`^${family}(?:\s*,\s*${family})*$`, "iu");

export function validateFontStack(draft) {
  if (typeof draft !== "string") return { error: "Enter a font-family stack." };
  const value = draft.trim().replace(/\s+/g, " ");
  if (!value || value.length > fontStackLimit || !fontStackPattern.test(value)) {
    return {
      error:
        "Use comma-separated font names (quote names with spaces), up to 512 characters. CSS functions, escapes and declarations are not allowed.",
    };
  }
  return { value };
}
