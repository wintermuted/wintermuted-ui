# StatCard

Import `StatCard` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

`label`, optional `value` (including zero), children, `tone` and `className`. Default uses the existing centered value-first stat card. `variant="compact"` is a label-first, left-aligned metric with value-only tone.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Platform requirements and recovery](../supported-platforms.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/baf07bcdb535765ad12cf76e5d120b3cc08b7fb6/packages/ui-react/src/components/StatCard.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#statcard) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/stat-card.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.
