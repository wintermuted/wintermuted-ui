# RefreshAction

Import `RefreshAction` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required `loading`, `error`, `onRefresh(event)` and `labels: {idle,loading,retry}` accepting React nodes. Loading takes precedence and disables interaction; caller `disabled` is preserved. Composes Button with native props, styling, icons and forwarded ref; always `type="button"` and `aria-busy` reflects loading.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/f95cdc4ae3785430bb5d4d146a110a28480a9a71/packages/ui-react/src/components/RefreshAction.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#refreshaction) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/button.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.11.0`, source `f95cdc4ae3785430bb5d4d146a110a28480a9a71`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
