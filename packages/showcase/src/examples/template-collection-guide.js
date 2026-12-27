import { selectedTemplate, templateSource } from "./template-collection-sources.js";

const root = document.querySelector("[data-template-guide]");
if (!root) throw new Error("Missing template guide root.");
try {
  const template = selectedTemplate();
  document.title = `${template.name} | Wintermuted templates`;
  root.querySelector("h1").textContent = template.name;
  root.querySelector("[data-template-purpose]").textContent =
    `${template.purpose} Inspired by ${template.origin}.`;
  for (const link of root.querySelectorAll("[data-template-format]")) {
    link.href = `./template-preview.html?template=${template.id}&format=${link.dataset.templateFormat}`;
  }
  root.querySelector("[data-template-entry]").textContent =
    `import { createRoot } from "react-dom/client";
import "@wintermuted/ui-theme/index.css";
import "./template-base.css";
import "./${template.id}.css";
import { ${template.component} } from "./${template.component}";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element.");
createRoot(root).render(<${template.component} />);`;
  root.querySelector("[data-template-html-entry]").textContent =
    `import "@wintermuted/ui-theme/index.css";
import "./template-base.css";
import "./${template.id}.css";${template.behaviors.map((file) => `\nimport { initialize as initialize_${file.replaceAll("-", "_")} } from "./${file}.js";`).join("")}
${template.behaviors.map((file) => `initialize_${file.replaceAll("-", "_")}(document);`).join("\n")}`;
  for (const [selector, file] of [
    ["#html-template + .code-sample code", `${template.id}.html`],
    ["#react-template + .code-sample code", `${template.component}.tsx`],
    ["[data-template-frame]", "TemplateFrame.tsx"],
    ["[data-template-base-css]", "template-base.css"],
    ["[data-template-css]", `${template.id}.css`],
  ])
    root.querySelector(selector).textContent = templateSource(file);
  const behaviorSection = root.querySelector("[data-template-behavior]");
  behaviorSection.hidden = !template.behaviors.length;
  behaviorSection.querySelector("code").textContent = template.behaviors
    .map((file) => templateSource(`${file}.js`))
    .join("\n\n");
  document.dispatchEvent(new CustomEvent("wm-showcase-content"));
} catch (error) {
  const alert = document.createElement("p");
  alert.setAttribute("role", "alert");
  alert.textContent = `Unable to load source. ${error.message}`;
  root.replaceChildren(alert);
  console.error(error);
}
