import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { assessPair, contrastPairs, contrastRatio, createState, editToken, exportCss, resetTheme, tokens, validateScope, validateValue } from "../packages/showcase/src/examples/theme-playground-model.js";

function defaults() {
  const css = readFileSync(new URL("../packages/ui-theme/styles/tokens.css", import.meta.url), "utf8");
  const declarations = selector => Object.fromEntries([...css.match(selector)[1].matchAll(/(--wm-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]));
  const light = declarations(/:root\s*\{([^}]+)\}/);
  return { light, dark: { ...light, ...declarations(/\[data-theme="dark"\]\s*\{([^}]+)\}/) } };
}

test("curated values come from existing CSS tokens in both appearances", () => {
  const source = defaults(), state = createState(source);
  for (const theme of ["light", "dark"]) {
    for (const token of tokens) {
      assert.equal(state[theme][token.name].original, validateValue(token, source[theme][token.name]).value);
    }
  }
  assert.throws(() => createState({ light: {}, dark: {} }), /Unsupported light default/);
});

test("invalid drafts remain visible without changing valid values or injecting CSS", () => {
  const state = createState(defaults()), token = tokens.find(item => item.name === "--wm-color-accent");
  editToken(state, "light", token, " #ABC ");
  assert.equal(state.light[token.name].value, "#aabbcc");
  for (const draft of ["", "#12", "#12345678", "red", "var(--other)", "#fff; } body { display:none", "url(https://example.com)"]) {
    editToken(state, "light", token, draft);
    assert.equal(state.light[token.name].draft, draft);
    assert.equal(state.light[token.name].value, "#aabbcc");
    assert.ok(state.light[token.name].error);
    assert.throws(() => exportCss(state, "light", "class", "example"), /invalid token drafts/);
  }
  assert.ok(validateValue(token, {}).error);
});

test("length bounds reject unsafe or unusable values and canonicalize valid drafts", () => {
  const token = tokens.find(item => item.kind === "length");
  for (const draft of ["-1px", "65px", "4.01rem", "10vw", "calc(1rem)", "1e2px", "Infinity", "1px!important"]) {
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
  assert.equal(exportCss(state, "dark", "class", "my-theme"), '.my-theme[data-theme="dark"] {\n  --wm-color-bg: #112233;\n  --wm-color-accent: #abcdef;\n}\n');
  assert.equal(exportCss(state, "dark", "document", ""), ':root[data-theme="dark"] {\n  --wm-color-bg: #112233;\n  --wm-color-accent: #abcdef;\n}\n');
  assert.equal(exportCss(state, "light", "class", "my-theme"), '.my-theme[data-theme="light"] {\n  /* No token overrides. */\n}\n');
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
  const borderline = assessPair({ foreground: "foreground", background: "background", type: "boundary" },
    { foreground: { value: "#959595" }, background: { value: "#fff" } });
  assert.equal(borderline.ratio.toFixed(2), "3.00");
  assert.equal(borderline.passes, false, "A ratio rounded to 3.00 still fails if the true value is below 3");
  for (const pair of contrastPairs) {
    assert.ok(tokens.some(token => token.name === pair.foreground));
    assert.ok(tokens.some(token => token.name === pair.background));
    assert.ok(assessPair(pair, createState(defaults()).light).ratio >= 1);
  }
});
