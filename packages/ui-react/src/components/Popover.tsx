import { useId, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import type { PopoverChangeReason, PopoverProps, PopoverTriggerProps } from "../interfaces.js";
import { cx, useClientLayoutEffect } from "../utils.js";
import { Button } from "./Button.js";

const overlays = new WeakMap<Document, HTMLDivElement[]>();
// React 18 forwards this native attribute but does not declare it in JSX types.
const nativePopoverProps = { popover: "manual" as const };

/**
 * Shows a button that opens a non-modal panel anchored to it, using the native Popover API.
 *
 * The panel flips above or below the button to fit the viewport and repositions as the page
 * scrolls or resizes. It closes on Escape, a pointer press outside, focus leaving it, or a second
 * press of the button, and focus returns to the button after Escape or the button closes it.
 * Nested popovers and dialogs close before their parent.
 *
 * Open state is internal unless `open` is given, in which case `onOpenChange` is required. Throws
 * an `Error` when `open` is given without `onOpenChange`, when `open` and `defaultOpen` are both
 * given or the state mode changes, when the trigger isn't a native button, when the browser lacks
 * the Popover API or `ResizeObserver`, or when `initialFocusRef` doesn't point to a visible,
 * enabled, focusable element in the panel.
 */
export function Popover({
  label,
  children,
  open: controlledOpen,
  defaultOpen,
  onOpenChange,
  placement = "below",
  align = "start",
  initialFocusRef,
  triggerRef,
  triggerProps = {},
  trigger: renderTrigger,
  panelProps = {},
}: PopoverProps) {
  const id = useId();
  const [internalOpen, setInternalOpen] = useState(defaultOpen ?? false);
  const controlled = useRef(controlledOpen !== undefined);
  const open = controlledOpen ?? internalOpen;
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const latest = useRef({ onOpenChange, controlledOpen, placement, align, initialFocusRef });
  latest.current = { onOpenChange, controlledOpen, placement, align, initialFocusRef };
  const restore = useRef(false);
  const dismissal = useRef<PopoverChangeReason | null>(null);
  const reposition = useRef<(() => void) | null>(null);
  if (controlledOpen !== undefined && !onOpenChange) {
    throw new Error("Popover controlled open requires onOpenChange.");
  }
  if (
    controlled.current !== (controlledOpen !== undefined) ||
    (controlledOpen !== undefined && defaultOpen !== undefined)
  ) {
    throw new Error("Popover must keep one state mode; do not combine open and defaultOpen.");
  }
  function change(next: boolean, reason: PopoverChangeReason) {
    dismissal.current = next ? null : reason;
    restore.current = !next && (reason === "escape" || reason === "trigger");
    if (latest.current.controlledOpen === undefined) setInternalOpen(next);
    latest.current.onOpenChange?.(next, reason);
  }
  useClientLayoutEffect(() => {
    const node = panel.current;
    const anchor = trigger.current;
    if (!open || !node) return;
    if (!anchor || anchor.tagName !== "BUTTON")
      throw new Error("Popover trigger must forward its ref to a native button.");
    const doc = node.ownerDocument;
    const win = doc.defaultView!;
    if (
      typeof node.showPopover !== "function" ||
      typeof node.hidePopover !== "function" ||
      typeof win.ResizeObserver !== "function"
    ) {
      throw new Error("Popover requires native Popover API and ResizeObserver support.");
    }
    const focus = latest.current.initialFocusRef?.current;
    if (
      focus &&
      (!node.contains(focus) || focus.matches(":disabled") || focus.closest("[inert]"))
    ) {
      throw new Error("Popover initialFocusRef must reference an enabled panel descendant.");
    }
    dismissal.current = null;
    node.showPopover();
    function position() {
      const rect = anchor!.getBoundingClientRect();
      const viewport = win.visualViewport;
      const left = (viewport?.offsetLeft ?? 0) + 8;
      const top = (viewport?.offsetTop ?? 0) + 8;
      const right = left + (viewport?.width ?? win.innerWidth) - 16;
      const bottom = top + (viewport?.height ?? win.innerHeight) - 16;
      node!.style.maxWidth = `${Math.max(0, right - left)}px`;
      node!.style.maxHeight = `${Math.max(0, bottom - top)}px`;
      const height = node!.getBoundingClientRect().height;
      const above = Math.max(0, rect.top - top - 8);
      const below = Math.max(0, bottom - rect.bottom - 8);
      let side = latest.current.placement;
      if (
        height > (side === "above" ? above : below) &&
        (side === "above" ? below > above : above > below)
      ) {
        side = side === "above" ? "below" : "above";
      }
      node!.style.maxHeight = `${side === "above" ? above : below}px`;
      const size = node!.getBoundingClientRect();
      const rtl = win.getComputedStyle(anchor!).direction === "rtl";
      const end = latest.current.align === "end";
      const x = end !== rtl ? rect.right - size.width : rect.left;
      const y = side === "above" ? rect.top - size.height - 8 : rect.bottom + 8;
      node!.style.left = `${Math.min(Math.max(left, x), Math.max(left, right - size.width))}px`;
      node!.style.top = `${Math.min(Math.max(top, y), Math.max(top, bottom - size.height))}px`;
      node!.dataset.placement = side;
    }
    position();
    if (
      focus &&
      (focus.getClientRects().length === 0 || win.getComputedStyle(focus).visibility !== "visible")
    ) {
      node.hidePopover();
      throw new Error("Popover initialFocusRef must reference a visible enabled panel descendant.");
    }
    const stack = overlays.get(doc) ?? [];
    overlays.set(doc, stack);
    stack.push(node);
    reposition.current = position;
    (focus ?? node).focus({ preventScroll: true });
    if (focus && doc.activeElement !== focus) {
      stack.pop();
      reposition.current = null;
      node.hidePopover();
      throw new Error("Popover initialFocusRef must reference a focusable panel descendant.");
    }
    let resizeFrame: number | null = null;
    // Size constraints can resize the observed panel; defer writes out of delivery.
    const observer = new win.ResizeObserver(() => {
      if (resizeFrame !== null) return;
      resizeFrame = win.requestAnimationFrame(() => {
        resizeFrame = null;
        position();
      });
    });
    observer.observe(anchor);
    observer.observe(node);
    win.addEventListener("resize", position);
    doc.addEventListener("scroll", position, true);
    win.visualViewport?.addEventListener("resize", position);
    win.visualViewport?.addEventListener("scroll", position);
    const topmost = () => stack.at(-1) === node;
    // Native child popovers/dialogs own their dismissal before the parent; tooltips don't.
    const childOverlay = () =>
      Array.from(doc.querySelectorAll(":modal, :popover-open")).some(
        (other) =>
          other !== node &&
          !other.contains(node) &&
          other.getAttribute("role") !== "tooltip" &&
          !stack.some((entry) => entry === other),
      );
    const contains = (event: Event) =>
      event.composedPath().some((target) => target === node || target === anchor);
    const describedEscapes = new WeakSet<Event>();
    function describeEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const described = event.composedPath().some(
        (target) =>
          target instanceof win.HTMLElement &&
          target
            .getAttribute("aria-describedby")
            ?.split(/\s+/)
            .some((id) => doc.getElementById(id)?.getAttribute("role") === "tooltip"),
      );
      if (described) describedEscapes.add(event);
    }
    function outside(event: PointerEvent) {
      if (!event.defaultPrevented && topmost() && !childOverlay() && !contains(event))
        change(false, "outside");
    }
    function escape(event: KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        describedEscapes.has(event) ||
        !topmost() ||
        childOverlay()
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      change(false, "escape");
    }
    function focusOut(event: FocusEvent) {
      if (topmost() && !childOverlay() && !contains(event)) change(false, "focus-out");
    }
    function synchronize() {
      // Browsers hide descendant top-layer popovers when an ancestor closes.
      if (!node!.matches(":popover-open")) change(false, "ancestor");
    }
    node.addEventListener("toggle", synchronize);
    doc.addEventListener("pointerdown", outside);
    doc.addEventListener("keydown", describeEscape, true);
    doc.addEventListener("keydown", escape);
    doc.addEventListener("focusin", focusOut);
    return () => {
      const index = stack.indexOf(node);
      if (index >= 0) stack.splice(index, 1);
      observer.disconnect();
      if (resizeFrame !== null) win.cancelAnimationFrame(resizeFrame);
      reposition.current = null;
      win.removeEventListener("resize", position);
      doc.removeEventListener("scroll", position, true);
      win.visualViewport?.removeEventListener("resize", position);
      win.visualViewport?.removeEventListener("scroll", position);
      doc.removeEventListener("pointerdown", outside);
      doc.removeEventListener("keydown", describeEscape, true);
      doc.removeEventListener("keydown", escape);
      doc.removeEventListener("focusin", focusOut);
      node.removeEventListener("toggle", synchronize);
      const active = doc.activeElement;
      const shouldRestore =
        restore.current || (dismissal.current === null && node.contains(active));
      node.hidePopover();
      queueMicrotask(() => {
        if (
          !node.matches(":popover-open") &&
          shouldRestore &&
          anchor.isConnected &&
          !anchor.disabled &&
          !anchor.closest("[inert]") &&
          anchor.getClientRects().length
        ) {
          const current = doc.activeElement;
          if (current === doc.body || current === active || node.contains(current))
            anchor.focus({ preventScroll: true });
        }
        restore.current = false;
      });
    };
  }, [open]);
  useClientLayoutEffect(() => {
    if (open) reposition.current?.();
  }, [placement, align]);
  const buttonProps: PopoverTriggerProps = {
    ...triggerProps,
    type: "button",
    "aria-expanded": open,
    "aria-controls": panelProps.id ?? id,
    ref: (node) => {
      trigger.current = node;
      if (typeof triggerRef === "function") return triggerRef(node);
      if (triggerRef) (triggerRef as MutableRefObject<HTMLButtonElement | null>).current = node;
    },
    onClick: (event) => {
      triggerProps.onClick?.(event);
      if (!event.defaultPrevented) change(!open, "trigger");
    },
    children: triggerProps.children ?? label,
  };
  return (
    <div className="wm-popover-anchor">
      {renderTrigger ? renderTrigger(buttonProps) : <Button variant="secondary" {...buttonProps} />}
      <div
        {...panelProps}
        {...nativePopoverProps}
        id={panelProps.id ?? id}
        ref={panel}
        role="group"
        tabIndex={-1}
        aria-label={panelProps["aria-label"] ?? label}
        className={cx("wm-popover", panelProps.className)}
      >
        {children}
      </div>
    </div>
  );
}
