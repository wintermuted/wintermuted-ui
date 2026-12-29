# NumberStepper

Import `NumberStepper` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Finite `value` within finite `min`/`max`, positive finite `step`, `onChange(value)`, `disabled`, supplied group/button/value labels and decrease/increase icons. Integer and representable fractional steps retain numeric precision; decimal rounding removes ordinary arithmetic noise before clamping to both bounds. Invalid numeric contracts throw. Uses Button and Tooltip; optional `tooltipPlacement` above/right.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/ca381f0ea3bfa9bfdddae294ac6f55a56c403a52/packages/ui-react/src/components/NumberStepper.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#numberstepper) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

> Release snapshot: `showcase@0.7.0`, source `ca381f0ea3bfa9bfdddae294ac6f55a56c403a52`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
