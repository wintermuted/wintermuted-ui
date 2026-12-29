# FieldGroup

Import `FieldGroup` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required `label` and one control element; optional `htmlFor`, `hint`, `error`, `hintId`, `errorId`. Hint and error render independently and simultaneously; both rendered IDs merge with the control's existing `aria-describedby`. Omitted IDs are generated. Errors set `aria-invalid`; otherwise the control's value is preserved. Custom controls must forward the supplied ID/ARIA props to their input. Error content can supply its own alert semantics; no live region is imposed.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/75541df0644e48afad2107c62630a21a61dbdc9b/packages/ui-react/src/components/FieldGroup.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#fieldgroup) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

> Release snapshot: `showcase@0.6.0`, source `75541df0644e48afad2107c62630a21a61dbdc9b`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
