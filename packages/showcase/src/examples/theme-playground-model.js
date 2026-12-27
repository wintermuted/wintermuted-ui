import { fontRoles, validateFontStack } from "./theme-fonts.js";

export const tokens = [
  ["--wm-color-bg", "Page background", "Surfaces"],
  ["--wm-color-surface-solid", "Solid card surface", "Surfaces"],
  ["--wm-color-surface-muted", "Muted surface", "Surfaces"],
  ["--wm-color-surface-strong", "Strong surface", "Surfaces"],
  ["--wm-color-text", "Primary text", "Text and boundaries"],
  ["--wm-color-text-secondary", "Secondary text", "Text and boundaries"],
  ["--wm-color-text-muted", "Muted text", "Text and boundaries"],
  ["--wm-color-border", "Subtle border", "Text and boundaries"],
  ["--wm-color-border-strong", "Control border", "Text and boundaries"],
  ["--wm-color-accent", "Accent text and focus", "Semantic colors"],
  ["--wm-color-accent-soft", "Accent background", "Semantic colors"],
  ["--wm-color-accent-border", "Accent border", "Semantic colors"],
  ["--wm-color-success", "Success text", "Semantic colors"],
  ["--wm-color-success-soft", "Success background", "Semantic colors"],
  ["--wm-color-success-border", "Success border", "Semantic colors"],
  ["--wm-color-danger", "Danger text", "Semantic colors"],
  ["--wm-color-danger-soft", "Danger background", "Semantic colors"],
  ["--wm-color-danger-border", "Danger border", "Semantic colors"],
  ["--wm-radius-xs", "Control radius", "Spacing and shape", "length"],
  ["--wm-radius-md", "Card radius", "Spacing and shape", "length"],
  ["--wm-space-2", "Small gap", "Spacing and shape", "length"],
  ["--wm-space-4", "Content padding", "Spacing and shape", "length"],
]
  .map(([name, label, group, kind = "color"]) => ({ name, label, group, kind }))
  .concat(fontRoles.map((role) => ({ ...role, group: "Typography", kind: "font" })));

export function validateValue(token, draft) {
  if (token.kind === "font") return validateFontStack(draft);
  if (typeof draft !== "string") return { error: "Enter a text value." };
  const value = draft.trim().toLowerCase();
  if (token.kind === "color") {
    if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(value)) {
      return { error: "Enter an opaque hex color: #rgb or #rrggbb." };
    }
    return {
      value:
        value.length === 4 ? `#${[...value.slice(1)].map((char) => char + char).join("")}` : value,
    };
  }
  const match = /^(0|(?:\d+(?:\.\d+)?|\.\d+)(px|rem))$/.exec(value);
  if (!match) return { error: "Enter a nonnegative px or rem length (or 0)." };
  const number = Number.parseFloat(value);
  if (number > (match[2] === "rem" ? 4 : 64)) {
    return { error: "Use at most 64px or 4rem to keep the preview usable." };
  }
  const decimal = value
    .replace(/(?:px|rem)$/, "")
    .replace(/^0+(?=\d)/, "")
    .replace(/(\.\d*?)0+$/, "$1")
    .replace(/\.$/, "");
  return {
    value:
      !decimal || decimal === "0"
        ? "0"
        : `${decimal.startsWith(".") ? "0" : ""}${decimal}${match[2]}`,
  };
}

export function validateScope(scope) {
  return /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(scope)
    ? null
    : "Use a single class name starting with a letter, up to 64 letters, digits, hyphens or underscores.";
}

export function createState(defaults) {
  const state = {};
  for (const theme of ["light", "dark"]) {
    state[theme] = {};
    for (const token of tokens) {
      const result = validateValue(token, defaults[theme][token.name] ?? "");
      if (result.error)
        throw new Error(`Unsupported ${theme} default for ${token.name}: ${result.error}`);
      state[theme][token.name] = {
        original: result.value,
        value: result.value,
        draft: result.value,
        error: null,
      };
    }
  }
  return state;
}

export function editToken(state, theme, token, draft) {
  const entry = state[theme][token.name];
  const result = validateValue(token, draft);
  entry.draft = draft;
  entry.error = result.error ?? null;
  if (!result.error) entry.value = result.value;
}

export function resetTheme(state, theme) {
  for (const entry of Object.values(state[theme])) {
    entry.value = entry.original;
    entry.draft = entry.original;
    entry.error = null;
  }
}

export function exportCss(state, theme, target, scope) {
  if (!["light", "dark"].includes(theme)) throw new Error("Choose light or dark.");
  if (!["class", "document"].includes(target)) throw new Error("Choose a class or document scope.");
  if (target === "class" && validateScope(scope)) throw new Error(validateScope(scope));
  if (tokens.some((token) => state[theme][token.name].error))
    throw new Error("Fix invalid token drafts before copying CSS.");
  const selector = target === "document" ? ":root" : `.${scope}`;
  const declarations = tokens
    .filter((token) => {
      const entry = state[theme][token.name];
      const body = state[theme]["--wm-font-sans"];
      const preserveHeading =
        token.name === "--wm-font-heading" &&
        body.value !== body.original &&
        entry.value !== body.value;
      return entry.value !== entry.original || preserveHeading;
    })
    .map((token) => `  ${token.name}: ${state[theme][token.name].value};`);
  return `${selector}[data-theme="${theme}"] {\n${declarations.length ? declarations.join("\n") : "  /* No token overrides. */"}\n}\n`;
}

