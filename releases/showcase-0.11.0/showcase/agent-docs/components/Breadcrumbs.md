# Breadcrumbs

Import `Breadcrumbs` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required navigation `label` and readonly `items: {id,label,href?}[]` with stable unique IDs. Native anchors by default; `renderLink(item)` receives a guaranteed href for router adaptation. The final non-link has `aria-current="page"`; custom link renderers own current-link ARIA. Optional additive `className`.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/f95cdc4ae3785430bb5d4d146a110a28480a9a71/packages/ui-react/src/components/Breadcrumbs.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#breadcrumbs) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/nav.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.11.0`, source `f95cdc4ae3785430bb5d4d146a110a28480a9a71`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
