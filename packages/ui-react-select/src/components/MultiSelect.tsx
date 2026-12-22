import { isValidElement, useId, useMemo } from "react";
import type { ComponentType } from "react";
import ReactSelect, { components as defaultComponents, mergeStyles } from "react-select";
import type { GroupBase, Props, StylesConfig } from "react-select";
import type { MenuListProps } from "react-select";

/** Props for {@link MultiSelect}: the react-select props, with `isMulti` defaulting to `true`. */
export type MultiSelectProps<Option = unknown, IsMulti extends boolean = true,
  Group extends GroupBase<Option> = GroupBase<Option>> = Props<Option, IsMulti, Group>;

/**
 * Returns react-select styles that use the Wintermuted theme tokens.
 *
 * Inline values are CSS variables so open menus follow a theme change immediately.
 */
function themeStyles<Option, IsMulti extends boolean, Group extends GroupBase<Option>>(): StylesConfig<Option, IsMulti, Group> {
  return {
  control: (base, state) => ({ ...base,
    backgroundColor: "var(--wm-color-bg)", color: "var(--wm-color-text)",
    borderColor: state.isFocused ? "var(--wm-color-accent)" : "var(--wm-color-border-strong)",
    borderRadius: "var(--wm-radius-xs)",
    boxShadow: state.isFocused ? "0 0 0 2px var(--wm-color-accent-border)" : "none",
    ":hover": { borderColor: "var(--wm-color-accent)" },
  }),
  menu: base => ({ ...base, backgroundColor: "var(--wm-color-surface-solid)",
    color: "var(--wm-color-text)", border: "1px solid var(--wm-color-border)" }),
  menuPortal: base => ({ ...base, color: "var(--wm-color-text)" }),
  groupHeading: base => ({ ...base, color: "var(--wm-color-text-muted)" }),
  noOptionsMessage: base => ({ ...base, color: "var(--wm-color-text-muted)" }),
  loadingMessage: base => ({ ...base, color: "var(--wm-color-text-muted)" }),
  option: (base, state) => ({ ...base,
    backgroundColor: state.isSelected ? "var(--wm-color-accent-soft)"
      : state.isFocused ? "var(--wm-color-surface-strong)" : "transparent",
    color: state.isDisabled ? "var(--wm-color-text-muted)" : "var(--wm-color-text)",
    ":active": { backgroundColor: "var(--wm-color-accent-soft)" },
  }),
  singleValue: base => ({ ...base, color: "var(--wm-color-text)" }),
  input: base => ({ ...base, color: "var(--wm-color-text)" }),
  placeholder: base => ({ ...base, color: "var(--wm-color-text-muted)" }),
  multiValue: base => ({ ...base, backgroundColor: "var(--wm-color-surface-strong)" }),
  multiValueLabel: base => ({ ...base, color: "var(--wm-color-text)" }),
  multiValueRemove: base => ({ ...base, color: "var(--wm-color-text-secondary)",
    ":hover": { backgroundColor: "var(--wm-color-danger-soft)", color: "var(--wm-color-danger)" } }),
  };
}

/**
 * Wraps a react-select menu list so that a menu showing only the no-options or loading message
 * is not exposed as a list box.
 *
 * react-select 5 gives the menu list `role="listbox"` even when it holds only that message, and a
 * list box with no options fails axe's `aria-required-children` rule (JedWatson/react-select#6093).
 * The message stays in the menu as plain text. Menus with options keep their list box semantics.
 *
 * @param MenuList - The menu list to render: the consumer's custom component or react-select's.
 * @returns A menu list component that renders `MenuList` with or without the list box role.
 */
function withoutEmptyListbox<Option, IsMulti extends boolean, Group extends GroupBase<Option>>(
  MenuList: ComponentType<MenuListProps<Option, IsMulti, Group>>,
) {
  return function MessageAwareMenuList(props: MenuListProps<Option, IsMulti, Group>) {
    const { NoOptionsMessage = defaultComponents.NoOptionsMessage,
      LoadingMessage = defaultComponents.LoadingMessage } = props.selectProps.components ?? {};
    const { children } = props;
    const message = isValidElement(children)
      && (children.type === NoOptionsMessage || children.type === LoadingMessage);
    if (!message) return <MenuList {...props} />;
    return <MenuList {...props}
      innerProps={{ ...props.innerProps, role: undefined, "aria-multiselectable": undefined }} />;
  };
}

/**
 * Lets the user search and pick options in a themed react-select control, allowing several
 * selections unless `isMulti` is `false`.
 *
 * The `id` prop sets the input's id when `inputId` is not given. Custom `styles` are merged
 * over the theme styles. A menu that shows only the no-options or loading message is not exposed
 * as a list box; a custom `components.MenuList` is still used.
 */
export function MultiSelect<Option = unknown, IsMulti extends boolean = true,
  Group extends GroupBase<Option> = GroupBase<Option>>({
  styles: overrides, isMulti, id, className, components, ...props
}: MultiSelectProps<Option, IsMulti, Group>) {
  const generated = useId();
  const menuList = components?.MenuList ?? defaultComponents.MenuList;
  const MenuList = useMemo(() => withoutEmptyListbox<Option, IsMulti, Group>(menuList), [menuList]);
  return <ReactSelect<Option, IsMulti, Group>
    instanceId={generated} {...props} inputId={props.inputId ?? id}
    className={["wm-search-select", className].filter(Boolean).join(" ")}
    isMulti={isMulti === undefined ? (true as IsMulti) : isMulti}
    styles={mergeStyles(themeStyles<Option, IsMulti, Group>(), overrides)}
    components={{ ...components, MenuList }}
  />;
}
