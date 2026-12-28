import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  assessPair,
  contrastPairs,
  contrastRatio,
  createState,
  editToken,
  exportCss,
  exportPreset,
  importPreset,
  presetFromHash,
  presetLimit,
  presetShareUrl,
  resetTheme,
  tokens,
  validateScope,
  validateValue,
} from "../packages/showcase/src/examples/theme-playground-model.js";
import {
  applyStarterPreset,
  pressBookPalettes,
  starterPresets,
} from "../packages/showcase/src/examples/theme-playground-presets.js";

function defaults() {
  const css = readFileSync(
    new URL("../packages/ui-theme/styles/tokens.css", import.meta.url),
    "utf8",
  );
  const declarations = (selector) =>
    Object.fromEntries(
      [...css.match(selector)[1].matchAll(/(--wm-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
        name,
        value,
      ]),
    );
  const light = declarations(/:root\s*\{([^}]+)\}/);
  light["--wm-font-heading"] = light["--wm-font-sans"];
  return { light, dark: { ...light, ...declarations(/\[data-theme="dark"\]\s*\{([^}]+)\}/) } };
}

test("curated values come from existing CSS tokens in both appearances", () => {
  const source = defaults(),
    state = createState(source);
  for (const theme of ["light", "dark"]) {
    for (const token of tokens) {
      assert.equal(
        state[theme][token.name].original,
        validateValue(token, source[theme][token.name]).value,
      );
    }
  }
  assert.throws(() => createState({ light: {}, dark: {} }), /Unsupported light default/);
});

test("invalid drafts remain visible without changing valid values or injecting CSS", () => {
  const state = createState(defaults()),
    token = tokens.find((item) => item.name === "--wm-color-accent");
  editToken(state, "light", token, " #ABC ");
  assert.equal(state.light[token.name].value, "#aabbcc");
  for (const draft of [
    "",
    "#12",
    "#12345678",
    "red",
    "var(--other)",
    "#fff; } body { display:none",
    "url(https://example.com)",
  ]) {
    editToken(state, "light", token, draft);
    assert.equal(state.light[token.name].draft, draft);
    assert.equal(state.light[token.name].value, "#aabbcc");
    assert.ok(state.light[token.name].error);
    assert.throws(() => exportCss(state, "light", "class", "example"), /invalid token drafts/);
  }
  assert.ok(validateValue(token, {}).error);
});

test("length bounds reject unsafe or unusable values and canonicalize valid drafts", () => {
  const token = tokens.find((item) => item.kind === "length");
  for (const draft of [
    "-1px",
    "65px",
    "4.01rem",
    "10vw",
    "calc(1rem)",
    "1e2px",
    "Infinity",
    "1px!important",
  ]) {
    assert.ok(validateValue(token, draft).error, draft);
  }
  assert.equal(validateValue(token, "04.00px").value, "4px");
  assert.equal(validateValue(token, ".5rem").value, "0.5rem");
  assert.equal(validateValue(token, "0px").value, "0");
  assert.equal(validateValue(token, "4rem").value, "4rem");
});

test("CSS export is deterministic, changed-only and explicit about theme and scope", () => {
  const state = createState(defaults());
  editToken(state, "dark", tokens[9], "#abcdef");
  editToken(state, "dark", tokens[0], "#123");
  assert.equal(
    exportCss(state, "dark", "class", "my-theme"),
    '.my-theme[data-theme="dark"] {\n  --wm-color-bg: #112233;\n  --wm-color-accent: #abcdef;\n}\n',
  );
  assert.equal(
    exportCss(state, "dark", "document", ""),
    ':root[data-theme="dark"] {\n  --wm-color-bg: #112233;\n  --wm-color-accent: #abcdef;\n}\n',
  );
  assert.equal(
    exportCss(state, "light", "class", "my-theme"),
    '.my-theme[data-theme="light"] {\n  /* No token overrides. */\n}\n',
  );
  for (const scope of ["", ".example", "body,html", "x { color:red", "9start", "x".repeat(65)]) {
    assert.ok(validateScope(scope));
    assert.throws(() => exportCss(state, "dark", "class", scope), /class name/);
  }
  assert.throws(() => exportCss(state, "system", "class", "example"), /light or dark/);
  assert.throws(() => exportCss(state, "dark", "all", "example"), /class or document/);
});

