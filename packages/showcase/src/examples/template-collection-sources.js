import { pageTemplates } from "./page-templates/catalog.mjs";

const sources = import.meta.glob("./page-templates/*.{html,tsx,css,js}", {
  query: "?raw",
  import: "default",
  eager: true,
});

export function selectedTemplate() {
  const id = new URLSearchParams(location.search).get("template") ?? "editorial";
  const template = pageTemplates.find((item) => item.id === id);
  if (!template) throw new Error(`Unknown page template: ${id}`);
  return template;
}

export function templateSource(filename) {
  const source = sources[`./page-templates/${filename}`];
  if (typeof source !== "string") throw new Error(`Missing page template source: ${filename}`);
  return source.trim();
}
