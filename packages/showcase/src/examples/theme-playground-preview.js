import { createState, tokens, validateValue } from "./theme-playground-model.js";

const defaults = {};
for (const theme of ["light", "dark"]) {
  document.documentElement.dataset.theme = theme;
  const styles = getComputedStyle(document.documentElement);
  defaults[theme] = Object.fromEntries(
    tokens.map((token) => [
      token.name,
      styles.getPropertyValue(token.name).trim() ||
        (token.name === "--wm-font-heading"
          ? styles.getPropertyValue("--wm-font-sans").trim()
          : ""),
    ]),
  );
}
document.documentElement.dataset.theme = "light";
createState(defaults);

window.addEventListener("message", (event) => {
  if (event.source !== window.parent || event.origin !== window.location.origin) return;
  const data = event.data;
  if (data?.type === "wm-playground-init") {
    window.parent.postMessage({ type: "wm-playground-ready", defaults }, window.location.origin);
    return;
  }
  if (data?.type !== "wm-playground-update" || !["light", "dark"].includes(data.theme)) return;
  const validated = tokens.map((token) => [
    token.name,
    validateValue(token, data.values?.[token.name] ?? ""),
  ]);
  if (validated.some(([, result]) => result.error)) {
    window.parent.postMessage(
      { type: "wm-playground-error", message: "Preview rejected invalid token values." },
      window.location.origin,
    );
    return;
  }
  document.documentElement.dataset.theme = data.theme;
  for (const [name, result] of validated)
    document.documentElement.style.setProperty(name, result.value);
});
window.parent.postMessage({ type: "wm-playground-ready", defaults }, window.location.origin);
