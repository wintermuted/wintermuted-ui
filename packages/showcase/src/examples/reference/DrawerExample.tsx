import { useState } from "react";
import { Button, Dialog, Drawer } from "@wintermuted/ui-react";

/** Shows a button that opens a drawer of long text that can be read with the keyboard. */
export function DrawerReadingExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p>Text-only content can be read with the keyboard, even with long translated close copy.</p>
      <Button onClick={() => setOpen(true)}>Open reading drawer</Button>
      <Drawer
        open={open}
        title="Reading details"
        closeLabel="Close reading details and return to the previous workspace without making any changes"
        onClose={() => setOpen(false)}
      >
        {Array.from({ length: 30 }, (_, index) => (
          <p key={index}>
            Reading section {index + 1}: Focus the named content region with Tab, then use Page Down
            or arrow keys to read the remaining text. Escape returns to the opener.
          </p>
        ))}
      </Drawer>
    </>
  );
}

/**
 * Shows a drawer with a selectable edge and a nested confirmation dialog, followed by the reading
 * drawer example.
 */
export default function DrawerExample() {
  const [open, setOpen] = useState(false);
  const [nested, setNested] = useState(false);
  const [placement, setPlacement] = useState<"start" | "end">("end");
  const close = () => {
    setNested(false);
    setOpen(false);
  };
  return (
    <>
      <p>
        Choose a logical edge, then open the modal. Escape closes the active nested dialog first.
      </p>
      <label>
        Drawer edge{" "}
        <select
          value={placement}
          onChange={(event) =>
            setPlacement(event.currentTarget.value === "start" ? "start" : "end")
          }
        >
          <option value="start">Start</option>
          <option value="end">End</option>
        </select>
      </label>{" "}
      <Button onClick={() => setOpen(true)}>Open review drawer</Button>
      <Drawer
        open={open}
        title="Review details"
        closeLabel="Close details"
        onClose={close}
        placement={placement}
      >
        <p>
          This modal protects focus while you review a long draft. Closing does not save changes.
        </p>
        <label>
          Review note <input defaultValue="Ready for review" />
        </label>
        <p>
          <Button onClick={() => setNested(true)}>Open confirmation</Button>
        </p>
        {Array.from({ length: 24 }, (_, index) => (
          <p key={index}>
            Draft section {index + 1}: Review the content and retain your place in this
            independently scrolling body.
          </p>
        ))}
        <Button onClick={close}>Done reviewing</Button>
        <Dialog open={nested} title="Confirm review" onClose={() => setNested(false)}>
          <p>Escape returns to Open confirmation; the drawer remains modal.</p>
        </Dialog>
      </Drawer>
      <DrawerReadingExample />
    </>
  );
}
