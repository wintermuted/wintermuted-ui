# ColorPicker

Import `ColorPicker` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Controlled six-digit hex `value`, labeled `groups`/choices, `onSelect(value,groupId,index)`, `onChange(value)`, optional Enter-only `onCommit(value)`. Required `label`, `inputLabel`, `hexLabel`, `invalidLabel`; optional unique `inputId`, `disabled`, `placement` (above/right), `className`, `triggerClassName`. Supply `draftValue` and `onDraftChange` together to retain unfinished drafts across unmounts. Invalid drafts stay visible with an associated error; valid blur normalizes without firing `onCommit`. Escape, outside click and swatch selection close the popup.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Platform requirements and recovery](../supported-platforms.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/f41fbd9af3349936bc32409474ce6fe9dcf63441/packages/ui-react/src/components/ColorPicker.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#colorpicker) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/color-picker.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.
