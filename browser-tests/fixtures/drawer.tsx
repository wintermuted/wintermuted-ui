import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Dialog, Drawer } from "@wintermuted/ui-react";
import "@wintermuted/ui-theme/index.css";
import { DrawerReadingExample } from "../../packages/showcase/src/examples/reference/DrawerExample";

function Example() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [child, setChild] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [baseline, setBaseline] = useState(false);
  const [placement, setPlacement] = useState<"start" | "end">("end");
  const close = () => {
    setChild(false);
    setConfirmation(false);
    setOpen(false);
  };
  return (
    <div style={{ minHeight: "200vh", padding: "1rem" }}>
      <h1>Review workspace</h1>
      <p>A modal review task, with a native Dialog baseline and the new logical-edge Drawer.</p>
      <label>
        Edge{" "}
        <select
          value={placement}
          onChange={(event) => setPlacement(event.target.value === "start" ? "start" : "end")}
        >
          <option value="start">Start</option>
          <option value="end">End</option>
        </select>
      </label>{" "}
      <Button
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
      >
        Open drawer
      </Button>{" "}
      <Button onClick={() => setBaseline(true)}>Open baseline dialog</Button>
      <Dialog open={baseline} title="Review details" onClose={() => setBaseline(false)}>
        <p>Review draft content in the existing ordinary Dialog. It remains unchanged.</p>
      </Dialog>
      {mounted && (
        <Drawer
          open={open}
          title="Review details"
          closeLabel="Close review"
          onClose={close}
          placement={placement}
        >
          <label>
            Review note <input defaultValue="Retained draft" />
          </label>
          <p>
            <Button onClick={() => setChild(true)}>Open child drawer</Button>{" "}
            <Button onClick={() => setConfirmation(true)}>Open confirmation</Button>{" "}
            <Button
              onClick={() => {
                close();
                setMounted(false);
              }}
            >
              Unmount drawer
            </Button>
          </p>
          {Array.from({ length: 30 }, (_, index) => (
            <p key={index}>
              Section {index + 1}: Review the long document within the independently scrolling body.
              The close action stays visible.
            </p>
          ))}
          <Button onClick={close}>Done reviewing</Button>
          <Drawer
            open={child}
            title="Child details"
            closeLabel="Close child"
            onClose={() => setChild(false)}
            placement="start"
          >
            <label>
              Child note <input />
            </label>
            <Button onClick={() => setConfirmation(true)}>Open child confirmation</Button>
            <Dialog
              open={child && confirmation}
              title="Child confirmation"
              onClose={() => setConfirmation(false)}
            >
              <p>Dismiss only this active modal.</p>
            </Dialog>
          </Drawer>
          <Dialog
            open={!child && confirmation}
            title="Confirm review"
            onClose={() => setConfirmation(false)}
          >
            <p>Return to the drawer on close.</p>
          </Dialog>
        </Drawer>
      )}
      <DrawerReadingExample />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Example />
  </StrictMode>,
);
