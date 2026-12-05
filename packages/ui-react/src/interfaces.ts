import type * as React from "react";
import type { ThemePreference, ResolvedTheme } from "./theme.js";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export interface Primitive<Default extends React.ElementType> {
  (props: { as?: Default } & React.ComponentPropsWithRef<Default>): React.ReactElement | null;
  <T extends React.ElementType>(
    props: { as: T } & Omit<React.ComponentPropsWithRef<T>, "as">
  ): React.ReactElement | null;
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** @default "primary" */
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success" | "warning" | "link";
  size?: "sm";
  icon?: React.ReactNode;
}

export interface RefreshActionProps extends Omit<ButtonProps, "children" | "onClick" | "type"> {
  loading: boolean;
  error: boolean;
  onRefresh: React.MouseEventHandler<HTMLButtonElement>;
  labels: { idle: React.ReactNode; loading: React.ReactNode; retry: React.ReactNode };
}

export interface LoadIssue {
  message: string;
  retry?: () => void;
}

export interface LoadStatusHelp {
  message: string;
  tone: "error" | "warning";
}

export interface LoadStatusProps {
  issues: readonly LoadIssue[];
  warnings?: readonly string[];
  loading?: boolean;
  labels: { retry: string; loading: string };
  renderHelp?: (help: LoadStatusHelp) => React.ReactNode;
  retryIcon?: React.ReactNode;
  loadingIcon?: React.ReactNode;
  className?: string;
}

export interface ActionDisclosureAction {
  label: string;
  icon?: React.ReactNode;
  buttonRef?: React.Ref<HTMLButtonElement>;
  onClick: () => void;
}

export interface ActionDisclosureProps {
  title: React.ReactNode;
  children: React.ReactNode;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  headingId?: string;
  defaultExpanded?: boolean;
  onCollapse?: () => void;
  indicator?: React.ReactNode;
  action?: ActionDisclosureAction;
  className?: string;
  classNames?: { header?: string; heading?: string; action?: string };
}

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> { tone?: Tone }
export interface CodePreviewProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  children: React.ReactNode;
  code: React.ReactNode;
}
export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> { tone?: Tone }
export interface SpinnerProps extends React.HTMLAttributes<HTMLSpanElement> { label?: string }
export interface SkeletonProps {
  id?: string;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  width: NonNullable<React.CSSProperties["width"]>;
  height: NonNullable<React.CSSProperties["height"]>;
  shape?: "rectangle" | "circle";
  animated?: boolean;
}
export interface ProgressBarProps extends React.ProgressHTMLAttributes<HTMLProgressElement> {
  value?: number; max?: number; label?: string;
}
export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> { responsive?: boolean }

export interface ControlProps extends React.AriaAttributes { id?: string; inputId?: string }
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}
export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {}
export interface SwitchProps extends Omit<CheckboxProps, "role"> {
  label?: React.ReactNode;
}
export interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {}
export interface RadioOption extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "name" | "checked" | "defaultChecked" | "value" | "children"> {
  value: string;
  label: React.ReactNode;
}
export interface RadioGroupProps extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, "children" | "defaultValue"> {
  name: string;
  options: readonly RadioOption[];
  label?: React.ReactNode;
  value?: string;
  defaultValue?: string;
  required?: boolean;
  onValueChange?: (value: string, event: React.ChangeEvent<HTMLInputElement>) => void;
}
export interface FieldGroupProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  label: React.ReactNode; htmlFor?: string; hint?: React.ReactNode; error?: React.ReactNode;
  hintId?: string; errorId?: string;
  /** @default "control" */
  labelMode?: "control" | "group";
  children: React.ReactElement;
}
export interface AccordionProps extends Omit<React.DetailsHTMLAttributes<HTMLDetailsElement>, "title"> {
  title: React.ReactNode;
}

export interface TabItem { id: string; label: React.ReactNode; content: React.ReactNode; disabled?: boolean }
export interface TabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  items: TabItem[]; value?: string; defaultValue?: string;
  onValueChange?: (id: string) => void; label: string;
}

export interface MenuItem {
  id: string; label: React.ReactNode; href?: string; disabled?: boolean;
  onSelect?: (event: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
}
export interface MenuProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  label: React.ReactNode; items: MenuItem[];
}
export interface TooltipProps { text: string; children: React.ReactElement; placement?: "above" | "right" }
export type PopoverChangeReason = "trigger" | "escape" | "outside" | "focus-out" | "ancestor";
export interface PopoverTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  ref: React.Ref<HTMLButtonElement>;
}
export interface PopoverProps {
  label: string;
  children: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: PopoverChangeReason) => void;
  placement?: "above" | "below";
  align?: "start" | "end";
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  triggerRef?: React.Ref<HTMLButtonElement>;
  triggerProps?: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-expanded" | "aria-controls" | "aria-haspopup" | "type">;
  trigger?: (props: PopoverTriggerProps) => React.ReactElement;
  panelProps?: Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "role" | "tabIndex" | "popover">;
}
export interface DialogProps extends Omit<React.DialogHTMLAttributes<HTMLDialogElement>, "open" | "onClose" | "title"> {
  open: boolean; onClose: () => void; title: React.ReactNode;
  /** @default Generated unique heading ID */
  titleId?: string;
  /** @default Accessible Close button wired to onClose */
  closeAction?: React.ReactNode;
  /** Native attributes for the existing body slot; className is additive. */
  bodyProps?: Omit<React.HTMLAttributes<HTMLDivElement>, "children">;
}

