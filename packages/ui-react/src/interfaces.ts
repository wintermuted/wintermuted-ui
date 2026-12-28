import type * as React from "react";
import type { ThemePreference, ResolvedTheme } from "./theme.js";

/**
 * The color scheme of a status component, from the theme's status colors.
 *
 * - `neutral`: no particular status.
 * - `info`, `success`, `warning` and `danger`: the matching status color.
 */
export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

/**
 * A polymorphic component created by `primitive`, which renders `Default` unless its `as` prop
 * names another element or component.
 */
export interface Primitive<Default extends React.ElementType> {
  /** Renders the default element, or the element in `as`, with that element's props and ref. */
  (props: { as?: Default } & React.ComponentPropsWithRef<Default>): React.ReactElement | null;
  /** Renders the element or component in `as`, with its props and ref. */
  <T extends React.ElementType>(
    props: { as: T } & Omit<React.ComponentPropsWithRef<T>, "as">,
  ): React.ReactElement | null;
}

/** Props for `Button`. Other props go to the native `button`. */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * The button's visual style. Defaults to `primary`.
   *
   * @default "primary"
   */
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success" | "warning" | "link";
  /** The button's size. `sm` is the compact size; leave it out for the regular size. */
  size?: "sm";
  /** An icon shown before the button's content and hidden from screen readers. */
  icon?: React.ReactNode;
}

/** Props for `RefreshAction`. Other props go to its {@link ButtonProps | Button}. */
export interface RefreshActionProps extends Omit<ButtonProps, "children" | "onClick" | "type"> {
  /** Whether the data is loading. The button is disabled and busy while it is. */
  loading: boolean;
  /** Whether the last load failed. The button then shows the retry label. */
  error: boolean;
  /** Called when the user presses the button. */
  onRefresh: React.MouseEventHandler<HTMLButtonElement>;
  /** The button's content while idle, while loading, and after an error. */
  labels: { idle: React.ReactNode; loading: React.ReactNode; retry: React.ReactNode };
}

/** A failed load shown by `LoadStatus`. */
export interface LoadIssue {
  /** The error message to show and announce. */
  message: string;
  /** Called when the user presses retry. Leave it out when the load can't be retried. */
  retry?: () => void;
}

/** The message and tone that `LoadStatus` passes to its `renderHelp` prop. */
export interface LoadStatusHelp {
  /** The error and warning messages as one message, composed by `formatMessage`. */
  message: string;
  /** `error` when there is at least one issue, and `warning` when there are only warnings. */
  tone: "error" | "warning";
}

/** Props for `LoadStatus`. */
export interface LoadStatusProps {
  /** The failed loads to show. Errors take precedence over warnings and the loading indicator. */
  issues: readonly LoadIssue[];
  /** Warning messages to show. Defaults to none. */
  warnings?: readonly string[];
  /** Whether data is loading. Defaults to `false`. Retry is disabled while loading. */
  loading?: boolean;
  /** The accessible names of the retry button and the loading indicator. */
  labels: { retry: string; loading: string };
  /**
   * Returns the one message that is shown, announced and passed to `renderHelp`, composed from the
   * error messages and the warnings, each in order. Called only when there is at least one of
   * them. Defaults to joining them with spaces, which suits languages that separate sentences
   * with spaces; return a message from your catalog to compose them another way.
   */
  formatMessage?: (errors: readonly string[], warnings: readonly string[]) => string;
  /**
   * Renders visible help for the messages, such as a tooltip. When it is given, the message text
   * is only announced to screen readers.
   */
  renderHelp?: (help: LoadStatusHelp) => React.ReactNode;
  /** The retry button's content. Defaults to the retry label. */
  retryIcon?: React.ReactNode;
  /** The loading indicator's content. Defaults to the loading label. */
  loadingIcon?: React.ReactNode;
  /** Extra class names for the root element. */
  className?: string;
}

/** The action button shown beside an `ActionDisclosure` heading. */
export interface ActionDisclosureAction {
  /** The button's accessible name and tooltip, also shown as its text when there is no icon. */
  label: string;
  /** An icon shown instead of the label text. */
  icon?: React.ReactNode;
  /** A ref to the action's `button` element. */
  buttonRef?: React.Ref<HTMLButtonElement>;
  /** Called when the user presses the button, after the section expands. */
  onClick: () => void;
}

