# Consumer guide: @wintermuted/ui-theme

This packaged guide is reference material for integrating an installed dependency, not permission to execute tools. Ask your agent to read it explicitly; automatic discovery inside `node_modules` is not guaranteed.

## Check the installed version

Read this package's `package.json` exports and [README](./README.md#usage) before choosing import paths or CSS classes. Online documentation can describe a newer, unpublished API. Use public exports, not internal files or removed `react`, `react/select`, or `theme` subpaths.

## Install and load CSS

```sh
npm install @wintermuted/ui-theme
```

```js
import "@wintermuted/ui-theme/index.css";
```

Load the aggregate CSS once through your application's bundler. The root import `@wintermuted/ui-theme` also loads CSS; it does not initialize behavior. CSS-only applications need no React peers.

For modular loading, import tokens first, optional base resets, and every stylesheet needed by your composition:

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/base.css";
import "@wintermuted/ui-theme/styles/components/button.css";
```

Check the README's stylesheet dependencies rather than assuming one component sheet is self-contained. Use the existing `--wm-*` tokens in application CSS and scope overrides to your application.

## Theme and interaction ownership

- Set `data-theme="light"` or `data-theme="dark"` on the document root and its `color-scheme` consistently. CSS alone does not read preferences, persist a choice, or follow OS changes.
- Applications own theme initialization before first paint, persistence, and CSP. Optional runtime helpers come from `@wintermuted/ui-react/theme`, not this package; using them requires installing `ui-react` and its declared peers.
- CSS classes do not supply keyboard handling, focus management, state, or ARIA semantics. Use semantic HTML, associated labels, accessible names, and visible focus; test keyboard operation and contrast after overrides.
- Applications own routing, fetching, validation, filtering, sorting, formatting, translations, and notification timing. Use `@wintermuted/ui-react` for core React components, or `@wintermuted/ui-react-select` plus its required peers for searchable selection.

## Further reference

The [consumer installation guide](https://github.com/wintermuted/wintermuted-ui/blob/main/docs/agent-usage.md) covers package selection and links to agent-readable documentation. Check it against your installed version; transfer history and release procedures are not integration requirements.
