import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { Button, Dialog, FieldGroup, Input, Popover } from "@wintermuted/ui-react";

const meta = {
  title: "Components/Overlays/Popover",
  id: "components-popover",
  component: Popover,
  args: { label: "Edit note", children: "Interactive anchored content.", onOpenChange: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "Non-modal native top-layer content. Escape/trigger restore focus; outside pointer and focus leaving preserve the destination. Tab is never trapped. Requires native Popover API and ResizeObserver.",
      },
    },
  },
} satisfies Meta<typeof Popover>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const ContextualForm: Story = {
  render: function Form(args) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("Project draft");
    const input = useRef<HTMLInputElement>(null);
    return (
      <>
        <Popover
          {...args}
          open={open}
          initialFocusRef={input}
          onOpenChange={(next, reason) => {
            setOpen(next);
            args.onOpenChange?.(next, reason);
          }}
          trigger={(props) => <Button variant="ghost" {...props} />}
        >
          <form
            style={{ display: "grid", gap: "var(--wm-space-3)" }}
            onSubmit={(event) => {
              event.preventDefault();
              setName(input.current!.value);
              setOpen(false);
            }}
          >
            <h3>Project details</h3>
            <FieldGroup label="Project name">
              <Input ref={input} defaultValue={name} required />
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
        <p role="status">Saved name: {name}</p>
      </>
    );
  },
  args: { label: "Edit project" },
};
export const Nested: Story = {
  render: (args) => (
    <Popover {...args}>
      <h3>Context tools</h3>
      <Popover label="Edit nested note">
        <FieldGroup label="Note">
          <Input />
        </FieldGroup>
      </Popover>
    </Popover>
  ),
};
export const EdgePlacement: Story = {
  ...ContextualForm,
  args: { label: "Edit project", placement: "below", align: "end" },
  decorators: [
    (Story) => (
      <div style={{ position: "fixed", insetBlockEnd: "1rem", insetInlineEnd: "1rem" }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The contextual form near the lower inline-end viewport edge flips above its trigger and remains within the viewport. Inspect both narrow and wide canvases.",
      },
    },
  },
};
export const InsideDialog: Story = {
  render: function InDialog(args) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open workspace</Button>
        <Dialog open={open} onClose={() => setOpen(false)} title="Workspace">
          <Popover {...args}>
            <FieldGroup label="Workspace note">
              <Input />
            </FieldGroup>
          </Popover>
        </Dialog>
      </>
    );
  },
  parameters: { docs: { story: { inline: false, height: "400px" } } },
};
