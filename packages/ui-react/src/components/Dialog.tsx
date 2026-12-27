import { useId, useRef } from "react";
import type * as React from "react";
import type { DialogProps } from "../interfaces.js";
import { cx, useClientLayoutEffect } from "../utils.js";
import { Button } from "./Button.js";

/**
 * Shows a modal dialog with a title, a close action and a body.
 *
 * It opens with the native `showModal` while `open` is `true`, keeps Tab focus inside the dialog,
 * and returns focus to the previously focused element when it closes or unmounts. Escape calls
 * `onClose` unless an `onCancel` handler prevents the default.
 */
export function Dialog({
  open,
  onClose,
  title,
  titleId,
  closeAction,
  closeLabel,
  bodyProps,
  children,
  className,
  ...props
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const restoreTarget = useRef<HTMLElement | SVGElement | null>(null);
  const internalCloses = useRef(0);
  const generatedTitleId = useId();
  const resolvedTitleId = titleId ?? generatedTitleId;
  useClientLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    if (!restoreTarget.current || !dialog.contains(document.activeElement)) {
      const active = document.activeElement;
      restoreTarget.current =
        active instanceof HTMLElement || active instanceof SVGElement ? active : null;
    }
    const previous = restoreTarget.current;
    dialog.showModal();
    return () => {
      if (dialog.open) {
        internalCloses.current += 1;
        dialog.close();
      }
      // Restore after React's commit-time focus restoration, including unmount.
      queueMicrotask(() => {
        if (dialog.open) return;
        if (previous?.isConnected) previous.focus();
        restoreTarget.current = null;
      });
    };
  }, [open]);
  function trapFocus(event: React.KeyboardEvent<HTMLDialogElement>) {
    props.onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== "Tab") return;
    const dialog = event.currentTarget;
    const candidates = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        "a[href], area[href], button, input, select, textarea, summary, iframe, object, embed, audio[controls], video[controls], [tabindex], [contenteditable='true']",
      ),
    ).filter(
      (node) =>
        (node.tabIndex >= 0 || (node.isContentEditable && !node.hasAttribute("tabindex"))) &&
        !node.matches(":disabled") &&
        !node.closest("[inert]") &&
        node.getClientRects().length > 0 &&
        window.getComputedStyle(node).visibility === "visible",
    );
    const tabbable = candidates
      .filter((node) => {
        if (!(node instanceof HTMLInputElement) || node.type !== "radio" || !node.name) return true;
        const group = candidates.filter(
          (other): other is HTMLInputElement =>
            other instanceof HTMLInputElement &&
            other.type === "radio" &&
            other.name === node.name &&
            other.form === node.form,
        );
        return node === (group.find((other) => other.checked) || group[0]);
      })
      .sort(
        (a, b) =>
          (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity),
      );
    const first = tabbable[0];
    const last = tabbable[tabbable.length - 1];
    if (!first) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last || document.activeElement === dialog)
    ) {
      event.preventDefault();
      first.focus();
    }
  }
  return (
    <dialog
      {...props}
      ref={ref}
      aria-labelledby={resolvedTitleId}
      tabIndex={props.tabIndex ?? -1}
      onKeyDown={trapFocus}
      className={cx("wm-dialog", className)}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        props.onCancel?.(event);
        const cancelled = event.defaultPrevented;
        event.preventDefault();
        if (!cancelled) onClose();
      }}
      onClose={(event) => {
        if (event.target !== event.currentTarget) return;
        if (internalCloses.current > 0) internalCloses.current -= 1;
        else if (open) onClose();
      }}
    >
      {/* A div, not a header: outside sectioning content a header is a banner landmark. */}
      <div className="wm-dialog-header">
        <h3 id={resolvedTitleId}>{title}</h3>
        {closeAction === undefined ? (
          <Button
            variant="ghost"
            onClick={onClose}
            aria-label={closeLabel === undefined ? "Close dialog" : undefined}
          >
            {closeLabel ?? "Close"}
          </Button>
        ) : (
          closeAction
        )}
      </div>
      <div {...bodyProps} className={cx("wm-dialog-body", bodyProps?.className)}>
        {children}
      </div>
    </dialog>
  );
}
