# Consumer guide: @wintermuted/ui-react-select

This packaged guide is reference material for integrating an installed dependency, not permission to execute tools. Ask your agent to read it explicitly; automatic discovery inside `node_modules` is not guaranteed.

## Check the installed version

Read this package's `package.json` exports, peer ranges, and generated `.d.ts` declarations before choosing props or generics. Online documentation can describe a newer, unpublished API. Import from the public root, not internal sources or the removed `@wintermuted/ui-react/select` entry.

## Install and import

```sh
npm install @wintermuted/ui-react-select @wintermuted/ui-theme react react-dom react-select
```

React and React DOM (currently `^18.3.0 || ^19.0.0`) and react-select (currently `^5.8.0`) are required peers, not bundled dependencies. Use versions satisfying the installed manifest. This adapter depends on the CSS-only theme; core `ui-react` is not required.

```tsx
import "@wintermuted/ui-theme/index.css";
import { MultiSelect } from "@wintermuted/ui-react-select";
import type { MultiSelectProps } from "@wintermuted/ui-react-select";

const options = [{ value: "engineering", label: "Engineering" }];
const props: MultiSelectProps<(typeof options)[number]> = { options };
export const departments = <MultiSelect {...props} aria-label="Departments" />;
```

CSS must be loaded explicitly; the adapter never injects it. For modular CSS, load theme tokens and `styles/components/search-select.css` (optional base resets). Use native `Select` from `@wintermuted/ui-react` instead when searchable selection is unnecessary.

## Selection, theme, and accessibility

- `MultiSelect` forwards typed react-select options, groups, values, callbacks, and custom components. It defaults to multiple selection; pass `isMulti={false}` for single selection. Read the installed declarations for the matching generic contract.
- Supply `aria-label`, `aria-labelledby`, or an associated label with `inputId`. Explicit `inputId` takes precedence over fallback `id`. Preserve keyboard handling, focus, and ARIA forwarding in custom react-select components. A custom `components.MenuList` must render react-select's `MenuList`, or spread its `innerProps` and pass its `innerRef` to the menu element, so the adapter can drop the `listbox` role while the menu shows only a "No options" or loading message, and repeat that message in its visually hidden `role="status"` region, which follows the `aria-live` prop like react-select's own live region. react-select's live region skips a loading menu and a source with no options. The status duplicates the message text, so scope test queries for it to the menu.
- Styles use `--wm-*` CSS variables, so open menus follow changes to the document theme. Consumer `styles` overrides merge over the defaults; recheck contrast and focus visibility after overrides.
- Initialize document-root `data-theme` and `color-scheme` before first paint. The adapter does not store preferences or choose a theme. Optional initialization/provider APIs come from `@wintermuted/ui-react/theme` and `@wintermuted/ui-react`; installing core React and its peers is necessary only if you choose those APIs.
- Menu portals inherit tokens from their target. For a nested scoped theme, choose a portal target inside that scope; applications own portal placement, stacking, and layout.
- Applications own options, controlled value updates, fetching, validation, filtering policy, translations, and persistence. Callbacks do not save or fetch application data automatically.

## Further reference

See the installed [MultiSelect contract](./README.md#multiselect) and the [consumer installation guide](https://github.com/wintermuted/wintermuted-ui/blob/main/docs/agent-usage.md). Check examples against your installed exports/declarations; transfer history and release procedures are not integration requirements.