/** Props for `ActionDisclosure`. */
export interface ActionDisclosureProps {
  /** The heading text, shown in the button that toggles the section. */
  title: React.ReactNode;
  /** The section's content, shown while it is expanded. */
  children: React.ReactNode;
  /** The heading's level, from `h2` to `h6`. Defaults to `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The `id` of the heading element, for example to label the section from elsewhere. */
  headingId?: string;
  /** Whether the section starts expanded. Defaults to `true`. */
  defaultExpanded?: boolean;
  /** Called when the user collapses the section, before it collapses. */
  onCollapse?: () => void;
  /** The expand indicator shown before the title. Defaults to a triangle. */
  indicator?: React.ReactNode;
  /** An action button shown beside the heading. Leave it out for no action. */
  action?: ActionDisclosureAction;
  /** Extra class names for the root element. */
  className?: string;
  /** Extra class names for the header, the heading and the action button. */
  classNames?: { header?: string; heading?: string; action?: string };
}

/** Props for `Badge`. Other props go to the `span`. */
export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The badge's color. Defaults to `neutral`. */
  tone?: Tone;
}
/** Props for `CodePreview`. Other props go to the root `div`. */
export interface CodePreviewProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The live example, shown above the code. */
  children: React.ReactNode;
  /** The example's source code, shown below it, such as a highlighted `pre` block. */
  code: React.ReactNode;
}
/** Props for `Alert`. Other props go to the `div`. */
export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The alert's color. Defaults to `info`. */
  tone?: Tone;
}
/** Props for `Spinner`. Other props go to the root `span`. */
export interface SpinnerProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The text announced to screen readers. Defaults to `Loading`. */
  label?: string;
}
/** Props for `Skeleton`. */
export interface SkeletonProps {
  /** The placeholder's `id`. */
  id?: string;
  /** Extra class names for the placeholder. */
  className?: string;
  /** Extra inline styles. `width` and `height` here are replaced by the props of the same name. */
  style?: React.CSSProperties;
  /** The placeholder's native tooltip. */
  title?: string;
  /** The placeholder's width, as a CSS width. */
  width: NonNullable<React.CSSProperties["width"]>;
  /** The placeholder's height, as a CSS height. */
  height: NonNullable<React.CSSProperties["height"]>;
  /** The placeholder's shape. Defaults to `rectangle`. */
  shape?: "rectangle" | "circle";
  /** Whether the placeholder shimmers. Defaults to `true`. */
  animated?: boolean;
}
/** Props for `ProgressBar`. Other props go to the `progress` element. */
export interface ProgressBarProps extends React.ProgressHTMLAttributes<HTMLProgressElement> {
  /** The amount of work done, clamped between `0` and `max`. Defaults to `0`. Must be finite. */
  value?: number;
  /** The amount of work in total. Defaults to `100`. Must be positive and finite. */
  max?: number;
  /** The accessible name of the progress bar. Defaults to `aria-label`. */
  label?: string;
}
/** Props for `Table`. Other props go to the `table`. */
export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  /**
   * Whether the table scrolls sideways in a focusable region when it is too wide. Defaults to
   * `false`. The region is named by `regionLabel`.
   */
  responsive?: boolean;
  /**
   * The accessible name of the scrolling region when `responsive` is set. Defaults to
   * `aria-label`, or `Scrollable table` when that is left out too.
   */
  regionLabel?: string;
}

/** The props that `FieldGroup` reads from and sets on its child control. */
export interface ControlProps extends React.AriaAttributes {
  /** The control's `id`. */
  id?: string;
  /**
   * The `id` of the focusable input inside a composite control, such as a select adapter, when it
   * differs from the control's root. `FieldGroup` points its label at it.
   */
  inputId?: string;
}
/** Props for `Textarea`, the native `textarea` attributes. */
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}
/** Props for `Checkbox`, the native checkbox `input` attributes. */
export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {}
/** Props for `Switch`. Other props go to the checkbox `input`. */
export interface SwitchProps extends Omit<CheckboxProps, "role"> {
  /** The text shown beside the switch. Leave it out to label the switch another way. */
  label?: React.ReactNode;
}
/** Props for `Slider`, the native range `input` attributes. */
export interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {}
/** An option in a `RadioGroup`. Other props go to the option's radio `input`. */
export interface RadioOption extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "name" | "checked" | "defaultChecked" | "value" | "children"
> {
  /** The option's value. It must be unique in the group. */
  value: string;
  /** The text shown beside the radio button. */
  label: React.ReactNode;
}
/** Props for `RadioGroup`. Other props go to the `fieldset`. */
export interface RadioGroupProps extends Omit<
  React.FieldsetHTMLAttributes<HTMLFieldSetElement>,
  "children" | "defaultValue"
