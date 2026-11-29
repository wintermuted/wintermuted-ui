import { forwardRef } from "react";
import type { SwitchProps } from "../interfaces.js";
import { cx } from "../utils.js";

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch({ label, className, ...props }, ref) {
  return <label className="wm-toggle">
    <input {...props} ref={ref} type="checkbox" role="switch" className={cx("wm-toggle-input", className)} />
    <span className="wm-toggle-track" aria-hidden="true"><span className="wm-toggle-thumb" /></span>
    {label != null ? <span className="wm-toggle-label">{label}</span> : null}
  </label>;
});
