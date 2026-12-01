# RadioGroup

Import `RadioGroup` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Native fieldset with role=radiogroup and fieldset ref; required name and readonly options with unique string value and React-node label. Options accept native radio attributes including id, disabled, required, form and callbacks, except type/name/checked/defaultChecked. Optional visible legend via label, or use FieldGroup labelMode=group/ARIA name. Controlled value or uncontrolled defaultValue, onValueChange(value,event), and native bubbling fieldset onChange; native exclusivity, arrow-key behavior, required validation and form reset. Fieldset disabled disables all radios; option disabled disables one. Group descriptions/errors propagate to each radio, merging option descriptions. Applications must use a distinct name for unrelated groups in the same form.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/bc586a6984dfd0bb569af98d662d0475a49d4598/packages/ui-react/src/components/RadioGroup.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#radiogroup) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/field.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.10.2`, source `bc586a6984dfd0bb569af98d662d0475a49d4598`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
