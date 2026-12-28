import React, { useState } from "react";
import "@wintermuted/ui-theme/index.css";
import { Button, Dialog } from "@wintermuted/ui-react";

/** Shows a button that opens a dialog, which closes without saving anything. */
export default function DialogExample() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button onClick={() => setOpen(true)}>Open reference dialog</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Review draft">
        <p>This example changes local state only; it does not save data.</p>
        <Button onClick={() => setOpen(false)}>Return to reference</Button>
      </Dialog>
    </div>
  );
}
