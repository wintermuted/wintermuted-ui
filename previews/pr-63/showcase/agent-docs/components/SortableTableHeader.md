# SortableTableHeader

Import `SortableTableHeader` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Renders a `th` with `scope="col"` and `aria-sort`; do not nest it in another header. Supply `column`, `label`, `active`, `direction`, independent `onSort(column)`/`onDirection(column)`, `directionLabel` and decorative `directionIcon`. Callers sort the rows.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/8b38b37071cf4d2e5b8a8c4cc7027fc8d37c1956/packages/ui-react/src/components/SortableTableHeader.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#sortabletableheader) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.
