import React, { useState } from "react";
import "@wintermuted/ui-theme/index.css";
import { FieldGroup, Input } from "@wintermuted/ui-react";

/** Shows a project name field with a hint, and an error while the name is too short. */
export default function FieldGroupExample() {
  const [name, setName] = useState("");
  return (
    <FieldGroup
      label="Project name"
      hint="Use at least three characters."
      error={name.length > 0 && name.length < 3 ? "Enter at least three characters." : undefined}
    >
      <Input value={name} onChange={(event) => setName(event.currentTarget.value)} />
    </FieldGroup>
  );
}
