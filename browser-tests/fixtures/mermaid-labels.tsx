import { createRoot } from "react-dom/client";
import { createMermaidRenderer, type MermaidTheme } from "@wintermuted/ui-mermaid";
import { MermaidDiagram } from "@wintermuted/ui-react-mermaid";

// A labelled edge rendered by each adapter, with only Mermaid's own styles and the adapters' defaults.
const source = "flowchart LR\n  A[Tokens] -->|styles| B[Components]";
const target = document.getElementById("adapter")!;
target.textContent = source;
const renderer = createMermaidRenderer();
const root = createRoot(document.getElementById("react")!);

declare global {
  interface Window {
    renderDiagrams(theme: MermaidTheme): Promise<void>;
  }
}

window.renderDiagrams = async (theme) => {
  document.documentElement.dataset.theme = theme;
  await renderer.render(target, { theme });
  await new Promise<void>((resolve, reject) =>
    root.render(
      <MermaidDiagram
        label="Tokens style components"
        source={source}
        theme={theme}
        onRender={resolve}
        onError={reject}
      />,
    ),
  );
};
