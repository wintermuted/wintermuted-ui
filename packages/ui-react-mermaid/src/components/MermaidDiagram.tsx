import { useEffect, useRef, useState, type HTMLAttributes } from "react";
import { createMermaidRenderer } from "@wintermuted/ui-mermaid";

export interface MermaidDiagramProps extends Omit<HTMLAttributes<HTMLElement>, "children" | "onError" | "dangerouslySetInnerHTML"> {
  source: string;
  label: string;
  /** Caller-controlled appearance; does not require the core React theme provider. */
  theme?: "light" | "dark";
  onError?: (error: Error) => void;
  onRender?: () => void;
}

export function MermaidDiagram({ source, label, theme = "light", onError, onRender, ...props }: MermaidDiagramProps) {
  const target = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onError, onRender });
  const [result, setResult] = useState<{ source: string; theme: string; error?: Error }>();
  useEffect(() => { callbacks.current = { onError, onRender }; }, [onError, onRender]);
  useEffect(() => {
    const node = target.current;
    if (!node) return;
    let active = true;
    setResult(undefined);
    const renderer = createMermaidRenderer({ theme });
    void renderer.render(node, { source }).then(next => {
      if (!active || next.status !== "rendered") return;
      setResult({ source, theme });
      callbacks.current.onRender?.();
    }, cause => {
      if (!active) return;
      const error = cause instanceof Error ? cause : new Error(String(cause));
      setResult({ source, theme, error });
      callbacks.current.onError?.(error);
    });
    return () => { active = false; renderer.destroy(); };
  }, [source, theme]);
  const current = result?.source === source && result.theme === theme ? result : undefined;
  return <figure {...props} aria-busy={!current}>
    <div ref={target} role="img" aria-label={label} hidden={!current || Boolean(current.error)} />
    {(!current || current.error) && <pre>{source}</pre>}
    {current?.error && <p role="alert">{current.error.message}</p>}
  </figure>;
}
