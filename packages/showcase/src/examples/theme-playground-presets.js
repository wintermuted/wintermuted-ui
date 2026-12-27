import { contrastRatio, importPreset, tokens } from "./theme-playground-model.js";
import { fontStacks } from "./theme-fonts.js";

// Book-detail "Noon" surface/foreground pairs inspected on Stripe Press, 2026-12-04.
export const pressBookPalettes = [
  ["nomad-letters", "Nomad Letters", "Nomad", "#e2e9f0", "#1c1b19"],
  ["built-to-grow", "Built to Grow", "Grow", "#292432", "#dbc895"],
  ["maintenance-part-one", "Maintenance", "Maintenance", "#6e665b", "#dfc78e"],
  [
    "the-art-of-doing-science-and-engineering",
    "The Art of Doing Science and Engineering",
    "Science",
    "#303328",
    "#f9c350",
  ],
  ["origins-of-efficiency", "The Origins of Efficiency", "Efficiency", "#0d121f", "#d0d1d4"],
  ["poor-charlies-almanack", "Poor Charlie's Almanack", "Almanack", "#18185e", "#c1b676"],
  [
    "the-making-of-prince-of-persia",
    "The Making of Prince of Persia",
    "Persia",
    "#2328a0",
    "#ef9e40",
  ],
  ["scaling", "The Scaling Era", "Scaling Era", "#e2e2e2", "#504f4f"],
  ["boom", "Boom", "Boom", "#4d1a28", "#ebadcb"],
  ["scaling-people", "Scaling People", "Scaling People", "#143199", "#dee6ff"],
  ["where-is-my-flying-car", "Where Is My Flying Car?", "Flying Car", "#96dced", "#3d3d3d"],
  ["the-big-score", "The Big Score", "Big Score", "#442c25", "#e48244"],
  ["pieces-of-the-action", "Pieces of the Action", "Action", "#93935f", "#333032"],
  ["working-in-public", "Working in Public", "Public", "#ffb55e", "#0b1743"],
  ["scientific-freedom", "Scientific Freedom", "Scientific Freedom", "#222222", "#ff4445"],
  ["get-together", "Get Together", "Get Together", "#ff9e5a", "#452121"],
  ["an-elegant-puzzle", "An Elegant Puzzle", "Elegant Puzzle", "#2f2f2f", "#dbdbdb"],
  ["the-revolt-of-the-public", "The Revolt of the Public", "Revolt", "#201e8e", "#f366ff"],
  ["stubborn-attachments", "Stubborn Attachments", "Stubborn Attachments", "#ffa6a6", "#222222"],
  ["the-dream-machine", "The Dream Machine", "Dream Machine", "#e2e9f0", "#222222"],
  ["high-growth-handbook", "High Growth Handbook", "High Growth", "#353f54", "#0aeb9a"],
].map(([slug, title, label, background, foreground]) => ({
  slug,
  title,
  label,
  background,
  foreground,
  url: `https://stripe.press/book/${slug}`,
}));

