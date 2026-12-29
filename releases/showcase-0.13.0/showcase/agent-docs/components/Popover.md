# Popover

Import `Popover` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required `label` and interactive children. Non-modal native top-layer group, no focus trap or menu/dialog role. Controlled `open` requires `onOpenChange(open,reason)`; otherwise `defaultOpen` starts uncontrolled state. Reasons: trigger, escape, outside, focus-out, ancestor. See the Popover contract below for composition, focus and placement.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/7173a3279e5651e9626c74b3eddfd2923d96fba6/packages/ui-react/src/components/Popover.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#popover) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/button.css";
import "@wintermuted/ui-theme/styles/components/popover.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.13.0`, source `7173a3279e5651e9626c74b3eddfd2923d96fba6`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
