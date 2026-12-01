# RankedBarList

Import `RankedBarList` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Supplied ordered `items: {id,label,value,valueLabel,color?}[]`, accessible `label`, optional `heading`, `empty`, `maximum`, and `minimumWidthPercent` (default 0). Stable unique IDs required. Widths clamp to 100%; zero maximum gives zero widths. Nonfinite/negative scales or values and minimum widths outside 0-100 throw. Callers rank and format data.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/8dec848d654d5b216ad55cd2dddb12777174a261/packages/ui-react/src/components/RankedBarList.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#rankedbarlist) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/ranked-bar-list.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.10.1`, source `8dec848d654d5b216ad55cd2dddb12777174a261`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
