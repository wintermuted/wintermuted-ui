import {
  assessPair,
  contrastPairs,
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
} from "./theme-playground-model.js";
import {
  applyStarterPreset,
  starterPresetGroups,
  starterPresets,
} from "./theme-playground-presets.js";
import { fontStacks, fontStackLimit } from "./theme-fonts.js";

const frame = document.getElementById("theme-preview");
const appearance = document.getElementById("preview-theme");
const target = document.getElementById("export-target");
const scope = document.getElementById("export-scope");
const output = document.getElementById("css-output");
const copy = document.getElementById("copy-css");
const copyStatus = document.getElementById("copy-status");
const status = document.getElementById("playground-status");
const presetJson = document.getElementById("preset-json");
const presetStatus = document.getElementById("preset-status");
const presetLink = document.getElementById("preset-link");
const starter = document.getElementById("starter-preset");
const starterStatus = document.getElementById("starter-status");
const controls = new Map();
let state;
const loadTimeout = window.setTimeout(() => {
  if (!state) status.textContent = "The preview did not initialize. Reload this page to retry.";
}, 15000);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderExport() {
  copyStatus.textContent = "";
  scope.disabled = target.value === "document";
  const error = target.value === "class" ? validateScope(scope.value) : null;
  scope.setAttribute("aria-invalid", String(Boolean(error)));
  document.getElementById("scope-error").textContent = error ?? "";
  try {
    output.value = exportCss(state, appearance.value, target.value, scope.value);
    copy.disabled = false;
  } catch (failure) {
    output.value = "";
    copy.disabled = true;
    copyStatus.textContent = failure.message;
  }
}

function render() {
  presetLink.value = "";
  const theme = appearance.value;
  let invalid = 0,
    changed = 0;
  for (const token of tokens) {
    const entry = state[theme][token.name],
      control = controls.get(token.name);
    if (control.input.value !== entry.draft) control.input.value = entry.draft;
    control.input.setAttribute("aria-invalid", String(Boolean(entry.error)));
    control.error.textContent = entry.error ?? "";
    control.original.textContent = `Original: ${entry.original}${entry.value !== entry.original ? " (edited)" : ""}`;
    if (control.swatch) control.swatch.style.backgroundColor = entry.value;
    if (entry.error) invalid++;
    if (entry.value !== entry.original) changed++;
  }
  status.textContent = `${theme === "light" ? "Light" : "Dark"} preview: ${changed} changed tokens.${invalid ? ` ${invalid} invalid drafts; preview retains last valid values. Copy is blocked.` : ""}`;
  frame.contentWindow.postMessage(
    {
      type: "wm-playground-update",
      theme,
      values: Object.fromEntries(
        tokens.map((token) => [token.name, state[theme][token.name].value]),
      ),
    },
    window.location.origin,
  );
  const results = document.getElementById("contrast-results");
  results.replaceChildren(
    ...contrastPairs.map((pair) => {
      const assessment = assessPair(pair, state[theme]);
      const row = element("article");
      row.append(element("h3", pair.label));
      row.append(
        element(
          "p",
          `${assessment.ratio.toFixed(2)}:1 - ${assessment.passes ? "Meets" : "Warning: below"} ${assessment.threshold}:1 for ${pair.type === "boundary" ? "meaningful UI boundaries" : `${pair.type} text`}.`,
        ),
      );
      const names = element("p");
      names.append(
        element("code", pair.foreground),
        document.createTextNode(" against "),
        element("code", pair.background),
      );
      row.append(names);
      return row;
    }),
  );
  renderExport();
}

function initializeControls() {
  const root = document.getElementById("token-controls");
  root.replaceChildren();
  const fontList = element("datalist");
  fontList.id = "playground-font-stacks";
  for (const stack of fontStacks) {
    const option = element("option", stack.label);
    option.value = stack.value;
    fontList.append(option);
  }
  root.append(fontList);
  const groups = new Map();
  for (const token of tokens) {
    if (!groups.has(token.group)) {
      const group = element("fieldset", null, "playground-token-group");
      group.append(element("legend", token.group));
      root.append(group);
      groups.set(token.group, group);
    }
    const row = element("div", null, "playground-token");
    const label = element("label", token.label);
    const id = `token-${token.name.slice(5)}`;
    label.htmlFor = id;
    const swatch = token.kind === "color" ? element("span", null, "playground-swatch") : null;
    if (swatch) {
      swatch.setAttribute("aria-hidden", "true");
      label.prepend(swatch);
    }
    const input = element("input");
    input.id = id;
    input.type = "text";
    input.spellcheck = false;
    input.autocomplete = "off";
    input.maxLength = token.kind === "font" ? fontStackLimit : 80;
    if (token.kind === "font") input.setAttribute("list", fontList.id);
    input.setAttribute("aria-describedby", `${id}-original ${id}-error`);
    const original = element("small");
    original.id = `${id}-original`;
    const error = element("p", null, "playground-error");
    error.id = `${id}-error`;
    row.append(label, element("code", token.name), input, original, error);
    groups.get(token.group).append(row);
    controls.set(token.name, { input, error, original, swatch });
    input.addEventListener("input", () => {
      starterStatus.textContent = "";
      presetStatus.textContent = "";
      editToken(state, appearance.value, token, input.value);
      render();
    });
  }
}

