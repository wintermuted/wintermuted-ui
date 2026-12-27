import { Children, cloneElement, useId } from "react";
import type * as React from "react";
import type { ControlProps, FieldGroupProps } from "../interfaces.js";
import { cx } from "../utils.js";

/**
 * Shows a label, a single form control, and an optional hint and error message under it.
 *
 * It gives the control an ID, links the hint and error to it with `aria-describedby`, and sets
 * `aria-invalid` while there is an error. In `group` label mode the label names the control with
 * `aria-labelledby` instead of a `label` element, for controls such as radio groups.
 */
export function FieldGroup({
  label,
  htmlFor,
  hint,
  error,
  hintId,
  errorId,
  labelMode = "control",
  className,
  children,
  ...props
}: FieldGroupProps) {
  const id = useId();
  const resolvedHintId = hintId ?? `${id}-hint`;
  const resolvedErrorId = errorId ?? `${id}-error`;
  const child = Children.only(children) as React.ReactElement<ControlProps>;
  const controlId = htmlFor || child.props.inputId || child.props.id || `${id}-control`;
  const describedBy =
    cx(
      child.props["aria-describedby"],
      hint ? resolvedHintId : undefined,
      error ? resolvedErrorId : undefined,
    ) || undefined;
  return (
    <div {...props} className={cx("wm-field", className)}>
      {labelMode === "group" ? (
        <div id={`${id}-label`} className="wm-field-label">
          {label}
        </div>
      ) : (
        <label htmlFor={controlId}>{label}</label>
      )}
      {cloneElement(child, {
        id: controlId,
        "aria-describedby": describedBy,
        ...(labelMode === "group"
          ? { "aria-labelledby": cx(child.props["aria-labelledby"], `${id}-label`) }
          : {}),
        ...(child.props.inputId !== undefined ? { inputId: controlId } : {}),
        "aria-invalid": error ? true : child.props["aria-invalid"],
      })}
      {hint ? (
        <div id={resolvedHintId} className="wm-field-hint">
          {hint}
        </div>
      ) : null}
      {error ? (
        <div id={resolvedErrorId} className="wm-field-error">
          {error}
        </div>
      ) : null}
    </div>
  );
}
