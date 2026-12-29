# ActionDisclosure

Import `ActionDisclosure` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

Required `title` and children; optional `headingLevel` 2-6 (default 3), `headingId`, `defaultExpanded` (default true), `onCollapse()`, decorative `indicator`, `className`, `classNames: {header?,heading?,action?}`. Stable unique panel IDs; keyboard heading button toggles mounted hidden children. Optional `action: {label,icon?,buttonRef?,onClick}` is a sibling Button, never nested in the trigger. Collapse callback runs before scheduling hiding; the action schedules expansion then calls its callback. Post-render focus and domain cleanup belong to the host.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/7173a3279e5651e9626c74b3eddfd2923d96fba6/packages/ui-react/src/components/ActionDisclosure.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#actiondisclosure) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.

### Generated modular CSS

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/button.css";
import "@wintermuted/ui-theme/styles/components/action-disclosure.css";
```
Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.

[Import planning and compositions](../css-imports.md) explains optional base styles and caller-supplied children. The simpler safe alternative is to load `@wintermuted/ui-theme/index.css` once instead.

> Release snapshot: `showcase@0.13.0`, source `7173a3279e5651e9626c74b3eddfd2923d96fba6`. Package versions and registry checksums are recorded in [documentation identity](../documentation.json). Storybook is not archived here; use pinned source links instead of assuming a live Storybook example matches this release.