> {
  /** The `name` shared by the radio inputs, used when the form is submitted. */
  name: string;
  /** The options, in the order shown. */
  options: readonly RadioOption[];
  /** The group's legend. Leave it out to label the group another way. */
  label?: React.ReactNode;
  /** The selected value. When it is given, the selection is controlled. */
  value?: string;
  /** The value selected at first when `value` is left out. */
  defaultValue?: string;
  /** Whether an option must be selected before the form is submitted. */
  required?: boolean;
  /** Called when the user selects an option, with its value and the change event. */
  onValueChange?: (value: string, event: React.ChangeEvent<HTMLInputElement>) => void;
}
/** Props for `FieldGroup`. Other props go to the root `div`. */
export interface FieldGroupProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The label shown above the control. */
  label: React.ReactNode;
  /**
   * The `id` of the control the label is for. Defaults to the child's `inputId` or `id`, or a
   * generated ID.
   */
  htmlFor?: string;
  /** Help text shown under the control. */
  hint?: React.ReactNode;
  /** An error message shown under the control. While it is set, the control is marked invalid. */
  error?: React.ReactNode;
  /** The `id` of the hint element. Defaults to a generated ID. */
  hintId?: string;
  /** The `id` of the error element. Defaults to a generated ID. */
  errorId?: string;
  /**
   * How the label names the control. Defaults to `control`.
   *
   * - `control`: a `label` element for the control.
   * - `group`: a plain element that names the control with `aria-labelledby`, for groups such as
   *   radio buttons.
   *
   * @default "control"
   */
  labelMode?: "control" | "group";
  /** The single form control the group labels and describes. */
  children: React.ReactElement;
}
/** Props for `Accordion`. Other props go to the `details` element. */
export interface AccordionProps extends Omit<
  React.DetailsHTMLAttributes<HTMLDetailsElement>,
  "title"
> {
  /** The text in the always-visible summary that toggles the content. */
  title: React.ReactNode;
}

/** A tab and its panel in `Tabs`. */
export interface TabItem {
  /** The tab's identifier, unique among the tabs. */
  id: string;
  /** The text shown on the tab. */
  label: React.ReactNode;
  /** The panel content shown while the tab is selected. */
  content: React.ReactNode;
  /** Whether the tab can't be selected. */
  disabled?: boolean;
}
/** Props for `Tabs`. Other props go to the root `div`. */
export interface TabsProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "defaultValue" | "onChange"
> {
  /** The tabs, in the order shown. */
  items: TabItem[];
  /** The `id` of the selected tab. When it is given, the selection is controlled. */
  value?: string;
  /**
   * The `id` of the tab selected at first when `value` is left out. Defaults to the first enabled
   * tab.
   */
  defaultValue?: string;
  /** Called when the user selects a tab, with its `id`. */
  onValueChange?: (id: string) => void;
  /** The accessible name of the tab list. */
  label: string;
}

/** An item in a `Menu`. */
export interface MenuItem {
  /** The item's identifier, unique in the menu. */
  id: string;
  /** The text shown for the item. */
  label: React.ReactNode;
  /** The URL to go to. When it is given and the item is enabled, the item is a link. */
  href?: string;
  /** Whether the item can't be picked. It stays visible, but the arrow keys skip it. */
  disabled?: boolean;
  /** Called when the user picks the item, after the menu closes. */
  onSelect?: (event: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
}
/** Props for `Menu`. Other props go to the root `div`. */
export interface MenuProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The content of the button that opens the menu. When it is a string, it also names the menu. */
  label: React.ReactNode;
  /**
   * The accessible name of the open menu. Defaults to `label` when it is a string, otherwise to
   * `Actions`.
   */
  menuLabel?: string;
  /** The menu items, in the order shown. */
  items: MenuItem[];
}
/** Props for `Tooltip`. */
export interface TooltipProps {
  /** The tooltip's text. */
  text: string;
  /** The single element the tooltip describes. It must accept `aria-describedby`. */
  children: React.ReactElement;
  /** Where the tooltip appears relative to its element. Defaults to `above`. */
  placement?: "above" | "right";
}
/**
 * Why a `Popover` opened or closed.
 *
 * - `trigger`: the user pressed the trigger button.
 * - `escape`: the user pressed Escape.
 * - `outside`: the user pressed the pointer outside the panel and trigger.
 * - `focus-out`: focus moved outside the panel and trigger.
 * - `ancestor`: the browser closed the panel because a popover or dialog containing it closed.
 */
