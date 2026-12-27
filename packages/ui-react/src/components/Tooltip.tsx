import { Children, cloneElement, useEffect, useId, useRef, useState } from "react";
import type * as React from "react";
import type { TooltipProps } from "../interfaces.js";
import { cx, useClientLayoutEffect } from "../utils.js";

// React 18 forwards this native attribute but does not declare it in JSX types.
const nativePopoverProps = { popover: "manual" as const };

/**
 * Shows a text tooltip next to its child while the child is hovered or focused.
 *
 * The tooltip describes the child with `aria-describedby` while it is visible. Escape hides it
 * until the child is hovered or focused again. Where the browser supports the Popover API, the
 * tooltip opens in the top layer, so ancestors that scroll or hide overflow can't cut it off. It
 * follows the child as the page scrolls or the child changes size, and shifts, or moves to another
 * side of the child, to stay inside the viewport. It never covers the child, so when no side has
 * room for all of it, it runs past the edge of the viewport above or below the child.
 */
export function Tooltip({ text, children, placement = "above" }: TooltipProps) {
  const id = useId();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);
  const tooltip = useRef<HTMLSpanElement>(null);
  const visible = (hovered || focused) && !dismissed;
  // Only checked once the tooltip shows, which never happens during server rendering or hydration.
  const topLayer = visible && typeof HTMLElement.prototype.showPopover === "function";
  const child = Children.only(children) as React.ReactElement<React.AriaAttributes>;
  useEffect(() => {
    if (!visible) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [visible]);
  useClientLayoutEffect(() => {
    const node = tooltip.current;
    const box = anchor.current;
    if (!topLayer || !node || !box) return;
    const doc = node.ownerDocument;
    const win = doc.defaultView!;
    node.showPopover();
    function position() {
      const rect = box!.getBoundingClientRect();
      const viewport = win.visualViewport;
      const left = (viewport?.offsetLeft ?? 0) + 8;
      const top = (viewport?.offsetTop ?? 0) + 8;
      const right = left + (viewport?.width ?? win.innerWidth) - 16;
      const bottom = top + (viewport?.height ?? win.innerHeight) - 16;
      // Measured with no edges set, then placed by its top and left edges. tooltip.css keeps the
      // right placement's gap in equal inline margins.
      node!.style.inset = "auto";
      const gap = parseFloat(win.getComputedStyle(node!).marginLeft) || 0;
      const { width, height } = node!.getBoundingClientRect();
      const rtl = win.getComputedStyle(box!).direction === "rtl";
      let x = rtl ? rect.right - width : rect.left;
      // Moved into the viewport only away from the child: over it, the tooltip would take its clicks.
      const above = Math.min(rect.top, bottom) - height;
      let y =
        above < top && bottom - rect.bottom > rect.top - top ? Math.max(rect.bottom, top) : above;
      if (placement === "right") {
        const end = rtl ? rect.left - gap - width : rect.right + gap;
        const start = rtl ? rect.right + gap : rect.left - gap - width;
        const beside = [end, start].find((value) => value >= left && value + width <= right);
        if (beside !== undefined) {
          x = beside;
          y = Math.min(
            Math.max(top, rect.top + (rect.height - height) / 2),
            Math.max(top, bottom - height),
          );
        }
      }
      node!.style.inset = `${y}px auto auto ${
        Math.min(Math.max(left, x), Math.max(left, right - width)) - gap
      }px`;
    }
    position();
    // Follows the child when it changes size while open, such as a label that becomes a loading message.
    const resize =
      typeof win.ResizeObserver === "function" ? new win.ResizeObserver(position) : undefined;
    resize?.observe(box);
    win.addEventListener("resize", position);
    doc.addEventListener("scroll", position, true);
    win.visualViewport?.addEventListener("resize", position);
    win.visualViewport?.addEventListener("scroll", position);
    return () => {
      resize?.disconnect();
      win.removeEventListener("resize", position);
      doc.removeEventListener("scroll", position, true);
      win.visualViewport?.removeEventListener("resize", position);
      win.visualViewport?.removeEventListener("scroll", position);
      if (node.matches(":popover-open")) node.hidePopover();
    };
  }, [topLayer, placement, text]);
  return (
    <span
      ref={anchor}
      className="wm-tooltip-anchor"
      onKeyDown={(event) => {
        if (event.key === "Escape") setDismissed(true);
      }}
      onMouseEnter={() => {
        setHovered(true);
        setDismissed(false);
      }}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => {
        setFocused(true);
        setDismissed(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      {cloneElement(child, {
        "aria-describedby": cx(child.props["aria-describedby"], visible && id) || undefined,
      })}
      {visible && (
        <span
          {...(topLayer ? nativePopoverProps : {})}
          ref={tooltip}
          id={id}
          role="tooltip"
          className={cx("wm-tooltip", placement === "right" && "wm-tooltip-right")}
        >
          {text}
        </span>
      )}
    </span>
  );
}
