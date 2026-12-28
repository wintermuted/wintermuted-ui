import { useState, type ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor } from "storybook/test";
import { Button, Dialog } from "@wintermuted/ui-react";
import { useOpenState, withOpenState } from "../decorators/withOpenState.js";

type DialogProps = ComponentProps<typeof Dialog>;

function DialogExample(args: DialogProps) {
  const [open, setOpen] = useOpenState();
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <Dialog
        {...args}
        open={open}
        onClose={() => {
          setOpen(false);
          args.onClose();
        }}
      />
    </>
  );
}

function CustomCloseExample(args: DialogProps) {
  const [open, setOpen] = useOpenState();
  const close = () => {
    setOpen(false);
    args.onClose();
  };
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open preferences</Button>
      <Dialog
        {...args}
        open={open}
        onClose={close}
        closeAction={
          <Button variant="ghost" aria-label="Close preferences" onClick={close}>
            <span aria-hidden="true">X</span>
          </Button>
        }
      />
    </>
  );
}

function NestedExample(args: DialogProps) {
  const [open, setOpen] = useOpenState();
  const [nested, setNested] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open workspace</Button>
      <Dialog
        {...args}
        open={open}
        onClose={() => {
          setOpen(false);
          args.onClose();
        }}
      >
        <p>Dismiss the child with Escape first; the workspace remains open.</p>
        <Button onClick={() => setNested(true)}>Open note details</Button>
        <Dialog open={nested} title="Note details" onClose={() => setNested(false)}>
          <p>Closing returns focus to Open note details inside the workspace.</p>
        </Dialog>
      </Dialog>
    </>
  );
}

const meta = {
  title: "Components/Overlays/Dialog",
  id: "components-dialog",
  component: Dialog,
  decorators: [withOpenState],
  render: DialogExample,
  args: {
    open: false,
    title: "Project details",
    children: "This native dialog traps focus and returns it to its trigger when dismissed.",
    onClose: fn(),
  },
  argTypes: {
    open: { control: "boolean" },
    title: { control: "text" },
    children: { control: "text" },
    closeLabel: { control: "text" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Open the dialog with its trigger or the open control. Close it with the Close button or Escape, and check focus returns to the trigger. In Docs, modal content is confined to its example iframe.",
      },
      story: { inline: false, height: "360px" },
    },
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const NestedDialogs: Story = {
  render: NestedExample,
  args: { title: "Workspace" },
  parameters: {
    docs: {
      description: {
        story:
          "Each controlled native dialog owns its cancel/close requests. Keyboard Escape closes only the topmost dialog, restores its opener, and leaves the parent modal active.",
      },
    },
  },
};
export const Translated: Story = {
  args: {
    title: "Detalles del proyecto",
    closeLabel: "Cerrar",
    lang: "es",
    children: "Este cuadro de diálogo nativo devuelve el foco al botón que lo abrió.",
  },
  parameters: {
    docs: {
      description: {
        story:
          "closeLabel replaces the default button's English text and accessible name. The app passes text from its own catalog.",
      },
    },
  },
};
export const CustomCloseAction: Story = {
  render: CustomCloseExample,
  args: { title: "Preferences", titleId: "storybook-preferences-title" },
  parameters: {
    docs: {
      description: {
        story:
          "titleId labels the native dialog through its heading. closeAction replaces the default button; supply an accessible name and wire its handler to the same controlled close callback.",
      },
    },
  },
};

const interactionClose = fn<() => void>();

export const OpenAndClose: Story = {
  args: { onClose: interactionClose },
  parameters: {
    test: { restoreMocks: false },
    docs: {
      description: {
        story:
          "Replay opening, closing, and reopening the controlled native modal in Interactions. Escape and native Tab containment remain covered by the separate Playwright keyboard checks; simulated Escape does not trigger the browser's native dialog cancel behavior.",
      },
    },
  },
  play: async ({ args, canvas, userEvent, step }) => {
    interactionClose.mockClear();
    const trigger = canvas.getByRole("button", { name: "Open dialog" });
    for (const [index, label] of [
      "Open and close the modal",
      "Reopen after the controlled close",
    ].entries()) {
      await step(label, async () => {
        await userEvent.click(trigger);
        const dialog = await canvas.findByRole("dialog", { name: "Project details" });
        await expect(dialog).toBeVisible();
        await expect(dialog.matches(":modal")).toBe(true);
        const close = canvas.getByRole("button", { name: "Close dialog" });
        await expect(close).toHaveFocus();
        await userEvent.click(close);
        await waitFor(async () => {
          await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
          await expect(trigger).toHaveFocus();
        });
        await expect(args.onClose).toHaveBeenCalledTimes(index + 1);
      });
    }
  },
};