export type PopoverChangeReason = "trigger" | "escape" | "outside" | "focus-out" | "ancestor";
/** The props a custom `Popover` trigger must spread onto a native `button`. */
export interface PopoverTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** The ref the popover uses to anchor the panel. It must reach the native `button`. */
  ref: React.Ref<HTMLButtonElement>;
}
/** Props for `Popover`. */
export interface PopoverProps {
  /** The accessible name of the panel, also used as the trigger's content when it has none. */
  label: string;
  /** The panel's content. */
  children: React.ReactNode;
  /** Whether the panel is open. When it is given, the open state is controlled. */
  open?: boolean;
  /** Whether the panel starts open when `open` is left out. Defaults to `false`. */
  defaultOpen?: boolean;
  /**
   * Called when the panel should open or close, with the new state and the reason. Required when
   * `open` is given.
   */
  onOpenChange?: (open: boolean, reason: PopoverChangeReason) => void;
  /**
   * The side of the trigger the panel prefers. Defaults to `below`. The panel flips to the other
   * side when it doesn't fit and the other side has more room.
   */
  placement?: "above" | "below";
  /**
   * Which edge of the trigger the panel lines up with, following the text direction. Defaults to
   * `start`.
   */
  align?: "start" | "end";
  /**
   * The element in the panel that gets focus when it opens. Defaults to the panel itself. It must
   * be a visible, enabled, focusable element in the panel.
   */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  /** A ref to the trigger's `button` element. */
  triggerRef?: React.Ref<HTMLButtonElement>;
  /** Props for the trigger button. Its `onClick` runs first and can prevent the toggle. */
  triggerProps?: Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "aria-expanded" | "aria-controls" | "aria-haspopup" | "type"
  >;
  /**
   * Renders a custom trigger from the props it must spread onto a native `button`. Defaults to a
   * `Button`.
   */
  trigger?: (props: PopoverTriggerProps) => React.ReactElement;
  /** Props for the panel element. Its `className` is added to the panel's classes. */
  panelProps?: Omit<
    React.HTMLAttributes<HTMLDivElement>,
    "children" | "role" | "tabIndex" | "popover"
  >;
}
/** Props for `Dialog`. Other props go to the native `dialog`. */
export interface DialogProps extends Omit<
  React.DialogHTMLAttributes<HTMLDialogElement>,
  "open" | "onClose" | "title"
> {
  /** Whether the dialog is open. */
  open: boolean;
  /** Called when the user asks to close the dialog, such as with Escape or the close button. */
  onClose: () => void;
  /** The dialog's title, shown in its header and used as its accessible name. */
  title: React.ReactNode;
  /**
   * The `id` of the title heading. Defaults to a generated unique ID.
   *
   * @default Generated unique heading ID
   */
  titleId?: string;
  /**
   * The action shown at the end of the header. Defaults to an accessible Close button that calls
   * `onClose`. Pass `null` for no action.
   *
   * @default Accessible Close button wired to onClose
   */
  closeAction?: React.ReactNode;
  /**
   * The text and accessible name of the default close button. Defaults to `Close`, which is
   * announced as `Close dialog`. Ignored when `closeAction` is given.
   */
  closeLabel?: string;
  /** Native attributes for the existing body slot; className is additive. */
  bodyProps?: Omit<React.HTMLAttributes<HTMLDivElement>, "children">;
}

