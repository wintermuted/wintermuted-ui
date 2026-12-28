import { useEffect, useRef, useState, type HTMLAttributes } from "react";
import { initPrism } from "@wintermuted/ui-prism";

/** Props for {@link PrismCodeBlock}. Other attributes are passed to the wrapping `div`. */
export interface PrismCodeBlockProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onError" | "dangerouslySetInnerHTML"
> {
  /** The source code to show. */
  source: string;
  /** The Prism language name, such as `tsx` or `json`. Unknown languages show as plain text. */
  language: string;
  /** Called when Prism can't be loaded or highlighting fails, with the error that describes why. */
  onError?: (error: Error) => void;
  /**
   * The text of the alert shown when Prism can't be loaded or highlighting fails. Defaults to the
   * error's message: `Syntax highlighting failed. Check the Prism installation and language.`
   * followed by the cause, in English. `onError` still receives the error.
   */
  errorMessage?: string;
  /**
   * The accessible name of the code region, which keyboard users focus to scroll long lines.
   * Defaults to the language followed by ` code sample`, in English, such as `tsx code sample`.
   */
  regionLabel?: string;
}

/**
 * Shows a block of source code with Prism syntax highlighting.
 *
 * The code is shown as plain text until Prism has loaded, and with an alert if highlighting
 * fails. The code is a named region in the tab order, so keyboard users can scroll it.
 */
export function PrismCodeBlock({
  source,
  language,
  onError,
  errorMessage,
  regionLabel,
  className,
  ...props
}: PrismCodeBlockProps) {
  const [result, setResult] = useState<{
    source: string;
    language: string;
    html?: string;
    error?: Error;
  }>();
  const report = useRef(onError);
  useEffect(() => {
    report.current = onError;
  }, [onError]);
  useEffect(() => {
    let active = true;
    async function highlight() {
      try {
        const highlighter = await initPrism();
        if (!active) return;
        const next = highlighter.highlight(source, language);
        if (next.status === "error") throw next.error;
        setResult({
          source,
          language,
          html: next.status === "highlighted" ? next.html : undefined,
        });
      } catch (cause) {
        if (!active) return;
        const error = new Error(
          `Syntax highlighting failed. Check the Prism installation and language. ${cause instanceof Error ? cause.message : String(cause)}`,
          { cause },
        );
        setResult({ source, language, error });
        report.current?.(error);
      }
    }
    void highlight();
    return () => {
      active = false;
    };
  }, [source, language]);
  const current = result?.source === source && result.language === language ? result : undefined;
  const languageClassName = `language-${language
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")}`;
  return (
    <div
      {...props}
      className={["code-sample", className].filter(Boolean).join(" ")}
      data-lang={language}
    >
      <pre
        className="code-block"
        tabIndex={0}
        role="region"
        aria-label={regionLabel || `${language} code sample`}
      >
        <code
          className={`${languageClassName}${current?.html === undefined ? "" : " wm-prism"}`}
          {...(current?.html === undefined
            ? { children: source }
            : { dangerouslySetInnerHTML: { __html: current.html } })}
        />
      </pre>
      {current?.error && <p role="alert">{errorMessage ?? current.error.message}</p>}
    </div>
  );
}
