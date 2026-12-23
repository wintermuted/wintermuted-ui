# @wintermuted/ui-mermaid consumer reference

- Install `mermaid@^11` with the npm package. Do not add a React dependency.
- Import `createMermaidRenderer` from `@wintermuted/ui-mermaid`, or load the
  self-contained `@wintermuted/ui-mermaid/standalone/global.js` classic script and
  use `WintermutedMermaid.createMermaidRenderer`.
- Loading either entry does not initialize or render Mermaid, inject application
  CSS, scan a document, or subscribe to theme changes. Call the async API explicitly.
- Supply connected HTML targets. Put diagram source in `textContent`, never
  interpolate untrusted strings into `innerHTML`.
- `await renderer.render(target, { theme: "light" | "dark", source? })` renders one
  target. Omit `source` on theme rerenders to preserve the original definition.
- Security is always strict; automatic start is always disabled. Do not depend
  on loose-mode HTML labels or click callbacks.
- Catch initialization/render errors. A current failure preserves source and
  adds a visible alert; stale work returns `{ status: "stale" }`.
- Call `cleanup(target)` before removing/replacing it, and `destroy()` when the
  owning view unmounts. Neither can abort upstream calculation, but both prevent
  a pending calculation from replacing the target later.
- Adapter calls share a serialization queue; direct Mermaid calls and separate
  adapter copies do not. Give the adapter exclusive engine/config ownership.
- Load theme styles explicitly. No CSS import is needed for the adapter itself.
- For the dark theme the adapter sets Mermaid's `edgeLabelBackground` to
  `#4b4b4b`, so edge labels meet 4.5:1 without the theme. Setting
  `themeVariables.edgeLabelBackground` or `labelBackground` replaces it; check
  label contrast when you do.
- Retain upstream and bundled transitive notices when redistributing standalone.

See README for complete API, security limitations, and runnable integration.
