import { useEffect, useRef, useState, type HTMLAttributes } from "react";
import { createMermaidRenderer } from "@wintermuted/ui-mermaid";

/** Props for {@link MermaidDiagram}. Other attributes are passed to the `figure` element. */
export interface MermaidDiagramProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "onError" | "dangerouslySetInnerHTML"
> {
  /** The Mermaid diagram source. It is shown as text while rendering and when rendering fails. */
  source: string;
  /** The accessible name of the rendered diagram. */
  label: string;
  /**
   * Caller-controlled appearance; does not require the core React theme provider. Defaults to
   * `"light"`.
   */
  theme?: "light" | "dark";
  /** Called when the diagram can't be rendered, with the error that describes why. */
  onError?: (error: Error) => void;
  /**
   * The text of the alert shown when the diagram can't be rendered. Defaults to the error's
   * message, which is an English diagnostic. `onError` still receives the error.
   */
  errorMessage?: string;
  /** Called when the diagram has been rendered for the current source and theme. */
  onRender?: () => void;
}

/**
 * Shows a Mermaid diagram rendered from its source, re-rendering when the source or theme
 * changes.
 *
 * The source is shown as text until rendering finishes, and with an alert if it fails.
 */
export function MermaidDiagram({
  source,
  label,
  theme = "light",
  onError,
  errorMessage,
  onRender,
  ...props
}: MermaidDiagramProps) {
  const target = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onError, onRender });
  const [result, setResult] = useState<{ source: string; theme: string; error?: Error }>();
  useEffect(() => {
    callbacks.current = { onError, onRender };
  }, [onError, onRender]);
  useEffect(() => {
    const node = target.current;
    if (!node) return;
    let active = true;
    setResult(undefined);
    const renderer = createMermaidRenderer({ theme });
    void renderer.render(node, { source }).then(
      (next) => {
        if (!active || next.status !== "rendered") return;
        setResult({ source, theme });
        callbacks.current.onRender?.();
      },
      (cause) => {
        if (!active) return;
        const error = cause instanceof Error ? cause : new Error(String(cause));
        setResult({ source, theme, error });
        callbacks.current.onError?.(error);
      },
    );
    return () => {
      active = false;
      renderer.destroy();
    };
  }, [source, theme]);
  const current = result?.source === source && result.theme === theme ? result : undefined;
  return (
    <figure {...props} aria-busy={!current}>
      <div ref={target} role="img" aria-label={label} hidden={!current || Boolean(current.error)} />
      {(!current || current.error) && <pre>{source}</pre>}
      {current?.error && <p role="alert">{errorMessage ?? current.error.message}</p>}
    </figure>
  );
}
