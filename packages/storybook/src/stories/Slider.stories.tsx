import type { Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import { Button, FieldGroup, Slider, type SliderProps } from "@wintermuted/ui-react";

function Example(args: SliderProps) {
  const [, updateArgs] = useArgs<SliderProps>();
  return (
    <FieldGroup label="Volume" hint={`Current volume: ${args.value}%`}>
      <Slider
        {...args}
        onChange={(event) => {
          updateArgs({ value: event.currentTarget.valueAsNumber });
          args.onChange?.(event);
        }}
      />
    </FieldGroup>
  );
}

const meta = {
  title: "Components/Forms/Slider",
  id: "components-slider",
  component: Slider,
  render: Example,
  args: { value: 25, min: 0, max: 100, step: 5, disabled: false, onChange: fn() },
  argTypes: {
    value: { control: "number" },
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Slider>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};
export const Disabled: Story = { args: { disabled: true } };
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
          "Native RTL range keys and thumb direction are retained; the progress fill follows the thumb. Windows forced-colors uses native range appearance with visible focus.",
      },
    },
  },
};
export const Uncontrolled: Story = {
  render: () => (
    <form style={{ display: "grid", gap: "var(--wm-space-3)", justifyItems: "start" }}>
      <FieldGroup label="Volume" hint="Reset restores 25%.">
        <Slider defaultValue={25} min={0} max={100} step={5} />
      </FieldGroup>
      <Button type="reset" variant="secondary">
        Reset volume
      </Button>
    </form>
  ),
};
