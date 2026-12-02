# FilterPanel

Import `FilterPanel` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required search node, children and `labels: {toggle,panel,title,dismiss,close}`; optional summary, decorative toggle/close icons and additive class slots. Responsive non-modal disclosure: inline above 48rem; collapsed controls are CSS-hidden below. Inputs stay mounted; close, scrim and Escape within focused disclosure content restore toggle focus. Handled Escape is respected and consumed when dismissing, so a containing Dialog stays open. Instances dismiss independently. Long mobile panels use document scrolling, not an internal clipping scroller, so child popups can extend outside the panel. No focus trap, initial focus move or scroll lock; use Dialog for modality.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/7173a3279e5651e9626c74b3eddfd2923d96fba6/packages/ui-react/src/components/FilterPanel.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#filterpanel) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/button.css";
import "@wintermuted/ui-theme/styles/components/view-header.css";
import "@wintermuted/ui-theme/styles/components/filter-panel.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.13.0`, source `7173a3279e5651e9626c74b3eddfd2923d96fba6`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
