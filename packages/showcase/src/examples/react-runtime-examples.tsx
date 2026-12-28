import { useId, useState } from "react";
import { Sun } from "lucide";
import { LucideIcon } from "@wintermuted/ui-react-lucide";
import { PrismCodeBlock } from "@wintermuted/ui-react-prism";
import { MermaidDiagram } from "@wintermuted/ui-react-mermaid";
import "@wintermuted/ui-prism/styles/prism.css";
import "../styles/react-runtimes.css";

/**
 * Shows editable examples of the Lucide, Prism and Mermaid React runtime components.
 *
 * The optional `theme` is the Mermaid diagram's theme and defaults to `light`.
 */
export function ReactRuntimeExamples({ theme = "light" }: { theme?: "light" | "dark" }) {
  const id = useId();
  const [code, setCode] = useState("const answer: number = 42;");
  const [diagram, setDiagram] = useState("flowchart LR\n Source --> Package");
  return (
    <div className="react-runtime-examples">
      <section>
        <h2>Lucide icons</h2>
        <p>
          <LucideIcon icon={Sun} aria-label="Daylight" /> Named icons render as React-owned SVG.
        </p>
      </section>
      <section>
        <h2>Prism code blocks</h2>
        <label htmlFor={`${id}-code-source`}>Code source</label>
        <textarea
          id={`${id}-code-source`}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
        <PrismCodeBlock
          language="typescript"
          source={code}
          errorMessage="Syntax highlighting is unavailable, so the code is shown as plain text."
        />
      </section>
      <section>
        <h2>Mermaid diagrams</h2>
        <label htmlFor={`${id}-diagram-source`}>Diagram source</label>
        <textarea
          id={`${id}-diagram-source`}
          value={diagram}
          onChange={(event) => setDiagram(event.target.value)}
        />
        <MermaidDiagram
          label="Package pipeline"
          source={diagram}
          theme={theme}
          errorMessage="This diagram can't be drawn. Check its source."
        />
      </section>
    </div>
  );
}
