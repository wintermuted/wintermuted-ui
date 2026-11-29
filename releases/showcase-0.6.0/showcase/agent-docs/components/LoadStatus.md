# LoadStatus

Import `LoadStatus` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Readonly `issues: {message,retry?}[]`, optional readonly `warnings`, `loading`, required accessible `labels: {retry,loading}`, optional `retryIcon`, `loadingIcon`, `className`, `renderHelp({message,tone})`. Idle renders nothing; errors use alert, warnings status. Help receives the exact space-joined messages and `"error"`/`"warning"` tone while the same message is announced visually hidden. Each supplied retry runs once per activation; retries disable during loading. Loading without errors gets its own status, even with warnings; loading errors retain their message without a second loading announcement. Clicks/keydown do not activate surrounding disclosures.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/75541df0644e48afad2107c62630a21a61dbdc9b/packages/ui-react/src/components/LoadStatus.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#loadstatus) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

> Release snapshot: `showcase@0.6.0`, source `75541df0644e48afad2107c62630a21a61dbdc9b`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
