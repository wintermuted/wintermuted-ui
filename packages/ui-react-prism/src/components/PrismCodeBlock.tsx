import { useEffect, useRef, useState, type HTMLAttributes } from "react";
import { initPrism } from "@wintermuted/ui-prism";

export interface PrismCodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onError" | "dangerouslySetInnerHTML"> {
  source: string;
  language: string;
  onError?: (error: Error) => void;
}

export function PrismCodeBlock({ source, language, onError, className, ...props }: PrismCodeBlockProps) {
  const [result, setResult] = useState<{ source: string; language: string; html?: string; error?: Error }>();
  const report = useRef(onError);
  useEffect(() => { report.current = onError; }, [onError]);
  useEffect(() => {
    let active = true;
    async function highlight() {
      try {
        const highlighter = await initPrism();
        if (!active) return;
        const next = highlighter.highlight(source, language);
        if (next.status === "error") throw next.error;
        setResult({ source, language, html: next.status === "highlighted" ? next.html : undefined });
      } catch (cause) {
        if (!active) return;
        const error = new Error(`Syntax highlighting failed. Check the Prism installation and language. ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
        setResult({ source, language, error });
        report.current?.(error);
      }
    }
    void highlight();
    return () => { active = false; };
  }, [source, language]);
  const current = result?.source === source && result.language === language ? result : undefined;
  const languageClassName = `language-${language.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "")}`;
  return <div {...props} className={["code-sample", className].filter(Boolean).join(" ")} data-lang={language}>
    <pre className="code-block"><code
      className={`${languageClassName}${current?.html === undefined ? "" : " wm-prism"}`}
      {...(current?.html === undefined ? { children: source } : { dangerouslySetInnerHTML: { __html: current.html } })}
    /></pre>
    {current?.error && <p role="alert">{current.error.message}</p>}
  </div>;
}
