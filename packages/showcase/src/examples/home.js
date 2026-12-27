import { starterPresets } from "./theme-playground-presets.js";

function enhanceTabs(root, panelSelector, onActivate = () => {}) {
  const tablist = root.querySelector('[role="tablist"]');
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panels = [...root.querySelectorAll(panelSelector)];
  function activate(selected) {
    for (const tab of tabs) {
      const active = tab === selected;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      tab.classList.toggle("wm-tab-btn-active", active);
    }
    for (const panel of panels) panel.hidden = panel.id !== selected.getAttribute("aria-controls");
    onActivate(document.getElementById(selected.getAttribute("aria-controls")));
  }
  for (const [index, tab] of tabs.entries()) {
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", (event) => {
      let target;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        const rtl = getComputedStyle(tablist).direction === "rtl";
        const step = (event.key === "ArrowRight") !== rtl ? 1 : -1;
        target = tabs[(index + step + tabs.length) % tabs.length];
      }
      if (event.key === "Home") target = tabs[0];
      if (event.key === "End") target = tabs[tabs.length - 1];
      if (!target) return;
      event.preventDefault();
      activate(target);
      target.focus();
    });
  }
  activate(tabs[0]);
}

enhanceTabs(document.querySelector("[data-home-workbench]"), "[data-home-panel]");
document.querySelector("[data-home-views]").hidden = false;

const componentLibrary = document.querySelector("[data-home-components]");
enhanceTabs(componentLibrary, "[data-home-component-panel]", (panel) => {
  const lines = panel.querySelector(".home-component-sample").innerHTML.split("\n");
  const indent = Math.min(
    ...lines.filter((line) => line.trim()).map((line) => line.match(/^\s*/)[0].length),
  );
  componentLibrary.querySelector("[data-home-component-code]").textContent = lines
    .map((line) => line.slice(indent))
    .join("\n")
    .trim();
  document.dispatchEvent(new Event("wm-showcase-content"));
});
document.querySelector("[data-home-component-tabs]").hidden = false;
document.querySelector("[data-home-component-source]").hidden = false;

function enhanceCopy(button, source, status, description) {
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(source.textContent.trim());
      status.textContent = `${description} copied.`;
    } catch (error) {
      status.textContent = "Could not copy. Select the text above and copy it manually.";
      console.warn(`Homepage ${description.toLowerCase()} copy failed`, error);
    }
  });
  button.hidden = false;
}

enhanceCopy(
  document.querySelector("[data-home-copy]"),
  document.querySelector("[data-home-command]"),
  document.querySelector("[data-home-copy-status]"),
  "Install command",
);

const form = document.querySelector("[data-home-form]");
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = new FormData(form).get("workspace");
  form.querySelector("output").textContent =
    `Preview updated for ${name}. Nothing was sent or saved to a server.`;
});
form.querySelector("[data-home-update]").disabled = false;

const canvasForm = document.querySelector("[data-home-canvas-form]");
const canvas = document.querySelector("[data-home-canvas]");
const canvasStatus = canvasForm.querySelector("[data-home-canvas-status]");
function renderCanvas() {
  const values = new FormData(canvasForm);
  canvas.style.setProperty("--home-preview-scale", String(Number(values.get("zoom")) / 125));
  canvas.classList.toggle("home-canvas-grid", values.has("grid"));
}
canvasForm.addEventListener("input", () => {
  const values = new FormData(canvasForm);
  canvasForm.querySelector("[data-home-zoom-value]").value = `${values.get("zoom")}%`;
  if (values.has("live")) {
    renderCanvas();
    canvasStatus.textContent = "Live preview updated. Nothing is saved.";
  } else {
    canvasStatus.textContent = "Live preview paused. Apply to update the image.";
  }
});
canvasForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderCanvas();
  canvasStatus.textContent = "Preview applied. Nothing is saved.";
});
canvasForm.addEventListener("reset", () => {
  setTimeout(() => {
    canvasForm.querySelector("[data-home-zoom-value]").value = "125%";
    renderCanvas();
    canvasStatus.textContent = "Preview reset. Nothing is saved.";
  });
});
canvasForm.querySelector("[data-home-canvas-apply]").disabled = false;
renderCanvas();

const themeOptions = [...document.querySelectorAll("[data-home-theme]")];
const themePreview = document.getElementById("home-theme-preview");
const themeCode = document.querySelector("[data-home-theme-code]");
const themeStatus = document.querySelector("[data-home-theme-status]");
const defaultThemeCode = themeCode.textContent;
let selectedTheme = starterPresets.find((preset) => preset.id === "original");

function renderThemePreview() {
  const appearance = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  for (const name of [...themePreview.style]) themePreview.style.removeProperty(name);
  const overrides = Object.entries(selectedTheme.themes[appearance]);
  for (const [name, value] of overrides) themePreview.style.setProperty(name, value);
  themeCode.textContent = overrides.length
    ? `@import "@wintermuted/ui-theme/index.css";\n\n/* ${selectedTheme.label}, ${appearance} appearance. */\n.my-app {\n${overrides.map(([name, value]) => `  ${name}: ${value};`).join("\n")}\n}`
    : defaultThemeCode;
  for (const option of themeOptions)
    option.setAttribute("aria-pressed", String(option.dataset.homeTheme === selectedTheme.id));
  const message = `${selectedTheme.label}. Only this example changes.`;
  if (themeStatus.textContent !== message) themeStatus.textContent = message;
}

for (const option of themeOptions) {
  option.addEventListener("click", () => {
    selectedTheme = starterPresets.find((preset) => preset.id === option.dataset.homeTheme);
    document.dispatchEvent(new Event("wm-showcase-content"));
  });
}
document.addEventListener("wm-showcase-content", renderThemePreview);
for (const sample of document.querySelectorAll("[data-home-code-sample]")) {
  const source = sample.querySelector("code");
  const gutter = sample.querySelector(".home-code-lines");
  const status = sample.querySelector("[data-home-code-status]");
  let previousSource;
  enhanceCopy(sample.querySelector("[data-home-copy-code]"), source, status, "Code");
  document.addEventListener("wm-showcase-content", () => {
    if (source.textContent === previousSource) return;
    previousSource = source.textContent;
    gutter.replaceChildren(
      ...previousSource.split("\n").map((_, index) => {
        const line = document.createElement("span");
        line.dataset.line = String(index + 1);
        return line;
      }),
    );
    gutter.hidden = false;
    status.textContent = "";
  });
}
document.dispatchEvent(new Event("wm-showcase-content"));
document.querySelector("[data-home-theme-options]").hidden = false;
