# Slider

Import `Slider` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Native range input and input ref; controlled value/onChange or uncontrolled defaultValue, native min/max/step, disabled, name/form and keyboard behavior. Defaults follow the browser (0-100, midpoint); callbacks receive native events and numeric value is available as event.currentTarget.valueAsNumber. Existing slider CSS's filled track follows the actual native value on input, rerender and uncancelled form reset. Supply FieldGroup or a native label/ARIA name; display formatted values separately.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/bc586a6984dfd0bb569af98d662d0475a49d4598/packages/ui-react/src/components/Slider.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#slider) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/slider.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.10.2`, source `bc586a6984dfd0bb569af98d662d0475a49d4598`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