test("reset clears invalid drafts for only the selected appearance", () => {
  const state = createState(defaults());
  editToken(state, "light", tokens[0], "#123456");
  editToken(state, "dark", tokens[0], "#abcdef");
  editToken(state, "light", tokens[1], "not a color");
  resetTheme(state, "light");
  assert.equal(state.light[tokens[0].name].value, state.light[tokens[0].name].original);
  assert.equal(state.light[tokens[1].name].error, null);
  assert.equal(state.light[tokens[1].name].draft, state.light[tokens[1].name].original);
  assert.equal(state.dark[tokens[0].name].value, "#abcdef");
});

test("presets round-trip both complete appearances while retaining local reset baselines", () => {
  const state = createState(defaults());
  editToken(state, "light", tokens[0], "#abc");
  editToken(state, "dark", tokens[1], "#123456");
  const json = exportPreset(state);
  const local = createState(defaults());
  editToken(local, "dark", tokens[0], "invalid");
  const imported = importPreset(local, json);
  assert.equal(exportPreset(imported), json);
  assert.equal(imported.light[tokens[0].name].draft, "#aabbcc");
  assert.equal(imported.dark[tokens[0].name].error, null);
  assert.equal(
    local.dark[tokens[0].name].draft,
    "invalid",
    "Import must not mutate the existing state",
  );
  resetTheme(imported, "light");
  assert.equal(imported.light[tokens[0].name].value, local.light[tokens[0].name].original);
  assert.equal(imported.dark[tokens[1].name].value, "#123456");
  assert.deepEqual(
    Object.keys(JSON.parse(json).themes.light),
    tokens.map((token) => token.name),
  );
  assert.throws(() => exportPreset(local), /invalid dark token drafts/);
});

test("small fractional lengths stay decimal through JSON and shared-preset round trips", () => {
  const token = tokens.find((item) => item.name === "--wm-space-4");
  for (const [draft, normalized] of [
    ["0.0000001px", "0.0000001px"],
    [".00000010rem", "0.0000001rem"],
    ["000.00000000000000000000000100px", "0.000000000000000000000001px"],
    ["0.0000001234567890123456789rem", "0.0000001234567890123456789rem"],
    [".000rem", "0"],
    ["000.000px", "0"],
  ]) {
    const state = createState(defaults());
    for (const theme of ["light", "dark"]) {
      editToken(state, theme, token, draft);
      assert.equal(state[theme][token.name].error, null);
      assert.equal(state[theme][token.name].value, normalized);
    }
    const json = exportPreset(state);
    assert.equal(exportPreset(importPreset(createState(defaults()), json)), json);
    const url = new URL(
      presetShareUrl(state, "https://example.test/showcase/theme-playground.html"),
    );
    assert.equal(
      exportPreset(importPreset(createState(defaults()), presetFromHash(url.hash))),
      json,
    );
  }
});

test("invalid and incompatible presets are rejected atomically without dropping unknown data", () => {
  const state = createState(defaults()),
    original = exportPreset(state);
  for (const change of [
    (preset) => (preset.schemaVersion = 3),
    (preset) => (preset.format = "other"),
    (preset) => (preset.extra = true),
    (preset) => delete preset.themes.dark,
    (preset) => (preset.themes.light = []),
    (preset) => delete preset.themes.dark[tokens[0].name],
    (preset) => (preset.themes.dark["--wm-unknown"] = "#fff"),
    (preset) => (preset.themes.dark[tokens[0].name] = "#fff; } body { display:none"),
    (preset) => (preset.themes.dark[tokens[0].name] = 123),
    (preset) => (preset.themes.dark["--wm-space-4"] = "65px"),
  ]) {
    const preset = JSON.parse(original);
    preset.themes.light[tokens[0].name] = "#abc";
    change(preset);
    assert.throws(() => importPreset(state, JSON.stringify(preset)));
    assert.equal(exportPreset(state), original);
  }
  for (const text of ["{", "null", "[]", " ".repeat(presetLimit + 1)]) {
    assert.throws(() => importPreset(state, text));
  }
});

