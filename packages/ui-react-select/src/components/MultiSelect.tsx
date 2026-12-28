import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ComponentType, CSSProperties, RefCallback } from "react";
import ReactSelect, { components as defaultComponents, mergeStyles } from "react-select";
import type { GroupBase, Props, StylesConfig } from "react-select";
import type { CSSObjectWithLabel, MenuListProps } from "react-select";

/** Props for {@link MultiSelect}: the react-select props, with `isMulti` defaulting to `true`. */
export type MultiSelectProps<
  Option = unknown,
  IsMulti extends boolean = true,
  Group extends GroupBase<Option> = GroupBase<Option>,
> = Props<Option, IsMulti, Group>;

/**
 * Returns react-select styles that use the Wintermuted theme tokens.
 *
 * Inline values are CSS variables so open menus follow a theme change immediately.
 */
function themeStyles<
  Option,
  IsMulti extends boolean,
  Group extends GroupBase<Option>,
>(): StylesConfig<Option, IsMulti, Group> {
  const muted = (base: CSSObjectWithLabel) => ({ ...base, color: "var(--wm-color-text-muted)" });
  return {
    control: (base, state) => ({
      ...base,
      backgroundColor: "var(--wm-color-bg)",
      color: "var(--wm-color-text)",
      borderColor: state.isFocused ? "var(--wm-color-accent)" : "var(--wm-color-border-strong)",
      borderRadius: "var(--wm-radius-xs)",
      boxShadow: state.isFocused ? "0 0 0 2px var(--wm-color-accent-border)" : "none",
      ":hover": { borderColor: "var(--wm-color-accent)" },
    }),
    menu: (base) => ({
      ...base,
      backgroundColor: "var(--wm-color-surface-solid)",
      color: "var(--wm-color-text)",
      border: "1px solid var(--wm-color-border)",
    }),
    menuPortal: (base) => ({ ...base, color: "var(--wm-color-text)" }),
    groupHeading: muted,
    noOptionsMessage: muted,
    loadingMessage: muted,
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected
        ? "var(--wm-color-accent-soft)"
        : state.isFocused
          ? "var(--wm-color-surface-strong)"
          : "transparent",
      color: state.isDisabled ? "var(--wm-color-text-muted)" : "var(--wm-color-text)",
      ":active": { backgroundColor: "var(--wm-color-accent-soft)" },
    }),
    singleValue: (base) => ({ ...base, color: "var(--wm-color-text)" }),
    input: (base) => ({ ...base, color: "var(--wm-color-text)" }),
    placeholder: muted,
    multiValue: (base) => ({ ...base, backgroundColor: "var(--wm-color-surface-strong)" }),
    multiValueLabel: (base) => ({ ...base, color: "var(--wm-color-text)" }),
    multiValueRemove: (base) => ({
      ...base,
      color: "var(--wm-color-text-secondary)",
      ":hover": { backgroundColor: "var(--wm-color-danger-soft)", color: "var(--wm-color-danger)" },
    }),
  };
}

// Hides the menu status from sight but not from screen readers.
const visuallyHidden: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};

/**
 * Wraps a react-select menu list so that a menu showing only the no-options or loading message
 * is not exposed as a list box, and reports the messages that react-select doesn't announce.
 *
 * react-select 5 gives the menu list `role="listbox"` even when it holds only that message, and a
 * list box with no options fails axe's `aria-required-children` rule (JedWatson/react-select#6093).
 * react-select passes the menu list an array of groups and options when there are options, and a
 * single message element otherwise. The message stays in the menu as plain text. Menus with
 * options keep their list box semantics.
 *
 * react-select's live region announces search results, including a search with no matches, but
 * says nothing while options load or when there are no options at all. In those two cases the
 * wrapper passes the message's rendered text to `announce`, and passes an empty string otherwise
 * and when the menu closes.
 *
 * @param MenuList - The menu list to render: the consumer's custom component or react-select's.
 * @param announce - Called with the text to announce, or an empty string for none.
 * @returns A menu list component that renders `MenuList` with or without the list box role.
 */
function withMenuMessages<Option, IsMulti extends boolean, Group extends GroupBase<Option>>(
  MenuList: ComponentType<MenuListProps<Option, IsMulti, Group>>,
  announce: (message: string) => void,
) {
  return function MessageAwareMenuList(props: MenuListProps<Option, IsMulti, Group>) {
    const node = useRef<HTMLDivElement | null>(null);
    const hasOptions = Array.isArray(props.children);
    const unannounced =
      !hasOptions && (props.selectProps.isLoading || !props.selectProps.options.length);
    useEffect(() => announce(unannounced ? (node.current?.textContent ?? "") : ""));
    useEffect(() => () => announce(""), []);
    return (
      <MenuList
        {...props}
        // react-select types innerRef as any Ref, but always passes its own callback.
        innerRef={(element) => {
          node.current = element;
          (props.innerRef as RefCallback<HTMLDivElement>)(element);
        }}
        innerProps={
          hasOptions
            ? props.innerProps
            : { ...props.innerProps, role: undefined, "aria-multiselectable": undefined }
        }
      />
    );
  };
}

/**
 * Lets the user search and pick options in a themed react-select control, allowing several
 * selections unless `isMulti` is `false`.
 *
 * The `id` prop sets the input's id when `inputId` is not given. Custom `styles` are merged
 * over the theme styles. A menu that shows only the no-options or loading message is not exposed
 * as a list box; a custom `components.MenuList` is still used. A visually hidden status after the
 * control announces the loading message, and the no-options message when there are no options;
 * react-select announces search results itself. Like react-select's own live region, the status
 * follows the `aria-live` prop.
 */
export function MultiSelect<
  Option = unknown,
  IsMulti extends boolean = true,
  Group extends GroupBase<Option> = GroupBase<Option>,
>({
  styles: overrides,
  isMulti,
  id,
  className,
  components,
  ...props
}: MultiSelectProps<Option, IsMulti, Group>) {
  const generated = useId();
  const [message, setMessage] = useState("");
  const menuList = components?.MenuList ?? defaultComponents.MenuList;
  const MenuList = useMemo(
    () => withMenuMessages<Option, IsMulti, Group>(menuList, setMessage),
    [menuList],
  );
  return (
    <>
      <ReactSelect<Option, IsMulti, Group>
        instanceId={generated}
        {...props}
        inputId={props.inputId ?? id}
        className={["wm-search-select", className].filter(Boolean).join(" ")}
        isMulti={isMulti === undefined ? (true as IsMulti) : isMulti}
        styles={mergeStyles(themeStyles<Option, IsMulti, Group>(), overrides)}
        components={{ ...components, MenuList }}
      />
      <span role="status" aria-live={props["aria-live"]} style={visuallyHidden}>
        {message}
      </span>
    </>
  );
}