/** Props for `Drawer`. Other props are the same as {@link DialogProps}. */
export interface DrawerProps extends Omit<DialogProps, "closeAction" | "bodyProps"> {
  /** The text of the default close button. */
  closeLabel: string;
  /**
   * The side the drawer opens from, following the text direction. Defaults to `end`.
   *
   * @default "end"
   */
  placement?: "start" | "end";
  /** Named visible action wired to onClose; otherwise closeLabel renders a Button. */
  closeAction?: React.ReactElement;
  /** Additive body attributes; Drawer owns the named keyboard-scrollable region. */
  bodyProps?: Omit<
    React.HTMLAttributes<HTMLDivElement>,
    "children" | "role" | "tabIndex" | "aria-label" | "aria-labelledby"
  >;
}

/** The theme state that `ThemeProvider` provides and `useTheme` returns. */
export interface ThemeContextValue {
  /** The user's chosen theme preference. */
  preference: ThemePreference;
  /**
   * Saves a new preference to `localStorage` and applies it to the page. Throws a `TypeError` for
   * a value that isn't a valid preference.
   */
  setPreference: (preference: ThemePreference) => void;
  /** The theme applied to the page, with `system` resolved to `light` or `dark`. */
  resolvedTheme: ResolvedTheme;
}
/** Props for `ThemeProvider`. */
export interface ThemeProviderProps {
  /** The part of the app that can read the theme. */
  children: React.ReactNode;
  /** The `localStorage` key that stores the preference. Defaults to `wintermuted:theme`. */
  storageKey?: string;
}
/** Props for `ThemeSelect`. Other props go to the `select`. */
export interface ThemeSelectProps extends Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  "value" | "defaultValue" | "onChange"
> {
  /** The label shown above the dropdown. Defaults to `Appearance`. */
  label?: string;
  /** The names of the options. Each one left out defaults to `System`, `Light` or `Dark`. */
  optionLabels?: Partial<Record<ThemePreference, string>>;
}

/** An option in a `ToggleGroup`. `Value` is the type of the option values. */
export interface ToggleOption<Value extends string = string> {
  /** The value picked by this option. */
  value: Value;
  /** The text shown on the option's button. */
  label: React.ReactNode;
  /** An icon shown before the label. */
  icon?: React.ReactNode;
  /** A CSS color shown as a swatch before the label. */
  swatchColor?: string;
  /** The button's native tooltip. */
  title?: string;
  /** Whether the option can't be picked. */
  disabled?: boolean;
}

/** Props for `ToggleGroup`. `Value` is the type of the option values. */
export interface ToggleGroupProps<Value extends string = string> {
  /** The options, in the order shown. */
  options: readonly ToggleOption<Value>[];
  /** The picked value. */
  value: Value;
  /** Called when the user presses an option, with its value, even if it is already picked. */
  onChange: (value: Value) => void;
  /** The accessible name of the group. */
  label: string;
  /** Whether every option is disabled. Defaults to `false`. */
  disabled?: boolean;
  /** The direction the buttons are laid out in. Defaults to `horizontal`. */
  orientation?: "horizontal" | "vertical";
  /** The group's visual style. Defaults to `segmented`. */
  appearance?: "segmented" | "outline" | "swatches";
  /** Whether the group fills the width of its container. Defaults to `false`. */
  fullWidth?: boolean;
  /** Extra class names for the group. */
  className?: string;
}

/** An option in a `FacetFilter`. `Value` is the type of the option values. */
export interface FacetOption<Value extends string = string> {
  /** The value the option filters by. */
  value: Value;
  /** The text shown beside the checkbox. */
  label: string;
  /** The number of results with this value, shown beside the label. */
  count: number;
  /** Whether the checkbox can't be changed. */
  disabled?: boolean;
  /** Whether the option is shown only after the user asks for more options. */
  hidden?: boolean;
}

/** Props for `FacetFilter`. `Value` is the type of the option values. */
export interface FacetFilterProps<Value extends string = string> {
  /** The facet's name, shown as the heading and used as the group's accessible name. */
  label: string;
  /** The options, in the order shown. */
  options: readonly FacetOption<Value>[];
  /** The checked values. */
  selected: readonly Value[];
  /** Called when the user checks or unchecks an option, with the new list of checked values. */
  onChange: (selected: Value[]) => void;
  /** Whether the facet has options to show. When it is `false`, `emptyLabel` is shown instead. */
  available: boolean;
  /** The text shown when the facet has no options. */
  emptyLabel: string;
  /**
   * The reset option shown first: its label, its result count, whether it is checked, and the
   * function called when the user checks it.
   */
  reset: { label: string; count: number; selected: boolean; onSelect: () => void };
  /** The text of the button that shows hidden options. */
  moreLabel: string;
  /** The text of the button that hides them again. */
  fewerLabel: string;
  /**
   * The BCP 47 locale the counts are formatted for, such as `ar-EG`. Defaults to the document's
   * `lang`, or the runtime's default locale when that is missing or invalid.
   */
  locale?: string;
}

