import { forwardRef } from "react";
import type { TextareaProps } from "../interfaces.js";
import { cx } from "../utils.js";

/** Shows a themed multi-line text field. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, ...props },
  ref,
) {
  return <textarea {...props} ref={ref} className={cx("wm-input wm-textarea", className)} />;
});