test("font stacks preserve family names and reject CSS injection or global keywords", () => {
  const token = tokens.find((item) => item.name === "--wm-font-heading");
  const state = createState(defaults());
  const stack = '"Custom Book Face", Georgia, serif';
  editToken(state, "light", token, stack);
  assert.equal(state.light[token.name].value, stack);
  assert.ok(exportCss(state, "light", "class", "press").includes(`--wm-font-heading: ${stack};`));
  for (const value of [
    "",
    "inherit",
    "INHERIT",
    "Arial, initial",
    "-1",
    "var(--other)",
    'url("font.woff2")',
    '"Face"; color:red',
    "</style>",
    '"Bad\\escape"',
    "x".repeat(513),
  ]) {
    editToken(state, "light", token, value);
    assert.ok(state.light[token.name].error, value);
    assert.equal(state.light[token.name].value, stack);
  }
  assert.equal(validateValue(token, '"Söhne", sans-serif').value, '"Söhne", sans-serif');
});

test("version 1 palettes import with original local fonts while version 2 preserves edited fonts", () => {
  const original = createState(defaults());
  const press = applyStarterPreset(original, "press");
  const current = JSON.parse(exportPreset(press));
  assert.equal(current.schemaVersion, 2);
  assert.equal(exportPreset(importPreset(original, JSON.stringify(current))), exportPreset(press));
  current.schemaVersion = 1;
  for (const theme of ["light", "dark"]) {
    for (const token of tokens.filter((item) => item.kind === "font"))
      delete current.themes[theme][token.name];
  }
  const legacy = importPreset(press, JSON.stringify(current));
  for (const theme of ["light", "dark"]) {
    for (const token of tokens.filter((item) => item.kind === "font")) {
      assert.equal(legacy[theme][token.name].value, original[theme][token.name].original);
    }
    assert.equal(legacy[theme]["--wm-color-bg"].value, press[theme]["--wm-color-bg"].value);
  }
  current.themes.light["--wm-font-mono"] = "monospace";
  assert.throws(() => importPreset(original, JSON.stringify(current)), /exactly/);
});

test("CSS export preserves the preview heading stack when only the body font changes", () => {
  const state = createState(defaults());
  editToken(
    state,
    "light",
    tokens.find((token) => token.name === "--wm-font-sans"),
    "Arial, sans-serif",
  );
  const css = exportCss(state, "light", "document", "");
  assert.ok(css.includes(`--wm-font-heading: ${state.light["--wm-font-heading"].value};`));
  assert.ok(css.includes("--wm-font-sans: Arial, sans-serif;"));
});

test("share URLs carry the same validated preset in a bounded fragment, preserving deployment paths", () => {
  const state = createState(defaults());
  editToken(state, "dark", tokens[0], "#123");
  for (const path of [
    "/showcase/",
    "/repo/previews/pr-7/showcase/",
    "/repo/releases/showcase-1.0.0/showcase/",
  ]) {
    const href = `https://example.test${path}theme-playground.html#contrast-heading`;
    const url = new URL(presetShareUrl(state, href));
    assert.equal(url.pathname, `${path}theme-playground.html`);
    const imported = importPreset(createState(defaults()), presetFromHash(url.hash));
    assert.equal(exportPreset(imported), exportPreset(state));
  }
  assert.equal(presetFromHash("#contrast-heading"), null);
  assert.throws(() => presetFromHash("#preset=%E0%A4%A"), /invalid URL encoding/);
  assert.throws(() => presetFromHash(`#preset=${"x".repeat(presetLimit * 3 + 1)}`), /too long/);
  editToken(state, "light", tokens[0], "invalid");
  assert.throws(() => presetShareUrl(state, "https://example.test/showcase/"), /invalid light/);
});

