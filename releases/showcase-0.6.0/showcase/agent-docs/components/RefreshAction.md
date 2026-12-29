# RefreshAction

Import `RefreshAction` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required `loading`, `error`, `onRefresh(event)` and `labels: {idle,loading,retry}` accepting React nodes. Loading takes precedence and disables interaction; caller `disabled` is preserved. Composes Button with native props, styling, icons and forwarded ref; always `type="button"` and `aria-busy` reflects loading.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/75541df0644e48afad2107c62630a21a61dbdc9b/packages/ui-react/src/components/RefreshAction.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#refreshaction) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

> Release snapshot: `showcase@0.6.0`, source `75541df0644e48afad2107c62630a21a61dbdc9b`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
