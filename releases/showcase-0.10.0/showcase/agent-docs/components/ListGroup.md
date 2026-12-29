# ListGroup

Import `ListGroup` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Semantic ul/li/nav; `as` supports other elements or router links without a router dependency. Label navigation regions and use `aria-current="page"` on active links. Compose grid/flex layout in your application.

Related exports in this contract: [ListItem](./ListItem.md), [Nav](./Nav.md).

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/be0b2cf44df393ca3e8e104f0abb75440e977cec/packages/ui-react/src/components/ListGroup.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#listgroup) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/list-group.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.10.0`, source `be0b2cf44df393ca3e8e104f0abb75440e977cec`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
