import { selectedTemplate, templateSource } from "./template-collection-sources.js";
import { applyPreviewTheme, previewOptions } from "./page-templates/preview-options.js";
import "./page-templates/template-base.css";

const styles = import.meta.glob("./page-templates/*.css");
const behaviors = import.meta.glob("./page-templates/*.js");
const root = document.getElementById("template-preview");
if (!root) throw new Error("Missing template preview root.");

async function mount() {
  const template = selectedTemplate();
  const format = new URLSearchParams(location.search).get("format") ?? "html";
  if (!["html", "react"].includes(format)) throw new Error(`Unknown template format: ${format}`);
  applyPreviewTheme(previewOptions().theme);
  document.title = `${template.name} (${format === "react" ? "React" : "HTML"}) | Wintermuted templates`;
  await styles[`./page-templates/${template.id}.css`]();
  if (format === "react") {
    const { mountReactTemplate } = await import("./template-collection-react.tsx");
    mountReactTemplate(root, template.id);
  } else {
    root.innerHTML = templateSource(`${template.id}.html`);
    for (const behavior of template.behaviors) {
      const { initialize } = await behaviors[`./page-templates/${behavior}.js`]();
      initialize(root);
    }
  }
  root.dataset.templateReady = "true";
}

mount().catch((error) => {
  root.replaceChildren();
  root.setAttribute("role", "alert");
  root.textContent = `Unable to open template. ${error.message}`;
  console.error(error);
});
