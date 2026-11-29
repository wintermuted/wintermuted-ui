# PageHeader

Import `PageHeader` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required string `title` rendered as h1; optional `eyebrow`, `description`, decorative `icon`, `action`, and additive `classNames` slots (root, eyebrow, title, action). Uses canonical view-header styling; applications own heading hierarchy.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/ca381f0ea3bfa9bfdddae294ac6f55a56c403a52/packages/ui-react/src/components/PageHeader.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#pageheader) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

> Release snapshot: `showcase@0.7.0`, source `ca381f0ea3bfa9bfdddae294ac6f55a56c403a52`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