test("starter palettes produce portable light/dark presets meeting every named preview contrast threshold", () => {
  const original = createState(defaults());
  for (const preset of starterPresets.filter((item) => item.id !== "original")) {
    const state = applyStarterPreset(original, preset.id);
    for (const theme of ["light", "dark"]) {
      assert.notEqual(state[theme]["--wm-color-bg"].value, original[theme]["--wm-color-bg"].value);
      for (const pair of contrastPairs) {
        const assessment = assessPair(pair, state[theme]);
        assert.ok(
          assessment.passes,
          `${preset.label} ${theme}: ${pair.label} ${assessment.ratio.toFixed(2)} < ${assessment.threshold}`,
        );
      }
    }
    const exported = exportPreset(state);
    assert.equal(exportPreset(importPreset(original, exported)), exported);
    assert.equal(
      exportPreset(
        importPreset(
          original,
          presetFromHash(
            new URL(presetShareUrl(state, "https://example.test/showcase/theme-playground.html"))
              .hash,
          ),
        ),
      ),
      exported,
    );
  }
});

test("book presets reverse all 21 source color pairs while preserving Press typography and local defaults", () => {
  assert.equal(pressBookPalettes.length, 21);
  const original = createState(defaults());
  const press = starterPresets.find((preset) => preset.id === "press");
  for (const reference of pressBookPalettes) {
    const state = applyStarterPreset(original, `press-${reference.slug}`);
    assert.deepEqual(
      new Set(["light", "dark"].map((theme) => state[theme]["--wm-color-bg"].value)),
      new Set([reference.background, reference.foreground]),
      reference.label,
    );
    for (const [theme, other] of [
      ["light", "dark"],
      ["dark", "light"],
    ]) {
      assert.equal(
        state[theme]["--wm-color-accent-border"].value,
        state[other]["--wm-color-bg"].value,
      );
      for (const name of [
        "--wm-font-sans",
        "--wm-font-heading",
        "--wm-font-mono",
        "--wm-radius-xs",
        "--wm-radius-md",
      ]) {
        assert.equal(state[theme][name].value, press.themes[theme][name]);
      }
      for (const name of ["--wm-space-2", "--wm-space-4"]) {
        assert.equal(state[theme][name].value, original[theme][name].value);
      }
      for (const name of ["--wm-color-success", "--wm-color-danger"]) {
        const backgrounds = [
          "--wm-color-bg",
          "--wm-color-surface-solid",
          "--wm-color-surface-muted",
          "--wm-color-surface-strong",
          `${name}-soft`,
        ].map((background) => state[theme][background].value);
        const readable = (color) =>
          backgrounds.every((background) => contrastRatio(color, background) >= 4.5);
        assert.ok(readable(state[theme][name].value), `${reference.label}/${theme}: ${name}`);
        if (readable(original[theme][name].value))
          assert.equal(state[theme][name].value, original[theme][name].value);
      }
      for (const name of [
        "--wm-color-bg",
        "--wm-color-surface-solid",
        "--wm-color-surface-muted",
        "--wm-color-surface-strong",
      ]) {
        for (const text of [
          "--wm-color-text",
          "--wm-color-text-secondary",
          "--wm-color-text-muted",
        ]) {
          assert.ok(
            contrastRatio(state[theme][text].value, state[theme][name].value) >= 4.5,
            `${reference.label}/${theme}: ${text} on ${name}`,
          );
        }
      }
    }
    assert.ok(
      contrastRatio(state.light["--wm-color-bg"].value, "#000000") >
        contrastRatio(state.dark["--wm-color-bg"].value, "#000000"),
    );
    assert.equal(exportPreset(applyStarterPreset(state, "original")), exportPreset(original));
  }
});

