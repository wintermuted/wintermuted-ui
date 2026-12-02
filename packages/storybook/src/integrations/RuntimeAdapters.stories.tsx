import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Sun } from "lucide";
import { enhanceIcons } from "@wintermuted/ui-lucide";
import { initPrism } from "@wintermuted/ui-prism";
import { createMermaidRenderer } from "@wintermuted/ui-mermaid";
import "@wintermuted/ui-prism/styles/prism.css";

type Props = { integration: "icons" | "highlighting" | "diagrams" };

function Example({ integration }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const target = root.current;
    if (!target) return;
    let active = true;
    const renderer = createMermaidRenderer();
    const source = integration === "icons" ? document.createElement("i") : document.createElement("pre");
    if (integration === "icons") source.setAttribute("data-lucide", "sun");
    if (integration === "highlighting") {
      source.className = "code-block";
      const code = document.createElement("code");
      code.className = "language-javascript";
      code.textContent = "const answer = 42;";
      source.append(code);
    }
    if (integration === "diagrams") source.textContent = "flowchart LR\n A[Tokens] --> B[Components]";
    target.replaceChildren(source);
    async function render() {
      try {
        if (integration === "icons") enhanceIcons(target!, { Sun });
        if (integration === "highlighting") {
          const highlighter = await initPrism();
          if (active) highlighter.highlightAll(target!);
        }
        if (integration === "diagrams" && active) {
          await renderer.render(source, { theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light" });
        }
      } catch (failure) {
        if (active) setError(failure instanceof Error ? failure.message : String(failure));
      }
    }
    const observer = new MutationObserver(() => { void render(); });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    void render();
    return () => { active = false; observer.disconnect(); renderer.destroy(); target.replaceChildren(); };
  }, [integration]);
  return <section aria-label={`${integration} integration`}><div ref={root} />{error && <p role="alert">{error}</p>}</section>;
}

const meta = {
  title: "Integrations/Runtime adapters",
  id: "integrations-runtime-adapters",
  component: Example,
  parameters: { docs: { description: { component: "Framework-neutral packages consumed through public npm exports. React only hosts the demonstration; no production React wrapper is introduced. Initialization and CSS loading are explicit. Standalone script-tag examples live in the matching showcase pages and package READMEs." } } },
} satisfies Meta<typeof Example>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Icons: Story = { args: { integration: "icons" } };
export const Highlighting: Story = { args: { integration: "highlighting" } };
export const Diagrams: Story = { args: { integration: "diagrams" } };
