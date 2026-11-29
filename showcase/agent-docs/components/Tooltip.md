# Tooltip

Import `Tooltip` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

`text` and one focusable element child that forwards ARIA props. Visible on focus/hover, Escape dismisses, descriptions are merged. Do not put interactive content in tooltips or use a tooltip as the only accessible name.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/75541df0644e48afad2107c62630a21a61dbdc9b/packages/ui-react/src/components/Tooltip.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#tooltip) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.
