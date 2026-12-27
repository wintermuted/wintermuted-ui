import { forwardRef } from "react";
import type { AlertProps } from "../interfaces.js";
import { cx } from "../utils.js";

/**
 * Shows a message box colored by its tone.
 *
 * The box has the `status` role, so screen readers announce changes politely, unless `role` is
 * set.
 */
export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  { tone = "info", className, role = "status", ...props },
  ref,
) {
  return (
    <div
      {...props}
      ref={ref}
      role={role}
      className={cx("wm-alert", `wm-alert-${tone}`, className)}
    />
  );
});
