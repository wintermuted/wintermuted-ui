import React, { useState } from "react";
import "@wintermuted/ui-theme/index.css";
import { MultiSelect } from "@wintermuted/ui-react-select";

const options = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "research", label: "Research" },
];

/** Shows a labeled multi-select of teams and the number of teams selected. */
export default function MultiSelectExample() {
  const [selected, setSelected] = useState<readonly (typeof options)[number][]>([]);
  return (
    <div>
      <label htmlFor="reference-teams">Teams</label>
      <MultiSelect
        inputId="reference-teams"
        options={options}
        value={selected}
        onChange={(value) => setSelected(value)}
      />
      <p role="status">Selected teams: {selected.length}</p>
    </div>
  );
}
