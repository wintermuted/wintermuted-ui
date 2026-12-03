/// <reference path="./vendor.d.ts" />
import type Prism from "prismjs";

export type Grammar = Prism.Grammar;

export interface HighlightResult {
  /** HTML safe for a code element; unknown languages and errors return escaped source. */
  html: string;
  language: string;
  status: "highlighted" | "skipped" | "error";
  error?: unknown;
}

export interface PrismHighlighter {
  highlight(source: string, language: string): HighlightResult;
  highlightElement(element: Element, language?: string): HighlightResult;
  /** Includes the root itself when it is a code element. No implicit document scope. */
  highlightAll(root: ParentNode): HighlightResult[];
  registerLanguage(language: string, grammar: Grammar): void;
}

let initialization: Promise<PrismHighlighter> | undefined;

function escapeSource(source: string): string {
  return source.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function elementLanguage(element: Element): string {
  for (let current: Element | null = element; current; current = current.parentElement) {
    const language = /\blang(?:uage)?-([\w-]+)\b/i.exec(current.getAttribute("class") ?? "");
    if (language) return language[1].toLowerCase();
  }
  return "none";
}

function createHighlighter(prism: typeof Prism): PrismHighlighter {
  const highlight: PrismHighlighter["highlight"] = (source, language) => {
    const normalized = language.trim().toLowerCase();
    const fallback = { html: escapeSource(source), language: normalized };
    const grammar = Object.hasOwn(prism.languages, normalized) ? prism.languages[normalized] : undefined;
    if (!grammar || typeof grammar !== "object") return { ...fallback, status: "skipped" };
    try {
      return { html: prism.highlight(source, grammar, normalized), language: normalized, status: "highlighted" };
    } catch (error) {
      return { ...fallback, status: "error", error };
    }
  };

  const highlightElement: PrismHighlighter["highlightElement"] = (element, language) => {
    const source = element.textContent ?? "";
    const result = highlight(source, language ?? elementLanguage(element));
    if (result.status === "highlighted") {
      element.innerHTML = result.html;
      element.classList.add("wm-prism");
    } else {
      element.textContent = source;
      element.classList.remove("wm-prism");
    }
    return result;
  };

  return {
    highlight,
    highlightElement,
    highlightAll(root) {
      const elements = Array.from(root.querySelectorAll<Element>("code"));
      if ("matches" in root && typeof root.matches === "function" && root.matches("code")) {
        elements.unshift(root as Element);
      }
      return elements.map(element => highlightElement(element));
    },
    registerLanguage(language, grammar) {
      const normalized = language.trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9_-]*$/.test(normalized) ||
          ["constructor", "prototype", "__proto__"].includes(normalized)) {
        throw new TypeError("Use a non-reserved language identifier containing letters, digits, hyphens or underscores.");
      }
      Object.defineProperty(prism.languages, normalized, {
        value: grammar, configurable: true, enumerable: true, writable: true,
      });
    },
  };
}

async function initialize(): Promise<PrismHighlighter> {
  // Upstream schedules document-wide highlighting unless manual mode precedes its evaluation.
  if (typeof window !== "undefined") {
    const host = window as unknown as { Prism?: { manual?: boolean } };
    if (host.Prism) host.Prism.manual = true;
    else host.Prism = { manual: true };
  }

  const { default: prism } = await import("prismjs");
  prism.manual = true;
  // The default distribution includes markup, CSS, clike and JavaScript.
  await import("prismjs/components/prism-typescript.js");
  await import("prismjs/components/prism-jsx.js");
  await import("prismjs/components/prism-tsx.js");
  await import("prismjs/components/prism-bash.js");
  await import("prismjs/components/prism-json.js");
  await import("prismjs/components/prism-yaml.js");
  return createHighlighter(prism);
}

/**
 * Load the local Prism peer and common grammars explicitly. Concurrent calls share
 * initialization; a failed load can be retried. Never fetches remote grammars.
 */
export function initPrism(): Promise<PrismHighlighter> {
  initialization ??= initialize().catch(error => {
    initialization = undefined;
    throw error;
  });
  return initialization;
}
