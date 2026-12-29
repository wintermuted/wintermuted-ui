# Dialog

Import `Dialog` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required controlled `open`, `onClose()` and `title`. Optional `titleId` sets the actual h3 heading ID and dialog `aria-labelledby`; otherwise generated. Optional `closeAction` replaces the default Close button; supply an accessible action wired to the controlled close callback (`null` omits it). Header/body retain theme-owned `.wm-dialog-header`/`.wm-dialog-body` classes for scoped adapter styling. Uses native `dialog.showModal()` for top-layer modality and Escape, plus explicit Tab/Shift+Tab wrapping. Focus returns to the opener on close/unmount. Nested dialogs own their cancel/close requests independently: dismissing the child leaves its parent open and restores the child opener. Caller must set open=false in onClose. Native dialog-capable browsers required; no silent non-modal fallback.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/7173a3279e5651e9626c74b3eddfd2923d96fba6/packages/ui-react/src/components/Dialog.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#dialog) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/button.css";
import "@wintermuted/ui-theme/styles/components/dialog.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.13.0`, source `7173a3279e5651e9626c74b3eddfd2923d96fba6`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
