import { forwardRef } from "react";
import type { CheckboxProps } from "../interfaces.js";
import { cx } from "../utils.js";

/** Shows a themed native checkbox. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { className, ...props },
  ref,
) {
  return <input {...props} ref={ref} type="checkbox" className={cx("wm-checkbox", className)} />;
});
