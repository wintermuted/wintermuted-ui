import { enhanceIcons } from "@wintermuted/ui-lucide";
import { initPrism } from "@wintermuted/ui-prism";
import { createMermaidRenderer } from "@wintermuted/ui-mermaid";
import { icons } from "lucide";
import "@wintermuted/ui-prism/styles/prism.css";

const profile = document.querySelector<HTMLScriptElement>("script[data-icons][data-prism]");
const renderer = createMermaidRenderer();
const highlighter = profile?.dataset.prism === "true" ? initPrism() : undefined;
let renderedTheme: string | undefined;

function report(name: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Showcase ${name}: ${message}`, error);
  let notice = document.querySelector<HTMLElement>(`[data-runtime-error="${name}"]`);
  if (!notice) {
    notice = document.createElement("p");
    notice.dataset.runtimeError = name;
    notice.setAttribute("role", "alert");
    document.querySelector("main")?.prepend(notice);
  }
  notice.textContent = `${name} unavailable: ${message}`;
}

async function enhance() {
  if (profile?.dataset.icons === "true") {
    try { enhanceIcons(document, icons); } catch (error) { report("Icons", error); }
  }
  if (highlighter) {
    try { (await highlighter).highlightAll(document); } catch (error) { report("Highlighting", error); }
  }
  const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  if (theme === renderedTheme) return;
  renderedTheme = theme;
  for (const target of document.querySelectorAll<HTMLElement>(".mermaid")) {
    try { await renderer.render(target, { theme }); } catch (error) { report("Diagrams", error); }
  }
}

document.addEventListener("wm-showcase-content", () => { void enhance(); });
void enhance();