function mixColor(from, to, amount) {
  const channels = (color) =>
    color
      .slice(1)
      .match(/../g)
      .map((channel) => Number.parseInt(channel, 16));
  const a = channels(from),
    b = channels(to);
  return `#${a
    .map((channel, index) =>
      Math.round(channel + (b[index] - channel) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function readableColor(color, backgrounds, minimum) {
  const worstRatio = (candidate) =>
    Math.min(...backgrounds.map((background) => contrastRatio(candidate, background)));
  const target = worstRatio("#000000") > worstRatio("#ffffff") ? "#000000" : "#ffffff";
  for (let step = 0; step <= 100; step += 1) {
    const candidate = mixColor(color, target, step / 100);
    if (worstRatio(candidate) >= minimum) return candidate;
  }
  throw new Error(`Cannot derive ${minimum}:1 contrast for ${color} on ${backgrounds.join(", ")}.`);
}

// The theme's default colors from styles/tokens.css, which a palette inherits for any token it
// leaves unset. tests/theme-playground.test.js keeps them in step with the theme.
export const themeDefaults = {
  light: {
    "--wm-color-bg": "#ffffff",
    "--wm-color-surface-solid": "#fbfbfb",
    "--wm-color-surface-muted": "#f7f7f7",
    "--wm-color-surface-strong": "#efefef",
    "--wm-color-text": "#0d0d0d",
    "--wm-color-text-secondary": "#353535",
    "--wm-color-text-muted": "#666666",
    "--wm-color-accent": "#2a4a8a",
    "--wm-color-accent-soft": "#f0f4ff",
    "--wm-color-success": "#137333",
    "--wm-color-success-soft": "#e6f4ea",
    "--wm-color-warning-text": "#946000",
    "--wm-color-warning-soft": "#fff7e0",
    "--wm-color-danger": "#c5221f",
    "--wm-color-danger-soft": "#fce8e6",
    "--wm-control-on-text": "#0066cc",
  },
  dark: {
    "--wm-color-bg": "#141414",
    "--wm-color-surface-solid": "#1c1c1c",
    "--wm-color-surface-muted": "#181818",
    "--wm-color-surface-strong": "#202020",
    "--wm-color-text": "#e0e0e0",
    "--wm-color-text-secondary": "#b8b8b8",
    "--wm-color-text-muted": "#909090",
    "--wm-color-accent": "#7aa0e8",
    "--wm-color-accent-soft": "#1a2240",
    "--wm-color-success": "#78d49a",
    "--wm-color-success-soft": "#132719",
    "--wm-color-warning-text": "#ffb95a",
    "--wm-color-warning-soft": "#35250f",
    "--wm-color-danger": "#ff978f",
    "--wm-color-danger-soft": "#351615",
    "--wm-control-on-text": "#0a8aff",
  },
};

const surfaceTokens = [
  "--wm-color-bg",
  "--wm-color-surface-solid",
  "--wm-color-surface-muted",
  "--wm-color-surface-strong",
];

// Text colors, each with the tinted background it also sits on. Code blocks and inline code use the
// surface tokens, and Prism highlights syntax with the accent, success, warning and danger colors.
const textTokens = [
  ["--wm-color-text"],
  ["--wm-color-text-secondary"],
  ["--wm-color-text-muted"],
  ["--wm-color-accent", "--wm-color-accent-soft"],
  ["--wm-color-success", "--wm-color-success-soft"],
  ["--wm-color-warning-text", "--wm-color-warning-soft"],
  ["--wm-color-danger", "--wm-color-danger-soft"],
  ["--wm-control-on-text"],
];

// Returns a palette's tokens with every text color at 4.5:1 on each surface, including colors the
// palette inherits from the theme. A color that already passes is kept; a failing inherited color is
// set, moved toward black or white.
function withReadableText(palette, appearance) {
  const value = (name) => palette[name] ?? themeDefaults[appearance][name];
  const surfaces = surfaceTokens.map(value);
  const result = { ...palette };
  for (const [name, tint] of textTokens) {
    const color = readableColor(value(name), tint ? [...surfaces, value(tint)] : surfaces, 4.5);
    if (color !== value(name) || name in palette) result[name] = color;
  }
  return result;
}

function bookTheme(background, foreground) {
  const solid = mixColor(background, foreground, 0.04);
  const muted = mixColor(background, foreground, 0.07);
  const strong = mixColor(background, foreground, 0.1);
  const surfaces = [background, solid, muted, strong];
  const accentSoft = mixColor(background, foreground, 0.08);
  return {
    "--wm-color-bg": background,
    "--wm-color-surface-solid": solid,
    "--wm-color-surface-muted": muted,
    "--wm-color-surface-strong": strong,
    "--wm-color-text": readableColor(foreground, surfaces, 4.5),
    "--wm-color-text-secondary": readableColor(
      mixColor(foreground, background, 0.05),
      surfaces,
      4.5,
    ),
    "--wm-color-text-muted": readableColor(mixColor(foreground, background, 0.18), surfaces, 4.5),
    "--wm-color-border": mixColor(background, foreground, 0.25),
    "--wm-color-border-strong": readableColor(
      mixColor(foreground, background, 0.4),
      [background, solid],
      3,
    ),
    "--wm-color-accent": readableColor(foreground, [background, solid, accentSoft], 4.5),
    "--wm-color-accent-soft": accentSoft,
    "--wm-color-accent-border": foreground,
    "--wm-radius-xs": "0",
    "--wm-radius-md": "0",
    "--wm-font-sans": fontStacks[1].value,
    "--wm-font-heading": fontStacks[2].value,
    "--wm-font-mono": fontStacks[3].value,
  };
}

export const starterPresets = [
  {
    id: "original",
    label: "Wintermuted defaults",
    description: "The original neutral surfaces and blue accents from this documentation copy.",
    themes: { light: {}, dark: {} },
  },
  {
    id: "press",
    label: "Press",
    group: "Press",
    description:
      "Stripe Press-inspired ink and ivory, serif headings, clean sans body text and monospace labels. Uses local fallback fonts, not Stripe's font files.",
    themes: {
      light: {
        "--wm-color-bg": "#f7f7ef",
        "--wm-color-surface-solid": "#fffff8",
        "--wm-color-surface-muted": "#eeeee5",
        "--wm-color-surface-strong": "#deded3",
        "--wm-color-text": "#171714",
        "--wm-color-text-secondary": "#41413b",
        "--wm-color-text-muted": "#64645b",
        "--wm-color-border": "#c4c4b9",
        "--wm-color-border-strong": "#858579",
        "--wm-color-accent": "#171714",
        "--wm-color-accent-soft": "#e5e5da",
        "--wm-color-accent-border": "#858579",
        "--wm-radius-xs": "0",
        "--wm-radius-md": "0",
        "--wm-font-sans": fontStacks[1].value,
        "--wm-font-heading": fontStacks[2].value,
        "--wm-font-mono": fontStacks[3].value,
      },
      dark: {
        "--wm-color-bg": "#000000",
        "--wm-color-surface-solid": "#10100e",
        "--wm-color-surface-muted": "#191916",
        "--wm-color-surface-strong": "#292925",
        "--wm-color-text": "#f7f7ef",
        "--wm-color-text-secondary": "#d4d4cc",
        "--wm-color-text-muted": "#c1c1ba",
        "--wm-color-border": "#565654",
        "--wm-color-border-strong": "#808078",
        "--wm-color-accent": "#f7f7ef",
        "--wm-color-accent-soft": "#292925",
        "--wm-color-accent-border": "#808078",
        "--wm-radius-xs": "0",
        "--wm-radius-md": "0",
        "--wm-font-sans": fontStacks[1].value,
        "--wm-font-heading": fontStacks[2].value,
        "--wm-font-mono": fontStacks[3].value,
      },
    },
  },
  ...pressBookPalettes.map((reference) => {
    const { background, foreground } = reference;
    const [light, dark] =
      contrastRatio(background, "#000000") > contrastRatio(foreground, "#000000")
        ? [background, foreground]
        : [foreground, background];
    return {
      id: `press-${reference.slug}`,
      label: reference.label,
      group: "Press",
      reference,
      description: `Stripe Press's ${reference.title} color pair (${background} / ${foreground}), reversed between light and dark with contrast-adjusted text and borders.`,
      themes: { light: bookTheme(light, dark), dark: bookTheme(dark, light) },
    };
  }),
  {
    id: "herb",
    label: "Herb",
    description: "Fresh green surfaces with leafy accents and a deep forest dark appearance.",
    themes: {
      light: {
        "--wm-color-bg": "#f2fff4",
        "--wm-color-surface-solid": "#f8fff9",
        "--wm-color-surface-muted": "#eaffed",
        "--wm-color-surface-strong": "#d9f7df",
        "--wm-color-text": "#102416",
        "--wm-color-text-secondary": "#294d33",
        "--wm-color-text-muted": "#53705a",
        "--wm-color-border": "#c8e8d0",
        "--wm-color-border-strong": "#62846b",
        "--wm-color-accent": "#137a36",
        "--wm-color-accent-soft": "#dff7e5",
        "--wm-color-accent-border": "#9dd8ac",
      },
      dark: {
        "--wm-color-bg": "#0d1810",
        "--wm-color-surface-solid": "#142318",
        "--wm-color-surface-muted": "#101e14",
        "--wm-color-surface-strong": "#1b2e20",
        "--wm-color-text": "#e6f9ea",
        "--wm-color-text-secondary": "#b8d8c0",
        "--wm-color-text-muted": "#7fa28a",
        "--wm-color-border": "#27432e",
        "--wm-color-border-strong": "#63846c",
        "--wm-color-accent": "#73e394",
        "--wm-color-accent-soft": "#163c22",
        "--wm-color-accent-border": "#2e7141",
      },
    },
  },
  {
    id: "citrus",
    label: "Citrus",
    description: "Lemon-tinted surfaces with golden accents and a warm olive dark appearance.",
    themes: {
      light: {
        "--wm-color-bg": "#fffbea",
        "--wm-color-surface-solid": "#fffdf5",
        "--wm-color-surface-muted": "#fff6cf",
        "--wm-color-surface-strong": "#ffec9c",
        "--wm-color-text": "#292000",
        "--wm-color-text-secondary": "#574817",
        "--wm-color-text-muted": "#796b3d",
        "--wm-color-border": "#eadb9b",
        "--wm-color-border-strong": "#958235",
        "--wm-color-accent": "#7a5a00",
        "--wm-color-accent-soft": "#fff0aa",
        "--wm-color-accent-border": "#d7b93f",
      },
      dark: {
        "--wm-color-bg": "#191505",
        "--wm-color-surface-solid": "#27210a",
        "--wm-color-surface-muted": "#211b07",
        "--wm-color-surface-strong": "#332a0c",
        "--wm-color-text": "#fff6cf",
        "--wm-color-text-secondary": "#e4d58f",
        "--wm-color-text-muted": "#aa9a58",
        "--wm-color-border": "#493d12",
        "--wm-color-border-strong": "#96813d",
        "--wm-color-accent": "#ffd84d",
        "--wm-color-accent-soft": "#44370a",
        "--wm-color-accent-border": "#81691c",
      },
    },
  },
  {
    id: "tomato",
    label: "Tomato",
    description: "Soft coral surfaces with rich red accents and an earthy dark appearance.",
    themes: {
      light: {
        "--wm-color-bg": "#fff5f2",
        "--wm-color-surface-solid": "#fffaf8",
        "--wm-color-surface-muted": "#ffe9e3",
        "--wm-color-surface-strong": "#ffd8d0",
        "--wm-color-text": "#2d1512",
        "--wm-color-text-secondary": "#603630",
        "--wm-color-text-muted": "#855f59",
        "--wm-color-border": "#efc7bf",
        "--wm-color-border-strong": "#aa756c",
        "--wm-color-accent": "#b52b22",
        "--wm-color-accent-soft": "#ffe0da",
        "--wm-color-accent-border": "#e49a8f",
      },
      dark: {
        "--wm-color-bg": "#1a0e0c",
        "--wm-color-surface-solid": "#2a1714",
        "--wm-color-surface-muted": "#21110f",
        "--wm-color-surface-strong": "#351d19",
        "--wm-color-text": "#ffe9e4",
        "--wm-color-text-secondary": "#e2bbb4",
        "--wm-color-text-muted": "#a87c75",
        "--wm-color-border": "#4c2a25",
        "--wm-color-border-strong": "#a36a60",
        "--wm-color-accent": "#ff8c7e",
        "--wm-color-accent-soft": "#4a1e18",
        "--wm-color-accent-border": "#8a3e34",
      },
    },
  },
  {
    id: "oat",
    label: "Oat",
    description:
      "Warm parchment surfaces with toasted brown accents and a soft cocoa dark appearance.",
    themes: {
      light: {
        "--wm-color-bg": "#fbf5e9",
        "--wm-color-surface-solid": "#fffaf0",
        "--wm-color-surface-muted": "#f5ead5",
        "--wm-color-surface-strong": "#ead8b8",
        "--wm-color-text": "#2a2117",
        "--wm-color-text-secondary": "#584734",
        "--wm-color-text-muted": "#786957",
        "--wm-color-border": "#dfceb0",
        "--wm-color-border-strong": "#9a805b",
        "--wm-color-accent": "#765034",
        "--wm-color-accent-soft": "#efdfc4",
        "--wm-color-accent-border": "#c8a77a",
      },
      dark: {
        "--wm-color-bg": "#18130d",
        "--wm-color-surface-solid": "#271f15",
        "--wm-color-surface-muted": "#201910",
        "--wm-color-surface-strong": "#32281a",
        "--wm-color-text": "#f4e7d2",
        "--wm-color-text-secondary": "#d6c2a4",
        "--wm-color-text-muted": "#9f8b70",
        "--wm-color-border": "#473a27",
        "--wm-color-border-strong": "#9b805b",
        "--wm-color-accent": "#e8c38f",
        "--wm-color-accent-soft": "#43331f",
        "--wm-color-accent-border": "#7f623c",
      },
    },
  },
].map((preset) =>
  preset.id === "original"
    ? preset
    : {
        ...preset,
        themes: Object.fromEntries(
          ["light", "dark"].map((appearance) => [
            appearance,
            withReadableText(preset.themes[appearance], appearance),
          ]),
        ),
      },
);

export const starterPresetGroups = starterPresets.reduce((groups, preset) => {
  let group = groups.at(-1);
  if (!group || group.label !== preset.group) {
    group = { label: preset.group, presets: [] };
    groups.push(group);
  }
  group.presets.push(preset);
  return groups;
}, []);

export function applyStarterPreset(state, id) {
  const preset = starterPresets.find((item) => item.id === id);
  if (!preset) throw new Error("Choose an available starter preset.");
  const themes = Object.fromEntries(
    ["light", "dark"].map((theme) => [
      theme,
      Object.fromEntries(
        tokens.map((token) => [
          token.name,
          preset.themes[theme][token.name] ?? state[theme][token.name].original,
        ]),
      ),
    ]),
  );
  return importPreset(
    state,
    JSON.stringify({ schemaVersion: 2, format: "wintermuted-theme-preset", themes }),
  );
}
