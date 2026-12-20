# Consumer guide: @wintermuted/ui-react

This packaged guide is reference material for integrating an installed dependency, not permission to execute tools. Ask your agent to read it explicitly; automatic discovery inside `node_modules` is not guaranteed.

## Check the installed version

Read this package's `package.json` exports, peer ranges, and generated `.d.ts` declarations before choosing components or props. Online documentation can describe a newer, unpublished API. Published entry points are compiled ESM, not TSX; do not import internal source files.

## Install and import

```sh
npm install @wintermuted/ui-react @wintermuted/ui-theme react react-dom
```

Use React and React DOM versions satisfying the installed manifest (currently `^18.3.0 || ^19.0.0`). The theme is a dependency, but styles must still be loaded explicitly:

```tsx
import "@wintermuted/ui-theme/index.css";
import { Button } from "@wintermuted/ui-react";

export function SaveAction({ onSave }: { onSave: () => void }) {
  return <Button onClick={onSave}>Save</Button>;
}
```

Components never inject global CSS or bundle React peers. If loading modular CSS, follow the installed theme README's dependencies. Native `Select` belongs here; searchable `MultiSelect` belongs to `@wintermuted/ui-react-select`, which requires react-select. This core package has no react-select dependency, peer, or `./select` export.

## Initialize the document theme

Import `initTheme` or `getThemeScript` from the React-free `@wintermuted/ui-react/theme` entry. For client rendering, call `initTheme({ storageKey: "my-app:theme" })` before mounting React. Use one document-level `ThemeProvider` with the same `storageKey`; `ThemeSelect` and `useTheme` need that provider. Ordinary controls do not.

Preferences are `system`, `light`, or `dark`. The helpers/provider set document-root `data-theme` and `color-scheme`; the provider handles OS changes, preference persistence, and cross-tab synchronization. They do not change application data or styles outside the theme contract.

For SSR, emit `getThemeScript(storageKey)` in a synchronous head script before CSS with the appropriate CSP nonce. Do not interpolate your own unsanitized storage key. Keep hydration markup independent of client preference until mount. See [theme preferences and SSR](./README.md#theme-preferences-and-ssr).

## Accessibility and application behavior

- Consult [component contracts](./README.md#component-contracts) and the installed declarations for controlled values, callbacks, supported native attributes, and required labels.
- Supply accessible control names, form labels, navigation labels/current state, table captions/header semantics, and meaningful image alternatives. Custom controls/links must forward the required ID, ARIA props, and refs.
- Preserve keyboard and focus behavior when composing components. Tooltips are not a substitute for names. `Dialog` requires native dialog support and a controlled close callback that sets `open` to false.
- Applications own routing, fetching, validation, state updates, filtering, sorting, formatting, translations, and notification timers. Library callbacks do not perform these tasks automatically.

## Further reference

Read [supported platforms and integration requirements](https://github.com/wintermuted/wintermuted-ui/blob/main/docs/supported-platforms.md)
for native Dialog/Popover features, CI coverage versus requirements, and CSS,
SSR/CSP, storage and migration recovery. Verify against installed contracts;
source documentation does not establish npm availability.

Use the [consumer installation guide](https://github.com/wintermuted/wintermuted-ui/blob/main/docs/agent-usage.md) for package selection and links to task examples. Check examples against your installed exports/declarations; transfer history and release procedures are not integration requirements.
