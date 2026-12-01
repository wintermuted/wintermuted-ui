# LoadStatus

Import `LoadStatus` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Readonly `issues: {message,retry?}[]`, optional readonly `warnings`, `loading`, required accessible `labels: {retry,loading}`, optional `retryIcon`, `loadingIcon`, `className`, `renderHelp({message,tone})`. Idle renders nothing; errors use alert, warnings status. Help receives the exact space-joined messages and `"error"`/`"warning"` tone while the same message is announced visually hidden. Each supplied retry runs once per activation; retries disable during loading. Loading without errors gets its own status, even with warnings; loading errors retain their message without a second loading announcement. Clicks/keydown do not activate surrounding disclosures.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/8dec848d654d5b216ad55cd2dddb12777174a261/packages/ui-react/src/components/LoadStatus.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#loadstatus) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/button.css";
import "@wintermuted/ui-theme/styles/components/load-status.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.10.1`, source `8dec848d654d5b216ad55cd2dddb12777174a261`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
