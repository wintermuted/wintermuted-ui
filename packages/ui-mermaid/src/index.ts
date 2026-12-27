import type { Mermaid, MermaidConfig } from "mermaid";

/** The color theme a diagram is rendered with, mapped to Mermaid's `default` or `dark` theme. */
export type MermaidTheme = "light" | "dark";

/** The supported Mermaid 11 API; an engine can be supplied for testing or isolation. */
export type MermaidEngine = Pick<Mermaid, "initialize" | "render"> &
  Partial<Pick<Mermaid, "startOnLoad">>;

/**
 * Mermaid 11 configuration accepted by a renderer.
 *
 * The renderer enforces `startOnLoad`, `securityLevel`, `suppressErrorRendering`, `secure`
 * and `theme` itself, so they can't be set here. Treat nested objects as immutable.
 */
export type MermaidRendererConfig = Omit<
  MermaidConfig,
  "startOnLoad" | "securityLevel" | "suppressErrorRendering" | "secure" | "theme"
>;

/** Settings for {@link createMermaidRenderer}. */
export interface MermaidRendererOptions {
  /** The theme used when a render call doesn't pass one. Defaults to `"light"`. */
  theme?: MermaidTheme;
  /** Extra Mermaid configuration. Defaults to Mermaid's own defaults. */
  config?: MermaidRendererConfig;
  /** The Mermaid engine to use. Defaults to dynamically importing the `mermaid` package. */
  engine?: MermaidEngine;
}

/** Settings for a single {@link MermaidRenderer.render} call. */
export interface MermaidRenderOptions {
  /** Omit to reuse the original text, including after a successful SVG render. */
  source?: string;
  /** The theme for this render. Defaults to the renderer's theme. */
  theme?: MermaidTheme;
}

/**
 * The outcome of a render call.
 *
 * - `rendered`: the SVG was applied to the target; `id` is the unique diagram id.
 * - `stale`: the work was superseded, cleaned up, destroyed or disconnected, and nothing was
 *   applied.
 */
export type MermaidRenderResult =
  | { status: "rendered"; id: string; svg: string }
  | { status: "stale" };

/** A lifecycle owner that renders Mermaid diagrams into the elements it is given. */
export interface MermaidRenderer {
  /** Optionally preload and initialize Mermaid. render() also initializes it. */
  initialize(): Promise<void>;
  /**
   * Renders the diagram source of a connected element and replaces its content with the SVG.
   *
   * The first call captures `target.textContent` as the source; later calls reuse it. Calls are
   * queued, because Mermaid's configuration is global. When rendering fails, the target shows
   * its source followed by an alert.
   *
   * @param target - The connected element to render into.
   * @param options - The new source and theme. Defaults to the current source and the
   *   renderer's theme.
   * @returns The render result, which is `stale` when newer work or cleanup replaced this call.
   * @throws `TypeError` if `target` is not an element.
   * @throws `Error` if the renderer was destroyed, the target is not connected, or the diagram
   *   can't be rendered.
   */
  render(target: HTMLElement, options?: MermaidRenderOptions): Promise<MermaidRenderResult>;
  /** Invalidate pending work, restore source text, and release this target. */
  cleanup(target: HTMLElement): void;
  /** Clean up all owned targets. This renderer cannot be reused afterward. */
  destroy(): void;
}

/** The source text and latest render revision of a target element. */
interface DiagramState {
  /** The diagram source restored on cleanup and used when a render passes no source. */
  source: string;
  /** The number of the latest render; older pending renders become stale. */
  revision: number;
}

/**
 * The edge-label background the adapter gives Mermaid's dark palette by default.
 *
 * Mermaid draws dark edge labels in #cccccc on #585858, which is 4.43:1. On this background the
 * same text is 5.43:1, which meets the 4.5:1 that WCAG 1.4.3 requires.
 */
const darkEdgeLabelBackground = "#4b4b4b";

/**
 * Returns the theme variables to give Mermaid for a theme.
 *
 * The dark theme gets {@link darkEdgeLabelBackground} unless the caller sets
 * `edgeLabelBackground`, or `labelBackground`, which Mermaid derives it from.
 *
 * @param theme - The theme being rendered.
 * @param variables - The caller's `themeVariables`, which are never modified.
 * @returns The caller's variables, or a copy with the dark default added.
 */
function themeVariables(
  theme: MermaidTheme,
  variables: MermaidRendererConfig["themeVariables"],
): MermaidRendererConfig["themeVariables"] {
  if (
    theme !== "dark" ||
    variables?.edgeLabelBackground !== undefined ||
    variables?.labelBackground !== undefined
  )
    return variables;
  return { ...variables, edgeLabelBackground: darkEdgeLabelBackground };
}

// Mermaid's initialize() is global to its engine, not to an individual diagram.
let queue: Promise<unknown> = Promise.resolve();
let nextRenderer = 0;
const owners = new WeakMap<HTMLElement, DiagramState>();

/** Runs an operation after every previously queued one has settled, sharing one global queue. */
function serialized<T>(operation: () => Promise<T>): Promise<T> {
  const result = queue.then(operation);
  queue = result.catch(() => undefined);
  return result;
}

/** Returns a readable message for an error thrown by Mermaid, which may not be an `Error`. */
function describeError(cause: unknown): string {
  if (cause instanceof Error) return cause.message;
  if (typeof cause === "string") return cause;
  if (cause && typeof cause === "object" && "str" in cause) return String(cause.str);
  return "Unknown Mermaid error.";
}

