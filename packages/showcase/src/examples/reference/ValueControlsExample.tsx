import React, { useState } from "react";
import { ColorPicker, NumberStepper } from "@wintermuted/ui-react";

/** Shows a number stepper and a color picker, with their current values. */
export default function ValueControlsExample() {
  const [value, setValue] = useState(3);
  const [color, setColor] = useState("#336699");
  return (
    <>
      <NumberStepper
        value={value}
        min={1}
        max={10}
        step={1}
        onChange={setValue}
        label="Reviewers"
        decreaseLabel="Remove reviewer"
        increaseLabel="Add reviewer"
        valueLabel={`${value} reviewers`}
        decreaseIcon={<span aria-hidden="true">-</span>}
        increaseIcon={<span aria-hidden="true">+</span>}
      />
      <ColorPicker
        value={color}
        onChange={setColor}
        onSelect={setColor}
        label="Project color"
        inputLabel="Custom color"
        hexLabel="Hex"
        invalidLabel="Enter a six-digit hex color"
        groups={[
          {
            id: "project",
            label: "Project colors",
            choices: [
              { value: "#336699", label: "Ocean" },
              { value: "#996633", label: "Clay" },
            ],
          },
        ]}
      />
      <p>
        Reviewers: {value}. Project color: {color}.
      </p>
    </>
  );
}