export interface DrawerProps extends Omit<DialogProps, "closeAction" | "bodyProps"> {
  closeLabel: string;
  /** @default "end" */
  placement?: "start" | "end";
  /** Named visible action wired to onClose; otherwise closeLabel renders a Button. */
  closeAction?: React.ReactElement;
  /** Additive body attributes; Drawer owns the named keyboard-scrollable region. */
  bodyProps?: Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "role" | "tabIndex" | "aria-label" | "aria-labelledby">;
}

export interface ThemeContextValue {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  resolvedTheme: ResolvedTheme;
}
export interface ThemeProviderProps { children: React.ReactNode; storageKey?: string }
export interface ThemeSelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "value" | "defaultValue" | "onChange"> {
  label?: string;
}

export interface ToggleOption<Value extends string = string> {
  value: Value;
  label: React.ReactNode;
  icon?: React.ReactNode;
  swatchColor?: string;
  title?: string;
  disabled?: boolean;
}

export interface ToggleGroupProps<Value extends string = string> {
  options: readonly ToggleOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  label: string;
  disabled?: boolean;
  orientation?: "horizontal" | "vertical";
  appearance?: "segmented" | "outline" | "swatches";
  fullWidth?: boolean;
  className?: string;
}

export interface FacetOption<Value extends string = string> {
  value: Value;
  label: string;
  count: number;
  disabled?: boolean;
  hidden?: boolean;
}

export interface FacetFilterProps<Value extends string = string> {
  label: string;
  options: readonly FacetOption<Value>[];
  selected: readonly Value[];
  onChange: (selected: Value[]) => void;
  available: boolean;
  emptyLabel: string;
  reset: { label: string; count: number; selected: boolean; onSelect: () => void };
  moreLabel: string;
  fewerLabel: string;
}

export interface SortableTableHeaderProps<Key extends string = string> {
  column: Key;
  label: string;
  active: boolean;
  direction: "asc" | "desc";
  onSort: (column: Key) => void;
  onDirection: (column: Key) => void;
  directionLabel: string;
  directionIcon: React.ReactNode;
}

export interface StatCardProps {
  label: React.ReactNode;
  value?: React.ReactNode;
  children?: React.ReactNode;
  tone?: Tone;
  variant?: "default" | "compact";
  className?: string;
}

export interface RankedBarItem {
  id: string;
  label: React.ReactNode;
  value: number;
  valueLabel: React.ReactNode;
  color?: string;
}

export interface RankedBarListProps {
  items: readonly RankedBarItem[];
  label: string;
  heading?: React.ReactNode;
  empty: React.ReactNode;
  maximum: number;
  minimumWidthPercent?: number;
}

export interface ToastProps {
  open: boolean;
  message: React.ReactNode;
  action?: React.ReactNode;
  tone?: "success" | "danger" | "warning" | "info";
  onDismiss: () => void;
  dismissLabel: string;
}

export interface ColorChoice {
  value: string;
  label: string;
}

export interface ColorGroup {
  id: string;
  label: string;
  choices: readonly ColorChoice[];
}

export interface ColorPickerProps {
  value: string;
  groups: readonly ColorGroup[];
  onSelect: (value: string, group: string, index: number) => void;
  onChange: (value: string) => void;
  onCommit?: (value: string) => void;
  label: string;
  inputLabel: string;
  hexLabel: string;
  invalidLabel: string;
  inputId?: string;
  draftValue?: string;
  onDraftChange?: (value: string) => void;
  disabled?: boolean;
  placement?: "above" | "right";
  className?: string;
  triggerClassName?: string;
}

export interface NumberStepperProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  label: string;
  decreaseLabel: string;
  increaseLabel: string;
  valueLabel: string;
  decreaseIcon: React.ReactNode;
  increaseIcon: React.ReactNode;
  tooltipPlacement?: "above" | "right";
}

export interface LanguageOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface LanguageSelectorProps {
  options: readonly LanguageOption[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  variant?: "native" | "dropup";
  className?: string;
}

export interface PageHeaderProps {
  title: string;
  eyebrow?: string;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  classNames?: Partial<Record<"root" | "eyebrow" | "title" | "action", string>>;
}

export interface BreadcrumbItem {
  id: string;
  label: string;
  href?: string;
}

export interface BreadcrumbsProps {
  items: readonly BreadcrumbItem[];
  label: string;
  className?: string;
  renderLink?: (item: BreadcrumbItem & { href: string }) => React.ReactNode;
}

export interface PaginationProps extends Omit<React.HTMLAttributes<HTMLElement>, "children" | "onChange" | "aria-label"> {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  label: string;
  previousLabel: string;
  nextLabel: string;
  pageLabel: (page: number, current: boolean) => string;
  /** @default 5 */
  windowSize?: number;
  /** @default false */
  disabled?: boolean;
}

export interface PreviewImageProps {
  src: string | null;
  alt: string;
  fallbackLabel: string;
  fallback: React.ReactNode;
  className?: string;
  fallbackClassName?: string;
  loading?: "lazy" | "eager";
}

export interface FilterPanelProps {
  children: React.ReactNode;
  search: React.ReactNode;
  summary?: React.ReactNode;
  labels: { toggle: string; panel: string; title: string; dismiss: string; close: string };
  toggleIcon?: React.ReactNode;
  closeIcon?: React.ReactNode;
  classNames?: Partial<Record<
    "toolbar" | "search" | "toggle" | "toggleLabel" | "scrim" | "controls" |
    "controlsOpen" | "panelHeader" | "close" | "summary", string
  >>;
}