/**
 * Creates an independent Mermaid renderer that owns the targets it renders.
 *
 * Mermaid is not loaded until `initialize()` or `render()` is called, so this is safe to call
 * without a DOM.
 *
 * @param options - The default theme, extra configuration and engine. Defaults to the light
 *   theme and the `mermaid` package.
 */
export function createMermaidRenderer(options: MermaidRendererOptions = {}): MermaidRenderer {
  const defaultTheme = options.theme ?? "light";
  const config = { ...options.config };
  const states = new Map<HTMLElement, DiagramState>();
  const prefix = `wm-mermaid-${++nextRenderer}-${Math.random().toString(36).slice(2)}`;
  let nextDiagram = 0;
  let destroyed = false;
  let engine = options.engine;

  function assertActive(): void {
    if (destroyed) throw new Error("This Mermaid renderer was destroyed. Create a new renderer.");
  }

  async function configure(theme: MermaidTheme): Promise<MermaidEngine> {
    if (theme !== "light" && theme !== "dark") {
      throw new Error('Mermaid theme must be "light" or "dark".');
    }
    engine ??= (await import("mermaid")).default;
    engine.startOnLoad = false;
    const variables = themeVariables(theme, config.themeVariables);
    engine.initialize({
      ...config,
      ...(variables === undefined ? {} : { themeVariables: variables }),
      theme: theme === "dark" ? "dark" : "default",
      startOnLoad: false,
      securityLevel: "strict",
      suppressErrorRendering: true,
      // Do not let diagram directives relax safety or replace the caller's theme.
      secure: [
        "secure",
        "startOnLoad",
        "securityLevel",
        "suppressErrorRendering",
        "maxTextSize",
        "maxEdges",
        "theme",
        "themeVariables",
        "themeCSS",
        "fontFamily",
      ],
    });
    return engine;
  }

  async function initialize(): Promise<void> {
    assertActive();
    return serialized(async () => {
      assertActive();
      try {
        await configure(defaultTheme);
      } catch (cause) {
        throw new Error(
          `Mermaid initialization failed. Install mermaid@^11 and check the configuration. ${describeError(cause)}`,
          { cause },
        );
      }
    });
  }

  async function render(
    target: HTMLElement,
    renderOptions: MermaidRenderOptions = {},
  ): Promise<MermaidRenderResult> {
    assertActive();
    if (!target?.ownerDocument || typeof target.replaceChildren !== "function") {
      throw new TypeError("Pass a diagram HTMLElement to renderer.render().");
    }
    if (!target.isConnected) {
      throw new Error("Attach the Mermaid target to its document before rendering.");
    }
    const state = states.get(target) ?? {
      source: owners.get(target)?.source ?? target.textContent ?? "",
      revision: 0,
    };
    if (renderOptions.source !== undefined) state.source = renderOptions.source;
    const source = state.source;
    const revision = ++state.revision;
    const theme = renderOptions.theme ?? defaultTheme;
    states.set(target, state);
    owners.set(target, state);

    const current = (): boolean =>
      !destroyed &&
      states.get(target) === state &&
      owners.get(target) === state &&
      state.revision === revision &&
      target.isConnected;

    return serialized(async (): Promise<MermaidRenderResult> => {
      if (!current()) return { status: "stale" };
      let temporary: HTMLDivElement | undefined;
      try {
        if (!source.trim()) throw new Error("The diagram source is empty.");
        const upstream = await configure(theme);
        if (!current()) return { status: "stale" };
        const document = target.ownerDocument;
        if (!document.body)
          throw new Error("The target document needs a body for SVG measurement.");
        let id: string;
        do {
          id = `${prefix}-${++nextDiagram}`;
        } while (
          document.getElementById(id) ||
          document.getElementById(`d${id}`) ||
          document.getElementById(`i${id}`)
        );

        // Upstream needs a connected container for SVG measurements. Never render
        // into the target itself: that would destroy source while work is pending.
        temporary = document.createElement("div");
        temporary.setAttribute("aria-hidden", "true");
        temporary.style.cssText =
          "position:absolute;visibility:hidden;pointer-events:none;left:0;top:0";
        const width = target.getBoundingClientRect().width;
        if (width > 0) temporary.style.width = `${width}px`;
        document.body.append(temporary);
        const result = await upstream.render(id, source, temporary);
        if (!current()) return { status: "stale" };
        if (!result || typeof result.svg !== "string" || !result.svg.trim()) {
          throw new Error("Mermaid returned no SVG. Check the engine and diagram syntax.");
        }
        target.innerHTML = result.svg;
        result.bindFunctions?.(target);
        return { status: "rendered", id, svg: result.svg };
      } catch (cause) {
        if (!current()) return { status: "stale" };
        const error = new Error(
          `Mermaid diagram could not be rendered. Check the diagram syntax, mermaid@^11 installation, and configuration. ${describeError(cause)}`,
          { cause },
        );
        const message = target.ownerDocument.createElement("span");
        message.setAttribute("role", "alert");
        message.textContent = `\n${error.message}`;
        target.replaceChildren(target.ownerDocument.createTextNode(source), message);
        throw error;
      } finally {
        temporary?.remove();
      }
    });
  }

  function cleanup(target: HTMLElement): void {
    const state = states.get(target);
    if (!state) return;
    state.revision++;
    states.delete(target);
    if (owners.get(target) === state) {
      owners.delete(target);
      target.textContent = state.source;
    }
  }

  function destroy(): void {
    if (destroyed) return;
    destroyed = true;
    for (const target of states.keys()) cleanup(target);
  }

  return { initialize, render, cleanup, destroy };
}
