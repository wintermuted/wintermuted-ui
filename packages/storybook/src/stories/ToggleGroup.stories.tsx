import type { Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { expect, fn } from "storybook/test";
import { ToggleGroup, type ToggleGroupProps } from "@wintermuted/ui-react";

type ToggleArgs = ToggleGroupProps<string>;

const meta = {
  title: "Components/Forms/ToggleGroup",
  id: "components-togglegroup",
  render: function ToggleExample(args) {
    const [, updateArgs] = useArgs<ToggleArgs>();
    return (
      <ToggleGroup
        {...args}
        onChange={(value) => {
          updateArgs({ value });
          args.onChange(value);
        }}
      />
    );
  },
  args: {
    label: "Project view",
    value: "list",
    onChange: fn(),
    disabled: false,
    options: [
      { value: "list", label: "List" },
      { value: "board", label: "Board" },
      { value: "calendar", label: "Calendar", disabled: true },
    ],
    orientation: "horizontal",
    appearance: "segmented",
    fullWidth: false,
  },
  argTypes: {
    value: { control: "select", options: ["list", "board"] },
    options: { control: false },
    disabled: { control: "boolean" },
    orientation: { control: "select", options: ["horizontal", "vertical"] },
    appearance: { control: "select", options: ["segmented", "outline", "swatches"] },
    fullWidth: { control: "boolean" },
  },
} satisfies Meta<ToggleArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Outline: Story = { args: { appearance: "outline" } };
export const Vertical: Story = { args: { orientation: "vertical" } };
export const Disabled: Story = { args: { disabled: true } };
export const Swatches: Story = {
  args: {
    label: "Accent color",
    appearance: "swatches",
    options: [
      { value: "list", label: "Blue ink", swatchColor: "var(--wm-color-accent)" },
      { value: "board", label: "Green ink", swatchColor: "var(--wm-color-success)" },
    ],
  },
};

export const RightToLeft: Story = {
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Segment dividers follow inherited direction. Tab moves between enabled native buttons; Space/Enter selects. Windows forced-colors keeps selected underline, focus and disabled text visible.",
      },
    },
  },
};

export const Wrapping: Story = {
  args: {
    label: "Display mode",
    value: "summary",
    options: [
      { value: "summary", label: "Summary" },
      { value: "unavailable", label: "Unavailable" },
      { value: "details", label: "Details" },
      { value: "archived", label: "Archived" },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 240 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Buttons that don't fit wrap onto rows, divided by a line, so long or translated labels aren't cut off.",
      },
    },
  },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Display mode" }).getBoundingClientRect();
    for (const button of canvas.getAllByRole("button")) {
      const { left, right } = button.getBoundingClientRect();
      await expect(left).toBeGreaterThanOrEqual(group.left - 0.5);
      await expect(right).toBeLessThanOrEqual(group.right + 0.5);
    }
  },
};
