import { useId } from "react";
import { isThemePreference } from "../theme.js";
import type { ThemeSelectProps } from "../interfaces.js";
import { useTheme } from "../useTheme.js";
import { FieldGroup } from "./FieldGroup.js";
import { Select } from "./Select.js";

/**
 * Lets the user choose the system, light or dark theme from a labeled dropdown.
 *
 * It must be inside a {@link ThemeProvider}.
 */
export function ThemeSelect({
  label = "Appearance",
  optionLabels,
  id,
  ...props
}: ThemeSelectProps) {
  const generated = useId();
  const { preference, setPreference } = useTheme();
  const controlId = id || generated;
  return (
    <FieldGroup label={label} htmlFor={controlId}>
      <Select
        {...props}
        id={controlId}
        value={preference}
        onChange={(event) => {
          const next = event.target.value;
          if (!isThemePreference(next))
            throw new TypeError("Theme preference must be system, light, or dark.");
          setPreference(next);
        }}
      >
        <option value="system">{optionLabels?.system ?? "System"}</option>
        <option value="light">{optionLabels?.light ?? "Light"}</option>
        <option value="dark">{optionLabels?.dark ?? "Dark"}</option>
      </Select>
    </FieldGroup>
  );
}
