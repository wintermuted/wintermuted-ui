# ToggleGroup

Import `ToggleGroup` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Controlled `value`, `onChange(value)` and typed `options` with labels, icons, swatches and disabled flags. `appearance`: segmented (default), outline, swatches (separated buttons with round color chips); `orientation`: horizontal or vertical; optional `fullWidth`. Uses canonical toggle-group CSS.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Platform requirements and recovery](../supported-platforms.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/21d409a39d302f772da259d4bb8b5b3a7d0608cb/packages/ui-react/src/components/ToggleGroup.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#togglegroup) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/toggle-group.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.
