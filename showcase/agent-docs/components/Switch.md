# Switch

Import `Switch` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Native checkbox with `role="switch"`, input ref and checkbox state/form semantics. Optional visible `label` inside the toggle; otherwise provide FieldGroup or an accessible name. Native attributes, checked/defaultChecked and event handlers forward to the input; `className` composes on the input. Uses existing toggle CSS.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Platform requirements and recovery](../supported-platforms.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/cd0d4c72ec247f15327778b60670533d80457606/packages/ui-react/src/components/Switch.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#switch) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/toggle.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.