window.addEventListener("message", (event) => {
  if (event.source !== frame.contentWindow || event.origin !== window.location.origin) return;
  if (event.data?.type === "wm-playground-error") {
    status.textContent = event.data.message;
    return;
  }
  if (event.data?.type !== "wm-playground-ready") return;
  if (!state) {
    try {
      state = createState(event.data.defaults);
    } catch (failure) {
      status.textContent = `Cannot initialize the token editor: ${failure.message}`;
      return;
    }
    initializeControls();
    starter.replaceChildren(
      ...starterPresetGroups.flatMap((group) => {
        const options = group.presets.map((preset) => new Option(preset.label, preset.id));
        if (!group.label) return options;
        const optgroup = document.createElement("optgroup");
        optgroup.label = group.label;
        optgroup.append(...options);
        return [optgroup];
      }),
    );
    describeStarter();
    window.clearTimeout(loadTimeout);
    appearance.disabled = false;
    document.getElementById("reset-theme").disabled = false;
    for (const id of [
      "starter-preset",
      "apply-starter",
      "download-preset",
      "preset-file",
      "preset-json",
      "import-preset",
      "share-preset",
    ]) {
      document.getElementById(id).disabled = false;
    }
    loadSharedPreset();
  }
  render();
});
frame.addEventListener("load", () =>
  frame.contentWindow.postMessage({ type: "wm-playground-init" }, window.location.origin),
);
frame.addEventListener("error", () => {
  status.textContent = "Could not load the preview. Reload this page to retry.";
});
appearance.addEventListener("change", () => {
  if (state) render();
});
document.getElementById("reset-theme").addEventListener("click", () => {
  starterStatus.textContent = "";
  presetStatus.textContent = "";
  resetTheme(state, appearance.value);
  render();
});
target.addEventListener("change", () => {
  if (state) renderExport();
});
scope.addEventListener("input", () => {
  if (state) renderExport();
});
copy.addEventListener("click", async () => {
  try {
    const css = exportCss(state, appearance.value, target.value, scope.value);
    await navigator.clipboard.writeText(css);
    copyStatus.textContent = "CSS copied.";
  } catch (failure) {
    copyStatus.textContent = `Copy failed: ${failure.message} Select and copy the CSS manually.`;
    output.focus();
    output.select();
  }
});

function showPreset(next, message, result = presetStatus) {
  state = next;
  presetJson.value = exportPreset(state);
  presetJson.setAttribute("aria-invalid", "false");
  render();
  starterStatus.textContent = "";
  presetStatus.textContent = "";
  result.textContent = message;
}

function applyPreset(text) {
  showPreset(
    importPreset(state, text),
    "Preset imported for light and dark. Review contrast guidance in both appearances.",
  );
}

function describeStarter() {
  document.getElementById("starter-description").textContent = starterPresets.find(
    (preset) => preset.id === starter.value,
  ).description;
}

starter.addEventListener("change", describeStarter);
document.getElementById("apply-starter").addEventListener("click", () => {
  try {
    const preset = starterPresets.find((item) => item.id === starter.value);
    showPreset(
      applyStarterPreset(state, starter.value),
      `${preset.label} applied to light and dark. Review contrast guidance in both appearances.`,
      starterStatus,
    );
  } catch (failure) {
    starterStatus.textContent = `Starter preset not applied: ${failure.message} Existing drafts are unchanged.`;
  }
});

function presetFailure(failure) {
  presetJson.setAttribute("aria-invalid", "true");
  presetStatus.textContent = `Preset not imported: ${failure.message} Existing drafts are unchanged.`;
}

function loadSharedPreset() {
  try {
    const text = presetFromHash(window.location.hash);
    if (text !== null) applyPreset(text);
  } catch (failure) {
    presetFailure(failure);
  }
}

document.getElementById("import-preset").addEventListener("click", () => {
  try {
    applyPreset(presetJson.value);
  } catch (failure) {
    presetFailure(failure);
  }
});
document.getElementById("preset-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > presetLimit) throw new Error("Choose a JSON file no larger than 16 KB.");
    const text = await file.text();
    presetJson.value = text;
    applyPreset(text);
  } catch (failure) {
    presetFailure(failure);
  } finally {
    event.target.value = "";
  }
});
document.getElementById("download-preset").addEventListener("click", () => {
  let url;
  try {
    presetJson.value = exportPreset(state);
    url = URL.createObjectURL(new Blob([presetJson.value], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "wintermuted-theme-preset.json";
    document.body.append(link);
    link.click();
    link.remove();
    presetJson.setAttribute("aria-invalid", "false");
    presetStatus.textContent =
      "Preset download requested. The same JSON is available above for manual copying.";
  } catch (failure) {
    presetStatus.textContent = `Cannot export preset: ${failure.message}`;
  } finally {
    if (url) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
});
document.getElementById("share-preset").addEventListener("click", async () => {
  try {
    presetLink.value = presetShareUrl(state, window.location.href);
  } catch (failure) {
    presetLink.value = "";
    presetStatus.textContent = `Cannot share preset: ${failure.message}`;
    return;
  }
  try {
    await navigator.clipboard.writeText(presetLink.value);
    presetStatus.textContent = "Share link copied. It includes both appearances.";
  } catch (failure) {
    presetStatus.textContent = `Copy failed: ${failure.message} Select and copy the share link manually.`;
    presetLink.focus();
    presetLink.select();
  }
});
window.addEventListener("hashchange", () => {
  if (state) loadSharedPreset();
});
frame.contentWindow.postMessage({ type: "wm-playground-init" }, window.location.origin);
