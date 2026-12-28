import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Dialog, Menu, Popover } from "@wintermuted/ui-react";

function Fixture() {
  const [open, setOpen] = useState(false);
  const [nested, setNested] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [deny, setDeny] = useState(false);
  const [requests, setRequests] = useState(0);
  const [flags, setFlags] = useState(false);
  const [selected, setSelected] = useState("");
  const items = [
    { id: "first", label: "First action", onSelect: () => setSelected("first") },
    { id: "disabled", label: "Disabled action", disabled: true },
    { id: "last", label: "Last action", onSelect: () => setSelected("last") },
  ];
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open controlled dialog</Button>
      <Button>Outside action</Button>
      <Menu label="Page actions" items={items} />
      {mounted && (
        <Dialog
          open={open}
          title="Controlled workspace"
          onClose={() => {
            setRequests((value) => value + 1);
            if (!deny) setOpen(false);
          }}
        >
          <label>
            Workspace name <input defaultValue="Retained workspace" />
          </label>
          <Button onClick={() => setDeny(!deny)}>Toggle dialog veto</Button>
          <Button onClick={() => setOpen(false)}>Close owner</Button>
          <Button onClick={() => setMounted(false)}>Unmount dialog</Button>
          <Menu label="Dialog actions" items={items} />
          <Popover label="Workspace tools">
            <Menu label="Tool actions" items={items} />
          </Popover>
          <Button onClick={() => setNested(true)}>Open nested dialog</Button>
          <Dialog open={nested} title="Nested workspace" onClose={() => setNested(false)}>
            <label>
              Nested name <input />
            </label>
          </Dialog>
        </Dialog>
      )}
      <output aria-label="Close requests">{requests}</output>
      <output aria-label="Selected action">{selected}</output>
      {/* Apps open dialogs from their page footer, as overworld's Feature flags does. */}
      <footer>
        <Button onClick={() => setFlags(true)}>Feature flags</Button>
        <Dialog open={flags} title="Feature flags" onClose={() => setFlags(false)}>
          <label>
            Transit layer <input type="checkbox" />
          </label>
        </Dialog>
      </footer>
    </>
  );
}

createRoot(document.getElementById("fixture")!).render(
  <StrictMode>
    <Fixture />
  </StrictMode>,
);
