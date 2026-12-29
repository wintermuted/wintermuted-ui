# FieldGroup

Import `FieldGroup` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required `label` and one control element; optional `htmlFor`, `hint`, `error`, `hintId`, `errorId`, `labelMode` (control by default). Control mode associates a native label with the input. Group mode renders a noninteractive label and merges its ID into the child's aria-labelledby; use for RadioGroup, not label-for on a fieldset. Hint and error render independently and simultaneously; both rendered IDs merge with existing aria-describedby. Omitted IDs are generated. Errors set aria-invalid; otherwise the control's value is preserved. Custom controls must forward the supplied ID/ARIA props. Error content can supply alert semantics; no live region is imposed.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/7173a3279e5651e9626c74b3eddfd2923d96fba6/packages/ui-react/src/components/FieldGroup.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#fieldgroup) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/field.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.13.0`, source `7173a3279e5651e9626c74b3eddfd2923d96fba6`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
