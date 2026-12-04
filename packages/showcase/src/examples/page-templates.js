import html from "./page-templates/landing.html?raw";
import css from "./page-templates/landing.css?raw";

const preview = document.getElementById("landing-preview");
if (preview) {
  preview.innerHTML = html;
  const params = new URLSearchParams(location.search);
  if (params.get("footer") === "sticky") {
    preview.querySelector("footer").classList.add("wm-sticky-bottom");
  }
  if (params.get("header") === "off") preview.querySelector("header").remove();
  if (params.get("content") === "long") preview.querySelector("details").open = true;
  const appearance = params.get("theme");
  if (appearance === "light" || appearance === "dark") {
    document.documentElement.dataset.theme = appearance;
    document.documentElement.style.colorScheme = appearance;
  }
}

for (const [id, source] of Object.entries({ "landing-html-source": html, "landing-css-source": css })) {
  const target = document.getElementById(id);
  if (target) target.textContent = source.trim();
}

const frames = document.querySelectorAll("[data-template-preview]");
function syncPreviewThemes() {
  for (const frame of frames) {
    const root = frame.contentDocument?.documentElement;
    if (!root) continue;
    root.dataset.theme = document.documentElement.dataset.theme ?? "light";
    root.style.colorScheme = root.dataset.theme;
  }
}
for (const frame of frames) frame.addEventListener("load", syncPreviewThemes);
new MutationObserver(syncPreviewThemes).observe(document.documentElement, {
  attributes: true, attributeFilter: ["data-theme"],
});
syncPreviewThemes();
document.dispatchEvent(new CustomEvent("wm-showcase-content"));
