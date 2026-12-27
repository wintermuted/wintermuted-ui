import type { Meta, StoryObj } from "@storybook/react-vite";
import { Skeleton } from "@wintermuted/ui-react";

const meta = {
  title: "Components/Feedback/Skeleton",
  id: "components-skeleton",
  component: Skeleton,
  args: { width: "16rem", height: "1.5rem", shape: "rectangle", animated: true },
  argTypes: {
    width: { control: "text" },
    height: { control: "text" },
    shape: { control: "select", options: ["rectangle", "circle"] },
    animated: { control: "boolean" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Decorative, explicitly sized placeholder. Equal dimensions make circles. Pair a group with one separate loading status. Reduced motion preserves a static placeholder; layout shift depends on matching real content.",
      },
    },
  },
} satisfies Meta<typeof Skeleton>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};
export const Circle: Story = { args: { width: "3rem", height: "3rem", shape: "circle" } };
export const Static: Story = { args: { animated: false } };
