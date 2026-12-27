import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor } from "storybook/test";
import { Button, Dialog, Drawer } from "@wintermuted/ui-react";
import type { DrawerProps } from "@wintermuted/ui-react";
import { DrawerReadingExample } from "../../../showcase/src/examples/reference/DrawerExample";
import { useOpenState, withOpenState } from "../decorators/withOpenState.js";

function Example(args: DrawerProps) {
  const [open, setOpen] = useOpenState();
  const [nested, setNested] = useState(false);
  const close = () => {
    setNested(false);
    setOpen(false);
    args.onClose();
  };
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open drawer</Button>
      <Drawer {...args} open={open} onClose={close}>
        <p>
          Only explicit close actions and Escape dismiss this modal; background inertness is not
          page scroll locking.
        </p>
        <label>
          Review note <input defaultValue="Ready for review" />
        </label>
        <p>
          <Button onClick={() => setNested(true)}>Open confirmation</Button>
        </p>
        {args.children}
        <Button onClick={close}>Done reviewing</Button>
        <Dialog open={nested} title="Confirm review" onClose={() => setNested(false)}>
          <p>Escape closes only this active modal and restores focus inside the drawer.</p>
        </Dialog>
      </Drawer>
      <DrawerReadingExample />
    </>
  );
}

const meta = {
  title: "Components/Overlays/Drawer",
  id: "components-drawer",
  component: Drawer,
  decorators: [withOpenState],
  render: Example,
  args: { open: false, title: "Review details", closeLabel: "Close details", onClose: fn() },
  argTypes: { placement: { control: "select", options: ["start", "end"] } },
  parameters: {
    docs: {
      story: { inline: false, height: "480px" },
      description: {
        component:
          "Controlled native Dialog composition at a logical start/end edge. The body scrolls without hiding the close action; there is no document scroll lock or backdrop dismissal. Use FilterPanel for non-modal filters and sidebar layouts for persistent navigation.",
      },
    },
  },
} satisfies Meta<typeof Drawer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Start: Story = { args: { placement: "start" } };
export const LongContent: Story = {
  args: {
    children: Array.from({ length: 24 }, (_, index) => (
      <p key={index}>
        Review section {index + 1}: Long content scrolls within the body while the close action
        stays visible.
      </p>
    )),
  },
};
export const TextOnlyLongCloseLabel: Story = {
  render: () => <DrawerReadingExample />,
};
export const RightToLeft: Story = {
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
  args: { placement: "start" },
};
export const OpenAndClose: Story = {
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Open drawer" });
    for (let index = 0; index < 2; index += 1) {
      await userEvent.click(trigger);
      const dialog = await canvas.findByRole("dialog", { name: "Review details" });
      await expect(dialog.matches(":modal")).toBe(true);
      const close = canvas.getByRole("button", { name: "Close details" });
      await expect(close).toHaveFocus();
      await userEvent.click(close);
      await waitFor(async () => {
        await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
        await expect(trigger).toHaveFocus();
      });
    }
  },
};