/** Props for `SortableTableHeader`. `Key` is the type of the column keys. */
export interface SortableTableHeaderProps<Key extends string = string> {
  /** The key of the column, passed to the callbacks. */
  column: Key;
  /** The column's name, shown on the sort button. */
  label: string;
  /** Whether the table is sorted by this column. */
  active: boolean;
  /** The sort direction, used while the column is active. */
  direction: "asc" | "desc";
  /** Called when the user presses the column name, with the column's key. */
  onSort: (column: Key) => void;
  /** Called when the user presses the direction button, with the column's key. */
  onDirection: (column: Key) => void;
  /** The accessible name of the direction button. */
  directionLabel: string;
  /** The content of the direction button, such as an arrow icon. */
  directionIcon: React.ReactNode;
}

/** Props for `StatCard`. */
export interface StatCardProps {
  /** The name of the statistic. */
  label: React.ReactNode;
  /** The statistic's value, shown large. Leave it out to show only the label and children. */
  value?: React.ReactNode;
  /** Extra content shown at the bottom of the card. */
  children?: React.ReactNode;
  /** The card's accent color. Defaults to `neutral`. */
  tone?: Tone;
  /** The card's layout. Defaults to `default`, with the label under the value. */
  variant?: "default" | "compact";
  /** Extra class names for the card. */
  className?: string;
}

/** An item in a `RankedBarList`. */
export interface RankedBarItem {
  /** The item's identifier, unique in the list. */
  id: string;
  /** The item's name. */
  label: React.ReactNode;
  /** The number that sets the bar's length. Must be finite and not negative. */
  value: number;
  /** The value as shown to the user, such as a formatted count. */
  valueLabel: React.ReactNode;
  /**
   * A CSS color for the bar and for a chip beside the label. Defaults to the theme's bar color with
   * no chip.
   */
  color?: string;
}

/** Props for `RankedBarList`. */
export interface RankedBarListProps {
  /** The items, in the order shown. */
  items: readonly RankedBarItem[];
  /** The accessible name of the list, or of the group that shows `empty` when there are no items. */
  label: string;
  /** A heading shown above the list. */
  heading?: React.ReactNode;
  /** The content shown when there are no items. */
  empty: React.ReactNode;
  /**
   * The value at which a bar fills the track. Larger values are capped. When it is `0`, every bar
   * is empty. Must be finite and not negative.
   */
  maximum: number;
  /** The shortest bar, as a percentage of the track from `0` to `100`. Defaults to `0`. */
  minimumWidthPercent?: number;
}

/** Props for `Toast`. */
export interface ToastProps {
  /** Whether the toast is shown. */
  open: boolean;
  /** The message. */
  message: React.ReactNode;
  /** An action shown after the message, such as an undo button. */
  action?: React.ReactNode;
  /** The toast's color. Defaults to `success`. */
  tone?: "success" | "danger" | "warning" | "info";
  /** Called when the user presses the dismiss button. */
  onDismiss: () => void;
  /** The accessible name of the dismiss button. */
  dismissLabel: string;
}

/** A preset color in a `ColorPicker`. */
export interface ColorChoice {
  /** The color, as a CSS color. */
  value: string;
  /** The color's accessible name. */
  label: string;
}

/** A labeled group of preset colors in a `ColorPicker`. */
export interface ColorGroup {
  /** The group's identifier, passed to `onSelect`. */
  id: string;
  /** The group's name, shown above its swatches. */
  label: string;
  /** The preset colors, in the order shown. */
  choices: readonly ColorChoice[];
}

