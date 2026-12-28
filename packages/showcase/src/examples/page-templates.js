import html from "./page-templates/landing.html?raw";
import css from "./page-templates/landing.css?raw";
import react from "./page-templates/LandingPage.tsx?raw";
import { applyPreviewTheme, previewOptions } from "./page-templates/preview-options.js";

const preview = document.getElementById("landing-preview");
if (preview) {
  preview.innerHTML = html;
  const options = previewOptions();
  if (options.stickyFooter) {
    preview.querySelector("footer").classList.add("wm-sticky-bottom");
  }
  if (!options.showHeader) preview.querySelector("header").remove();
  if (options.longContent) preview.querySelector("details").open = true;
  applyPreviewTheme(options.theme);
}

for (const [id, source] of Object.entries({
  "landing-html-source": html,
  "landing-css-source": css,
  "landing-react-source": react,
})) {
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
  attributes: true,
  attributeFilter: ["data-theme"],
});
syncPreviewThemes();
document.dispatchEvent(new CustomEvent("wm-showcase-content"));
