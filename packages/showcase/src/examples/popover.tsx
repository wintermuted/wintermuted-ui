import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Dialog, FieldGroup, Input, Menu, Popover, Tooltip } from "@wintermuted/ui-react";

/** Shows a popover with a form that edits and saves a project name, focusing the name field. */
function ContextualForm() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState("Untitled project");
  const field = useRef<HTMLInputElement>(null);
  return (
    <>
      <Popover
        label="Edit project"
        open={open}
        onOpenChange={setOpen}
        initialFocusRef={field}
        panelProps={{ id: "project-popover" }}
      >
        <form
          className="react-demo-stack"
          onSubmit={(event) => {
            event.preventDefault();
            setSaved(field.current!.value);
            setOpen(false);
          }}
        >
          <h3>Project details</h3>
          <FieldGroup label="Project name">
            <Input ref={field} defaultValue={saved} required />
          </FieldGroup>
          <p>
            <Button type="submit">Save project</Button>{" "}
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel edit
            </Button>
          </p>
        </form>
      </Popover>{" "}
      <Button variant="ghost">Next action</Button>
      <p role="status">Saved name: {saved}</p>
    </>
  );
}

/** Shows a popover that contains a nested popover, a menu and a tooltip. */
function NestedExample() {
  return (
    <Popover label="Open tools">
      <h3>Context tools</h3>
      <Popover label="Edit note">
        <FieldGroup label="Note">
          <Input defaultValue="A retained draft" />
        </FieldGroup>
      </Popover>{" "}
      <Menu label="More actions" items={[{ id: "copy", label: "Copy reference" }]} />{" "}
      <Tooltip text="This description stays noninteractive">
        <Button variant="ghost">Help</Button>
      </Tooltip>
    </Popover>
  );
}

/** Shows a button that opens a dialog containing a popover. */
function DialogExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open workspace dialog</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Workspace">
        <Popover label="Edit workspace note">
          <FieldGroup label="Workspace note">
            <Input />
          </FieldGroup>
        </Popover>
      </Dialog>
    </>
  );
}

/** Shows the popover examples, including one in a scoped dark, compact, right-to-left section. */
function Examples() {
  return (
    <>
      <section className="react-doc-section" aria-label="Contextual form">
        <h2>Contextual form</h2>
        <ContextualForm />
      </section>
      <section className="react-doc-section" aria-label="Nested overlays">
        <h2>Nested overlays</h2>
        <NestedExample />
      </section>
      <section className="react-doc-section" aria-label="Dialog containment">
        <h2>Inside a native Dialog</h2>
        <DialogExample />
      </section>
      <section
        className="react-doc-section"
        aria-label="Scoped appearance"
        data-theme="dark"
        data-density="compact"
        dir="rtl"
      >
        <h2>Scoped dark, compact, RTL</h2>
        <Popover label="Scoped editor" align="end" placement="above">
          <FieldGroup label="Scoped name">
            <Input defaultValue="Local appearance" />
          </FieldGroup>
        </Popover>
      </section>
    </>
  );
}

createRoot(document.getElementById("popover-examples")!).render(<Examples />);