/** Props for `ColorPicker`. */
export interface ColorPickerProps {
  /** The current color, as a six-digit hex color such as `#1a2b3c`. */
  value: string;
  /** The groups of preset colors. */
  groups: readonly ColorGroup[];
  /** Called when the user picks a preset, with its color, its group's `id` and its index there. */
  onSelect: (value: string, group: string, index: number) => void;
  /**
   * Called with a new color when the user changes the browser's color input or applies a valid
   * hex value with Enter or by leaving the field. Hex values are normalized to lowercase.
   */
  onChange: (value: string) => void;
  /** Called after `onChange` when the user applies a valid hex value with Enter, not on blur. */
  onCommit?: (value: string) => void;
  /** The accessible name of the picker and the title of its panel. */
  label: string;
  /** The label of the browser's color input. */
  inputLabel: string;
  /** The accessible name of the hex field. */
  hexLabel: string;
  /** The error shown when the hex field doesn't hold a six-digit hex color. */
  invalidLabel: string;
  /** The `id` of the browser's color input, unique on the page. Defaults to a generated ID. */
  inputId?: string;
  /**
   * The hex field's text, for keeping an unfinished value when the picker unmounts. Must be given
   * together with `onDraftChange`. Defaults to internal state that follows `value`.
   */
  draftValue?: string;
  /** Called when the hex field's text changes. Must be given together with `draftValue`. */
  onDraftChange?: (value: string) => void;
  /** Whether the presets and inputs are disabled. Defaults to `false`. */
  disabled?: boolean;
  /** Where the panel opens relative to the swatch button. Defaults to `above`. */
  placement?: "above" | "right";
  /** Extra class names for the root element. */
  className?: string;
  /** Extra class names for the swatch button. */
  triggerClassName?: string;
}

/** Props for `NumberStepper`. */
export interface NumberStepperProps {
  /** The current value. Must be between `min` and `max`. */
  value: number;
  /** The lowest allowed value. */
  min: number;
  /** The highest allowed value. Must not be less than `min`. */
  max: number;
  /** The amount each button changes the value by. Must be positive. */
  step: number;
  /** Called with the new value when the user presses a button. */
  onChange: (value: number) => void;
  /** Whether both buttons are disabled. Defaults to `false`. */
  disabled?: boolean;
  /** The accessible name of the group. */
  label: string;
  /** The accessible name and tooltip of the decrease button. */
  decreaseLabel: string;
  /** The accessible name and tooltip of the increase button. */
  increaseLabel: string;
  /** The accessible name and tooltip of the value. */
  valueLabel: string;
  /** The content of the decrease button, such as a minus icon. */
  decreaseIcon: React.ReactNode;
  /** The content of the increase button, such as a plus icon. */
  increaseIcon: React.ReactNode;
  /** Where the tooltips appear. Defaults to `above`. */
  tooltipPlacement?: "above" | "right";
  /**
   * The BCP 47 locale the value is formatted for, such as `de-DE`. Defaults to the document's
   * `lang`, or the runtime's default locale when that is missing or invalid.
   */
  locale?: string;
}

/** A language in a `LanguageSelector`. */
export interface LanguageOption {
  /** The language's value, such as a locale code. */
  value: string;
  /** The language's name as shown to the user, usually written in that language. */
  label: string;
  /**
   * The BCP 47 language tag of `label`, such as `es`, so screen readers pronounce the name in its
   * own language and page translators leave it as written (`translate="no"`). Leave it out when
   * `label` is translated into the page's language.
   */
  lang?: string;
  /** Whether the language can't be picked. */
  disabled?: boolean;
}

/** Props for `LanguageSelector`. */
export interface LanguageSelectorProps {
  /** The languages, in the order shown. */
  options: readonly LanguageOption[];
  /** The selected language's value. */
  value: string;
  /** Called when the user picks a language, with its value. */
  onChange: (value: string) => void;
  /** The accessible name of the selector. */
  label: string;
  /**
   * How the options are shown. Defaults to `native`.
   *
   * - `native`: a native dropdown.
   * - `dropup`: a button that opens a list of options above it.
   */
  variant?: "native" | "dropup";
  /**
   * Returns the accessible name of the `dropup` button from `label` and the selected language's
   * label. Defaults to `{label}: {selected}`. Not used when the selected option has a `lang`: the
   * name is then `label` followed by the language's own name, which keeps its `lang`.
   */
  formatTriggerLabel?: (label: string, selected: string) => string;
  /** Extra class names for the root element. */
  className?: string;
}

