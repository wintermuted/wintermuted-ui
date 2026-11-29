# ColorPicker

Import `ColorPicker` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Controlled six-digit hex `value`, labeled `groups`/choices, `onSelect(value,groupId,index)`, `onChange(value)`, optional Enter-only `onCommit(value)`. Required `label`, `inputLabel`, `hexLabel`, `invalidLabel`; optional unique `inputId`, `disabled`, `placement` (above/right), `className`, `triggerClassName`. Supply `draftValue` and `onDraftChange` together to retain unfinished drafts across unmounts. Invalid drafts stay visible with an associated error; valid blur normalizes without firing `onCommit`. Escape, outside click and swatch selection close the popup.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/537aeb4cc62ebde8bd24db27c506a0cc87ac1fea/packages/ui-react/src/components/ColorPicker.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#colorpicker) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.
