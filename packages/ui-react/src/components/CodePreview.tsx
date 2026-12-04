import { forwardRef } from "react";
import type { CodePreviewProps } from "../interfaces.js";
import { cx } from "../utils.js";

export const CodePreview = forwardRef<HTMLDivElement, CodePreviewProps>(function CodePreview(
  { children, code, className, ...props }, ref,
) {
  return <div {...props} ref={ref} className={cx("wm-code-preview", className)}>
    <div className="wm-code-preview-demo">{children}</div>
    <div className="wm-code-preview-source">{code}</div>
  </div>;
});
