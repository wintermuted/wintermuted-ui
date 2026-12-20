# @wintermuted/ui-prism consumer guide

- Load `@wintermuted/ui-theme` and `@wintermuted/ui-prism/styles/prism.css`
  explicitly. This package never injects CSS or owns generic code-block layout.
- Install the required `prismjs` 1.29.x or 1.30.x peer for npm/ESM. Call and await
  `initPrism()`, then use `highlightElement`, `highlightAll(root)`, or `highlight`.
- Always provide a narrow root for batch highlighting. No automatic document
  scanning or DOM observers exist. Invoke again after source changes.
- Keep original source in `textContent`; do not insert untrusted source as HTML.
  Missing grammars and highlighting failures leave readable text.
- Register only trusted local grammar objects with `registerLanguage`. The
  shared Prism registry is not an isolation boundary. No remote autoload exists.
- Host `standalone/global.js` locally for classic scripts. It includes Prism and
  common grammars and exposes `WintermutedPrism.initPrism()`. Do not add a second
  Prism runtime or combine ESM and classic distributions.
- Import is SSR-safe and inert; initialization loads the vendor explicitly and
  enables its manual mode. See README for the full API and failure handling.