export const presetLimit = 16384;

function exactKeys(value, keys, label) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    keys.some((key) => !Object.hasOwn(value, key))
  ) {
    throw new Error(`${label} must contain exactly: ${keys.join(", ")}.`);
  }
}

export function exportPreset(state) {
  const themes = {};
  for (const theme of ["light", "dark"]) {
    themes[theme] = Object.fromEntries(
      tokens.map((token) => {
        const entry = state[theme][token.name];
        if (entry.error)
          throw new Error(`Fix invalid ${theme} token drafts before exporting a preset.`);
        return [token.name, entry.value];
      }),
    );
  }
  return `${JSON.stringify({ schemaVersion: 2, format: "wintermuted-theme-preset", themes }, null, 2)}\n`;
}

export function importPreset(state, text) {
  if (typeof text !== "string" || text.length > presetLimit) {
    throw new Error("Preset must be JSON text no longer than 16,384 characters.");
  }
  let preset;
  try {
    preset = JSON.parse(text);
  } catch {
    throw new Error("Preset is not valid JSON. Paste or choose an exported preset.");
  }
  exactKeys(preset, ["schemaVersion", "format", "themes"], "Preset");
  if (![1, 2].includes(preset.schemaVersion) || preset.format !== "wintermuted-theme-preset") {
    throw new Error(
      "Unsupported preset format or schema version. Use a Wintermuted theme preset version 1 or 2.",
    );
  }
  exactKeys(preset.themes, ["light", "dark"], "Preset appearances");
  const next = {};
  for (const theme of ["light", "dark"]) {
    const expected = tokens.filter((token) => preset.schemaVersion === 2 || token.kind !== "font");
    exactKeys(
      preset.themes[theme],
      expected.map((token) => token.name),
      `${theme} tokens`,
    );
    next[theme] = {};
    for (const token of tokens) {
      const result = validateValue(
        token,
        preset.schemaVersion === 1 && token.kind === "font"
          ? state[theme][token.name].original
          : preset.themes[theme][token.name],
      );
      if (result.error) throw new Error(`${theme} ${token.name}: ${result.error}`);
      next[theme][token.name] = {
        ...state[theme][token.name],
        value: result.value,
        draft: result.value,
        error: null,
      };
    }
  }
  return next;
}

export function presetShareUrl(state, href) {
  const url = new URL(href);
  url.hash = `preset=${encodeURIComponent(exportPreset(state))}`;
  return url.href;
}

export function presetFromHash(hash) {
  if (!hash.startsWith("#preset=")) return null;
  if (hash.length > presetLimit * 3 + 8)
    throw new Error("Shared preset is too long. Import a JSON file instead.");
  try {
    return decodeURIComponent(hash.slice(8));
  } catch {
    throw new Error("Shared preset has invalid URL encoding.");
  }
}

export function contrastRatio(foreground, background) {
  function luminance(hex) {
    const result = validateValue({ kind: "color" }, hex);
    if (result.error) throw new Error(result.error);
    const channels = result.value
      .slice(1)
      .match(/../g)
      .map((channel) => {
        const srgb = Number.parseInt(channel, 16) / 255;
        return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
      });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  const a = luminance(foreground),
    b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export const contrastPairs = [
  {
    label: "Card title / solid card",
    foreground: "--wm-color-text",
    background: "--wm-color-surface-solid",
    type: "large",
  },
  {
    label: "Card body / solid card",
    foreground: "--wm-color-text-secondary",
    background: "--wm-color-surface-solid",
    type: "normal",
  },
  {
    label: "Muted note / page",
    foreground: "--wm-color-text-muted",
    background: "--wm-color-bg",
    type: "normal",
  },
  {
    label: "Input text / input background",
    foreground: "--wm-color-text",
    background: "--wm-color-bg",
    type: "normal",
  },
  {
    label: "Primary button text / accent background",
    foreground: "--wm-color-accent",
    background: "--wm-color-accent-soft",
    type: "normal",
  },
  {
    label: "Success button text / success background",
    foreground: "--wm-color-success",
    background: "--wm-color-success-soft",
    type: "normal",
  },
  {
    label: "Danger button text / danger background",
    foreground: "--wm-color-danger",
    background: "--wm-color-danger-soft",
    type: "normal",
  },
  {
    label: "Input boundary / input interior",
    foreground: "--wm-color-border-strong",
    background: "--wm-color-bg",
    type: "boundary",
  },
  {
    label: "Input boundary / adjacent card",
    foreground: "--wm-color-border-strong",
    background: "--wm-color-surface-solid",
    type: "boundary",
  },
  {
    label: "Focused input border / input interior",
    foreground: "--wm-color-accent",
    background: "--wm-color-bg",
    type: "boundary",
  },
  {
    label: "Focused input border / adjacent card",
    foreground: "--wm-color-accent",
    background: "--wm-color-surface-solid",
    type: "boundary",
  },
];

export function assessPair(pair, values) {
  const ratio = contrastRatio(values[pair.foreground].value, values[pair.background].value);
  const threshold = pair.type === "normal" ? 4.5 : 3;
  return { ratio, threshold, passes: ratio >= threshold };
}
