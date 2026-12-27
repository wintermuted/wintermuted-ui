import React from "react";
import {
  Checkbox,
  FieldGroup,
  Input,
  RadioGroup,
  Select,
  Slider,
  Switch,
  Textarea,
} from "@wintermuted/ui-react";

/** Shows each form control, labeled by a field group where it needs one. */
export default function FormControlsExample() {
  return (
    <>
      <FieldGroup label="Project title">
        <Input defaultValue="Atlas" />
      </FieldGroup>
      <FieldGroup label="Summary">
        <Textarea defaultValue="Document the next milestone." rows={3} />
      </FieldGroup>
      <FieldGroup label="Department">
        <Select defaultValue="engineering">
          <option value="engineering">Engineering</option>
          <option value="design">Design</option>
        </Select>
      </FieldGroup>
      <FieldGroup label="Include archived projects">
        <Checkbox defaultChecked />
      </FieldGroup>
      <Switch label="Send notifications" defaultChecked />
      <RadioGroup
        name="reference-priority"
        label="Priority"
        defaultValue="normal"
        options={[
          { value: "normal", label: "Normal" },
          { value: "high", label: "High" },
        ]}
      />
      <FieldGroup label="Capacity" hint="Use arrow keys to adjust.">
        <Slider min={0} max={10} defaultValue={5} />
      </FieldGroup>
    </>
  );
}
