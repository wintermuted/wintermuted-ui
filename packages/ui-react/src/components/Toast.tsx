import type { ReactElement } from "react";

import type { ToastProps } from "../interfaces.js";

// A decorative glyph, not text: the button is named by dismissLabel.
const dismissGlyph = "\u2715";

/**
 * Shows a short status message with an optional action and a dismiss button.
 *
 * While `open` is `false` the toast is hidden, inert and hidden from screen readers. It doesn't
 * close itself; the parent closes it in `onDismiss` or on a timer.
 */
export function Toast({
  open,
  message,
  action,
  tone = "success",
  onDismiss,
  dismissLabel,
}: ToastProps): ReactElement {
  return (
    <div
      className={`wm-toast wm-toast-${tone}${open ? " wm-toast-visible" : ""}`}
      role="status"
      aria-live="polite"
      aria-hidden={!open}
      hidden={!open}
      ref={(element) => {
        element?.toggleAttribute("inert", !open);
      }}
    >
      <span>{message}</span>
      {action}
      <button
        className="wm-toast-dismiss"
        type="button"
        aria-label={dismissLabel}
        onClick={onDismiss}
      >
        {dismissGlyph}
      </button>
    </div>
  );
}
