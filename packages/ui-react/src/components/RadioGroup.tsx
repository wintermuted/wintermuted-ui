import { forwardRef, useId } from "react";
import type { RadioGroupProps } from "../interfaces.js";
import { cx } from "../utils.js";

/**
 * Shows a group of radio buttons with an optional legend.
 *
 * The selection is controlled when `value` is given and native otherwise. The group's
 * `aria-describedby` and `aria-invalid` are passed on to every option. Throws an `Error` when two
 * options have the same value.
 */
export const RadioGroup = forwardRef<HTMLFieldSetElement, RadioGroupProps>(function RadioGroup(
  { name, options, label, value, defaultValue, required, onValueChange, className, ...props },
  ref,
) {
  const id = useId();
  if (new Set(options.map((option) => option.value)).size !== options.length) {
    throw new Error("RadioGroup option values must be unique.");
  }
  return (
    <fieldset {...props} ref={ref} role="radiogroup" className={cx("wm-radio-group", className)}>
      {label != null ? <legend>{label}</legend> : null}
      {options.map(
        (
          {
            value: optionValue,
            label: optionLabel,
            id: optionId,
            className: optionClass,
            onChange,
            ...inputProps
          },
          index,
        ) => (
          <label
            key={optionValue}
            className="wm-radio-option"
            htmlFor={optionId ?? `${id}-${index}`}
          >
            <input
              {...inputProps}
              id={optionId ?? `${id}-${index}`}
              type="radio"
              name={name}
              value={optionValue}
              className={cx("wm-radio", optionClass)}
              required={required || inputProps.required}
              checked={value === undefined ? undefined : value === optionValue}
              defaultChecked={value === undefined ? defaultValue === optionValue : undefined}
              aria-describedby={
                cx(props["aria-describedby"], inputProps["aria-describedby"]) || undefined
              }
              /* oxlint-disable-next-line jsx-a11y/role-supports-aria-props -- ARIA 1.2 deprecated radio invalid state remains a public error-forwarding contract; RadioGroup.test.js covers group and option state. */
              aria-invalid={props["aria-invalid"] ?? inputProps["aria-invalid"]}
              onChange={(event) => {
                onChange?.(event);
                if (event.currentTarget.checked) onValueChange?.(optionValue, event);
              }}
            />
            <span>{optionLabel}</span>
          </label>
        ),
      )}
    </fieldset>
  );
});
