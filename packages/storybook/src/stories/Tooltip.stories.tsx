import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { Button, Tooltip } from "@wintermuted/ui-react";

const meta = {
  title: "Components/Overlays/Tooltip",
  id: "components-tooltip",
  component: Tooltip,
  args: {
    text: "Save the current project",
    placement: "above",
    children: <Button variant="secondary">Save project</Button>,
  },
  argTypes: {
    text: { control: "text" },
    placement: { control: "select", options: ["above", "right"] },
    children: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="wm-storybook-tooltip-stage">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "Hover or focus the button to reveal the description. Escape dismisses it without moving focus.",
      },
    },
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Right: Story = { args: { placement: "right" } };
export const ScrollingEdge: Story = {
  args: {
    text: "Bookmark this route for later",
    children: <Button variant="secondary">Bookmark route</Button>,
  },
  decorators: [
    (Story) => (
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          inlineSize: "12rem",
          padding: "var(--wm-space-2)",
          overflowY: "auto",
          border: "1px solid var(--wm-color-border)",
        }}
      >
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The button sits at the inline end of a column that scrolls, which clips its content sideways too. The tooltip opens in the top layer, so the column doesn't cut it off, and it stays inside the viewport. Inspect both narrow and wide canvases, and right to left.",
      },
    },
  },
  play: async ({ canvas, userEvent, step }) => {
    await step("Focus the button at the column's edge and read the whole tooltip", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Bookmark route" })).toHaveFocus();
      const tooltip = await canvas.findByRole("tooltip", { name: "Bookmark this route for later" });
      await waitFor(() => expect(tooltip.matches(":popover-open")).toBe(true));
      const box = tooltip.getBoundingClientRect();
      await expect(box.left).toBeGreaterThanOrEqual(0);
      await expect(box.right).toBeLessThanOrEqual(document.documentElement.clientWidth);
      for (const x of [box.left + 3, box.right - 3]) {
        await expect(
          document.elementFromPoint(x, box.top + box.height / 2)?.closest('[role="tooltip"]'),
        ).toBe(tooltip);
      }
    });
  },
};