test("low-contrast book foregrounds are adjusted without replacing their original surface color pair", () => {
  for (const slug of ["maintenance-part-one", "pieces-of-the-action"]) {
    const reference = pressBookPalettes.find((palette) => palette.slug === slug);
    assert.ok(contrastRatio(reference.foreground, reference.background) < 4.5);
    const state = applyStarterPreset(createState(defaults()), `press-${slug}`);
    const theme = ["light", "dark"].find(
      (theme) => state[theme]["--wm-color-bg"].value === reference.background,
    );
    assert.notEqual(state[theme]["--wm-color-text"].value, reference.foreground);
    assert.equal(state[theme]["--wm-color-accent-border"].value, reference.foreground);
    assert.ok(contrastRatio(state[theme]["--wm-color-text"].value, reference.background) >= 4.5);
  }
});

test("starter application replaces both drafts without stacking edits or changing reset baselines", () => {
  const state = createState(defaults()),
    original = exportPreset(state);
  editToken(state, "light", tokens[0], "invalid");
  editToken(
    state,
    "dark",
    tokens.find((token) => token.name === "--wm-space-4"),
    "2rem",
  );
  const herb = applyStarterPreset(state, "herb");
  assert.equal(herb.light[tokens[0].name].error, null);
  assert.equal(
    state.light[tokens[0].name].draft,
    "invalid",
    "Applying a starter must not mutate previous state",
  );
  assert.equal(herb.dark["--wm-space-4"].value, herb.dark["--wm-space-4"].original);
  const oat = applyStarterPreset(herb, "oat");
  assert.equal(exportPreset(oat), exportPreset(applyStarterPreset(createState(defaults()), "oat")));
  resetTheme(oat, "light");
  assert.equal(oat.light[tokens[0].name].value, state.light[tokens[0].name].original);
  assert.equal(
    oat.dark[tokens[0].name].value,
    starterPresets.find((item) => item.id === "oat").themes.dark[tokens[0].name],
  );
  assert.equal(exportPreset(applyStarterPreset(oat, "original")), original);
  assert.throws(() => applyStarterPreset(oat, "unknown"), /available starter/);
});

test("Press square edges export in both appearances and do not leak into other starters", () => {
  const original = createState(defaults());
  const press = applyStarterPreset(original, "press");
  const restored = applyStarterPreset(press, "herb");
  for (const theme of ["light", "dark"]) {
    for (const name of ["--wm-radius-xs", "--wm-radius-md"]) {
      assert.equal(press[theme][name].value, "0");
      assert.ok(exportCss(press, theme, "class", "press").includes(`${name}: 0;`));
      assert.equal(restored[theme][name].value, original[theme][name].value);
    }
    resetTheme(press, theme);
  }
  assert.equal(exportPreset(press), exportPreset(original));
});

test("WCAG ratios and distinct AA thresholds use unrounded sRGB luminance", () => {
  assert.equal(contrastRatio("#000", "#fff"), 21);
  assert.equal(contrastRatio("#123456", "#123456"), 1);
  assert.ok(Math.abs(contrastRatio("#777", "#fff") - 4.478089453577214) < 1e-12);
  assert.ok(Math.abs(contrastRatio("#0a0a0a", "#fff") - 19.79814571052481) < 1e-12);
  assert.equal(contrastRatio("#fff", "#777"), contrastRatio("#777", "#fff"));
  assert.throws(() => contrastRatio("transparent", "#fff"), /opaque hex/);
  const values = { foreground: { value: "#777" }, background: { value: "#fff" } };
  for (const type of ["normal", "large", "boundary"]) {
    const result = assessPair({ foreground: "foreground", background: "background", type }, values);
    assert.equal(result.threshold, type === "normal" ? 4.5 : 3);
    assert.equal(result.passes, type !== "normal");
  }
  const borderline = assessPair(
    { foreground: "foreground", background: "background", type: "boundary" },
    { foreground: { value: "#959595" }, background: { value: "#fff" } },
  );
  assert.equal(borderline.ratio.toFixed(2), "3.00");
  assert.equal(
    borderline.passes,
    false,
    "A ratio rounded to 3.00 still fails if the true value is below 3",
  );
  for (const pair of contrastPairs) {
    assert.ok(tokens.some((token) => token.name === pair.foreground));
    assert.ok(tokens.some((token) => token.name === pair.background));
    assert.ok(assessPair(pair, createState(defaults()).light).ratio >= 1);
  }
});
