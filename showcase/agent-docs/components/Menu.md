# Menu

Import `Menu` from `@wintermuted/ui-react`. Load `@wintermuted/ui-theme/index.css` explicitly; React components do not inject CSS.

## Contract

`label` trigger; `items: {id,label,onSelect?,href?,disabled?}[]`. Arrow Up/Down, Home/End, Escape and Tab; closes on selection, outside click or focus leaving. For router navigation use `onSelect` or compose ordinary links in Nav.

## References

- [React usage and examples](../react.md)
- [CSS and modular imports](../theme.md)
- [Theme preferences and SSR](../theming.md)
- [Canonical implementation](https://github.com/wintermuted/wintermuted-ui/blob/2a308eb9f16445d4e457d7af575c88705d913c74/packages/ui-react/src/components/Menu.tsx)

## Selection and dependencies

[Catalog entry](../component-catalog.md#menu) lists required props, modular CSS, accessibility obligations, alternatives, and Storybook examples.
