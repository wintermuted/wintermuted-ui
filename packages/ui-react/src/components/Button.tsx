import { forwardRef } from "react";
import type { ButtonProps } from "../interfaces.js";
import { cx } from "../utils.js";

/**
 * Shows a themed button.
 *
 * Its `type` defaults to `button` rather than the native `submit`, so it doesn't submit forms
 * unless asked to.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size, icon, className, children, type = "button", ...props },
  ref,
) {
  return (
    <button
      {...props}
      ref={ref}
      type={type}
      className={cx("wm-btn", `wm-btn-${variant}`, size && `wm-btn-${size}`, className)}
    >
      {icon && (
        <span aria-hidden className="wm-btn-icon">
          {icon}
        </span>
      )}
      {children}
    </button>
  );
});
