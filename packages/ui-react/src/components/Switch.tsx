import { forwardRef } from "react";
import type { SwitchProps } from "../interfaces.js";
import { cx } from "../utils.js";

/**
 * Shows an on/off switch with an optional label.
 *
 * It is a native checkbox with the `switch` role, so it supports `checked`, `defaultChecked` and
 * form reset like a checkbox. Other props go to the `input`.
 */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { label, className, ...props },
  ref,
) {
  return (
    <label className="wm-toggle">
      <input
        {...props}
        ref={ref}
        type="checkbox"
        /* oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- Native checkbox checked state supplies switch state; Switch.test.js covers controlled updates and native reset. */
        role="switch"
        className={cx("wm-toggle-input", className)}
      />
      <span className="wm-toggle-track" aria-hidden="true">
        <span className="wm-toggle-thumb" />
      </span>
      {label != null ? <span className="wm-toggle-label">{label}</span> : null}
    </label>
  );
});
