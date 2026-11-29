# RankedBarList

Import `RankedBarList` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Supplied ordered `items: {id,label,value,valueLabel,color?}[]`, accessible `label`, optional `heading`, `empty`, `maximum`, and `minimumWidthPercent` (default 0). Stable unique IDs required. Widths clamp to 100%; zero maximum gives zero widths. Nonfinite/negative scales or values and minimum widths outside 0-100 throw. Callers rank and format data.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/ca381f0ea3bfa9bfdddae294ac6f55a56c403a52/packages/ui-react/src/components/RankedBarList.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#rankedbarlist) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

> Release snapshot: `showcase@0.7.0`, source `ca381f0ea3bfa9bfdddae294ac6f55a56c403a52`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
