import { builtInApps } from "./apps.js";

export { builtInApps };

/** An app the switcher lists. */
export interface SwitcherApp {
  /** Identifies the app, such as `game-of-life`. It never changes when the app is renamed. */
  readonly id: string;
  /** The app's name, which is never translated. */
  readonly name: string;
  /** The app's address, on jnyeholt.io or one of its subdomains. */
  readonly url: string;
  /** The app's icon, as a base64 SVG data URL. Without one, the app is listed by name only. */
  readonly icon?: string;
}

/** The address of the current list of live apps. */
export const appListUrl = "https://jnyeholt.io/apps.json";

const TAG = "wm-app-switcher";
const EDGE = 8;
const MIN_LIST_HEIGHT = 200;

const STYLES = `
:host {
  display: inline-block;
  position: relative;
  color: var(--wm-color-text, CanvasText);
  font-size: var(--wm-text-sm, 0.875rem);
}
:host([hidden]), [hidden] { display: none; }
button {
  box-sizing: border-box;
  min-block-size: 2.25rem;
  padding: var(--wm-space-1, 0.25rem) var(--wm-space-3, 0.75rem);
  border: 1px solid var(--wm-color-border-strong, currentColor);
  border-radius: var(--wm-radius-base, 0.375rem);
  background: var(--wm-color-surface-solid, Canvas);
  color: inherit;
  font: inherit;
  cursor: pointer;
}
button svg {
  inline-size: 0.6em;
  block-size: 0.6em;
  margin-inline-start: 0.5em;
  fill: currentColor;
}
button:focus-visible, a:focus-visible {
  outline: 2px solid var(--wm-color-accent, Highlight);
  outline-offset: 2px;
}
nav {
  box-sizing: border-box;
  position: absolute;
  z-index: 1000;
  inset-block-end: calc(100% + ${EDGE}px);
  inset-inline-start: 0;
  inline-size: max-content;
  min-inline-size: 14rem;
  max-inline-size: calc(100vw - ${2 * EDGE}px);
  padding: var(--wm-space-2, 0.5rem);
  overflow-y: auto;
  border: 1px solid var(--wm-color-border-strong, currentColor);
  border-radius: var(--wm-radius-base, 0.375rem);
  background: var(--wm-color-surface-solid, Canvas);
  text-align: start;
}
nav.below {
  inset-block: calc(100% + ${EDGE}px) auto;
}
ul { margin: 0; padding: 0; list-style: none; }
a {
  display: flex;
  align-items: center;
  gap: var(--wm-space-3, 0.75rem);
  padding: var(--wm-space-2, 0.5rem) var(--wm-space-3, 0.75rem);
  border-radius: var(--wm-radius-xs, 0.25rem);
  color: inherit;
  text-decoration: none;
}
a:hover { background: var(--wm-color-surface-strong, transparent); text-decoration: underline; }
a[aria-current] { font-weight: 700; }
.icon { flex: none; inline-size: 1.5rem; block-size: 1.5rem; object-fit: contain; }
`;

/** Returns a permitted jnyeholt.io HTTPS address, or undefined for an invalid address. */
function appUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    const ours = url.hostname === "jnyeholt.io" || url.hostname.endsWith(".jnyeholt.io");
    return url.protocol === "https:" && ours && !url.username ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Reads a published app list, such as the one at {@link appListUrl}. Leaves out an entry that has
 * no id or name, or whose address isn't an https one on jnyeholt.io, and an icon that isn't a
 * base64 SVG data URL.
 *
 * @returns The apps, or `undefined` if the value lists none.
 */
export function parseApps(value: unknown): SwitcherApp[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const apps = value.flatMap((entry: unknown): SwitcherApp[] => {
    if (typeof entry !== "object" || entry === null) return [];
    const { id, name, url: address, icon } = entry as Record<string, unknown>;
    const url = appUrl(address);
    if (typeof id !== "string" || !id || typeof name !== "string" || !name || !url) return [];
    const svg =
      typeof icon === "string" && /^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+={0,2}$/.test(icon);
    return [{ id, name, url, ...(svg ? { icon } : {}) }];
  });
  return apps.length > 0 ? apps : undefined;
}

let currentApps: readonly SwitcherApp[] = builtInApps;
let request: Promise<void> | undefined;

/** Reads the current list once per page. A failed read is tried again the next time. */
function refreshApps(): Promise<void> {
  request ??= fetch(appListUrl, { credentials: "omit", referrerPolicy: "no-referrer" })
    .then(async (response) => {
      const apps = response.ok ? parseApps(await response.json()) : undefined;
      if (!apps) throw new Error("The app list can't be used.");
      currentApps = apps;
    })
    .catch((error: unknown) => {
      console.warn(
        "App switcher could not refresh the app list; retaining the available list.",
        error,
      );
      request = undefined;
    });
  return request;
}

/**
 * Registers the `<wm-app-switcher>` element: a button that opens a list of the jnyeholt.io apps
 * above it. Does nothing if it's already registered, or outside a browser.
 *
 * Give the element a translated `label`. The list is built in, and is replaced by the one at
 * {@link appListUrl} when the button is first focused, pointed at or pressed. With the
 * `built-in-only` attribute, the element makes no request.
 */
