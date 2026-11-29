# PreviewImage

Import `PreviewImage` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required nullable `src`, `alt`, `fallbackLabel` and fallback node. Missing/empty URLs or load failure render a labeled image-role fallback; a changed source retries, an unchanged failed source stays failed. Optional `className`, `fallbackClassName`, `loading` (lazy default/eager). Gallery defaults size image and fallback consistently; applications own image URLs and sizing overrides.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/2b9d46a00fd1657c79811b559a131f8584b30849/packages/ui-react/src/components/PreviewImage.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#previewimage) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.