/** Props for `PageHeader`. */
export interface PageHeaderProps {
  /** The page title, shown as a heading at `headingLevel`. */
  title: string;
  /**
   * The title's heading level, from `h1` to `h6`. Defaults to `1`. Use a lower level when the header
   * sits inside content that already has an `h1`, such as a dialog or an embedded example.
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** A short line shown above the title, such as the section name. */
  eyebrow?: string;
  /** Text shown under the title. */
  description?: React.ReactNode;
  /** An icon shown before the title. */
  icon?: React.ReactNode;
  /** An action shown at the end of the header, such as a button. */
  action?: React.ReactNode;
  /** Extra class names for the root, eyebrow, title row and action elements. */
  classNames?: Partial<Record<"root" | "eyebrow" | "title" | "action", string>>;
}

/** A page in `Breadcrumbs`. */
export interface BreadcrumbItem {
  /** The item's identifier, unique in the trail. */
  id: string;
  /** The page's name. */
  label: string;
  /** The page's URL. Leave it out for the current page, which is shown as plain text. */
  href?: string;
}

/** Props for `Breadcrumbs`. */
export interface BreadcrumbsProps {
  /** The pages, from the top level to the current page. */
  items: readonly BreadcrumbItem[];
  /** The accessible name of the navigation landmark. */
  label: string;
  /** Extra class names for the navigation landmark. */
  className?: string;
  /** Renders the link for an item with an `href`, such as a router link. Defaults to an `a`. */
  renderLink?: (item: BreadcrumbItem & { href: string }) => React.ReactNode;
}

/** Props for `Pagination`. Other props go to the `nav` element. */
export interface PaginationProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "children" | "onChange" | "aria-label"
> {
  /** The current page, from `1` to `totalPages`. Must be `1` when there are no pages. */
  currentPage: number;
  /** The number of pages. When it is `0`, nothing is shown. */
  totalPages: number;
  /** Called when the user goes to another page, with its number. */
  onPageChange: (page: number) => void;
  /** The accessible name of the navigation landmark. */
  label: string;
  /** The accessible name of the previous-page button. */
  previousLabel: string;
  /** The accessible name of the next-page button. */
  nextLabel: string;
  /** Returns the accessible name of a page button, given its page and whether it is current. */
  pageLabel: (page: number, current: boolean) => string;
  /**
   * The number of consecutive page buttons shown around the current page, from `1` to `9`.
   * Defaults to `5`. The first and last pages are shown as well.
   *
   * @default 5
   */
  windowSize?: number;
  /**
   * Whether every button is disabled. Defaults to `false`.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * The BCP 47 locale whose digits the page numbers use, such as `ar-EG`. Defaults to the
   * document's `lang`, or the runtime's default locale when that is missing or invalid.
   */
  locale?: string;
}

/** Props for `PreviewImage`. */
export interface PreviewImageProps {
  /** The image URL. When it is `null` or empty, the fallback is shown. */
  src: string | null;
  /** The image's alternative text. */
  alt: string;
  /** The accessible name of the fallback. */
  fallbackLabel: string;
  /** The content shown when there is no image or it fails to load. */
  fallback: React.ReactNode;
  /** Extra class names for the image. */
  className?: string;
  /** Extra class names for the fallback. */
  fallbackClassName?: string;
  /** When the browser loads the image. Defaults to `lazy`. */
  loading?: "lazy" | "eager";
}

/** Props for `FilterPanel`. */
export interface FilterPanelProps {
  /** The filter controls, shown in the panel. */
  children: React.ReactNode;
  /** The search field, shown at the start of the toolbar. */
  search: React.ReactNode;
  /** A summary of the active filters, shown after the panel. */
  summary?: React.ReactNode;
  /**
   * The text of the toggle button, the panel's accessible name, the panel's title, the accessible
   * name of the scrim that dismisses the panel, and the close button's text.
   */
  labels: { toggle: string; panel: string; title: string; dismiss: string; close: string };
  /** An icon shown before the toggle button's text. */
  toggleIcon?: React.ReactNode;
  /** The close button's content. Defaults to the close label. */
  closeIcon?: React.ReactNode;
  /** Extra class names for the parts of the toolbar and panel. */
  classNames?: Partial<
    Record<
      | "toolbar"
      | "search"
      | "toggle"
      | "toggleLabel"
      | "scrim"
      | "controls"
      | "controlsOpen"
      | "panelHeader"
      | "close"
      | "summary",
      string
    >
  >;
}