export function defineAppSwitcher(): void {
  if (typeof customElements === "undefined" || customElements.get(TAG)) return;

  class AppSwitcher extends HTMLElement {
    /** The attributes that update the switcher's accessible name. */
    static readonly observedAttributes = ["label"];

    readonly #button = document.createElement("button");
    readonly #label = document.createElement("span");
    readonly #nav = document.createElement("nav");
    readonly #list = document.createElement("ul");
    #shown: readonly SwitcherApp[] = [];

    constructor() {
      super();
      const style = document.createElement("style");
      style.textContent = STYLES;
      this.#button.type = "button";
      this.#button.setAttribute("part", "button");
      this.#button.setAttribute("aria-expanded", "false");
      this.#button.setAttribute("aria-controls", "apps");
      const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      arrow.setAttribute("viewBox", "0 0 10 10");
      arrow.setAttribute("aria-hidden", "true");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M5 1 10 9H0z");
      arrow.append(path);
      this.#button.append(this.#label, arrow);
      this.#nav.id = "apps";
      this.#nav.hidden = true;
      this.#nav.setAttribute("part", "list");
      // Safari drops the list role from a list without markers.
      this.#list.setAttribute("role", "list");
      this.#nav.append(this.#list);
      this.attachShadow({ mode: "open" }).append(style, this.#button, this.#nav);

      this.#button.addEventListener("click", () => {
        if (this.#nav.hidden) this.#open();
        else this.#close();
      });
      this.#button.addEventListener("keydown", (event) => {
        if (event.key === " " || event.key === "Enter") event.stopPropagation();
      });
      this.#list.addEventListener("keydown", (event) => {
        if (event.key === "Enter") event.stopPropagation();
      });
      for (const type of ["pointerenter", "focus", "click"]) {
        this.#button.addEventListener(type, () => this.#refresh());
      }
      this.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || this.#nav.hidden) return;
        event.preventDefault();
        event.stopPropagation();
        this.#close();
        this.#button.focus();
      });
      this.addEventListener("focusout", (event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && next !== this) this.#close();
      });
    }

    /** Initializes the label and destinations when connected to the document. */
    connectedCallback(): void {
      this.#rename();
      this.#render();
    }

    /** Closes the list and removes listeners when disconnected. */
    disconnectedCallback(): void {
      this.#close();
    }

    /** Updates the label after an observed attribute changes. */
    attributeChangedCallback(): void {
      this.#rename();
    }

    #rename(): void {
      const label = this.getAttribute("label") || "Apps";
      this.#label.textContent = label;
      this.#nav.setAttribute("aria-label", label);
    }

    #refresh(): void {
      if (this.hasAttribute("built-in-only")) return;
      void refreshApps().then(() => {
        if (!this.isConnected) return;
        this.#render();
        if (!this.#nav.hidden) this.#place();
      });
    }

    #render(): void {
      const apps = this.hasAttribute("built-in-only") ? builtInApps : currentApps;
      if (apps === this.#shown) return;
      this.#shown = apps;
      const focused = (this.shadowRoot?.activeElement as HTMLElement | null)?.dataset.app;
      this.#list.replaceChildren(
        ...apps.map((app) => {
          const link = document.createElement("a");
          link.href = app.url;
          link.dataset.app = app.id;
          if (new URL(app.url).hostname === location.hostname) {
            link.setAttribute("aria-current", "true");
          }
          const icon = document.createElement(app.icon ? "img" : "span");
          icon.className = "icon";
          if (app.icon && icon instanceof HTMLImageElement) {
            icon.alt = "";
            icon.src = app.icon;
          }
          const name = document.createElement("span");
          name.setAttribute("translate", "no");
          name.textContent = app.name;
          link.append(icon, name);
          const item = document.createElement("li");
          item.append(link);
          return item;
        }),
      );
      if (focused === undefined) return;
      const links = [...this.#list.querySelectorAll("a")];
      (links.find((link) => link.dataset.app === focused) ?? this.#button).focus();
    }

    #open(): void {
      this.#nav.hidden = false;
      this.#button.setAttribute("aria-expanded", "true");
      this.#place();
      document.addEventListener("pointerdown", this.#closeOutside, true);
      window.addEventListener("resize", this.#place);
    }

    #close(): void {
      this.#nav.hidden = true;
      this.#button.setAttribute("aria-expanded", "false");
      document.removeEventListener("pointerdown", this.#closeOutside, true);
      window.removeEventListener("resize", this.#place);
    }

    readonly #closeOutside = (event: Event): void => {
      if (!event.composedPath().includes(this)) this.#close();
    };

    /** Keeps the list inside the window: above the button unless only the space below fits it. */
    readonly #place = (): void => {
      const button = this.#button.getBoundingClientRect();
      const above = button.top - 2 * EDGE;
      const below = window.innerHeight - button.bottom - 2 * EDGE;
      const down = above < MIN_LIST_HEIGHT && below > above;
      this.#nav.classList.toggle("below", down);
      this.#nav.style.maxHeight = `${Math.max(down ? below : above, 0)}px`;
      this.#nav.style.transform = "";
      const list = this.#nav.getBoundingClientRect();
      const right = document.documentElement.clientWidth - EDGE;
      const shift = Math.max(Math.min(0, right - list.right), EDGE - list.left);
      if (shift !== 0) this.#nav.style.transform = `translateX(${shift}px)`;
    };
  }

  customElements.define(TAG, AppSwitcher);
}
