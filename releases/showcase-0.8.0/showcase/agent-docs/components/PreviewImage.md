# PreviewImage

Import `PreviewImage` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required nullable `src`, `alt`, `fallbackLabel` and fallback node. Missing/empty URLs or load failure render a labeled image-role fallback; a changed source retries, an unchanged failed source stays failed. Optional `className`, `fallbackClassName`, `loading` (lazy default/eager). Gallery defaults size image and fallback consistently; applications own image URLs and sizing overrides.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/34bc6ceb642a78985df9a5e68fc96e8d59e28d7d/packages/ui-react/src/components/PreviewImage.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#previewimage) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/gallery.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.8.0`, source `34bc6ceb642a78985df9a5e68fc96e8d59e28d7d`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
