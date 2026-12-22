import { enhanceIcons } from "@wintermuted/ui-lucide";
import { initPrism } from "@wintermuted/ui-prism";
import { createMermaidRenderer } from "@wintermuted/ui-mermaid";
import { icons } from "lucide";
import "@wintermuted/ui-prism/styles/prism.css";

const profile = document.querySelector<HTMLElement>("[data-runtime-integrations]");
// The theme colors every `p` with --wm-color-text-secondary, which is 3.6:1 on Mermaid's dark
// edge-label background. The primary text color meets 4.5:1 on it in both themes. The library
// fix is tracked in https://github.com/wintermuted/wintermuted-ui/issues/200.
const renderer = createMermaidRenderer({
  config: { themeCSS: ".edgeLabel p { color: var(--wm-color-text); }" },
});
const highlighter = profile?.dataset.prism === "true" ? initPrism() : undefined;
let renderedTheme: string | undefined;

/**
 * Logs a failed runtime integration and shows the error in an alert at the top of `main`.
 *
 * Each integration name has one alert, which later failures update.
 */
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

/**
 * Replaces icon placeholders, highlights code and renders Mermaid diagrams on the page, as the
 * `data-runtime-integrations` element enables them.
 *
 * Diagrams are rendered again only when the document theme has changed. Failures are reported on
 * the page rather than thrown.
 */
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
