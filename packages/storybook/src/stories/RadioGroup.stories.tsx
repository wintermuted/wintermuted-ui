import type { Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import { FieldGroup, RadioGroup, type RadioGroupProps } from "@wintermuted/ui-react";

function Example(args: RadioGroupProps) {
  const [, updateArgs] = useArgs<RadioGroupProps>();
  return (
    <FieldGroup label="Contact method" labelMode="group" hint="Choose one available method.">
      <RadioGroup
        {...args}
        onValueChange={(value, event) => {
          updateArgs({ value });
          args.onValueChange?.(value, event);
        }}
      />
    </FieldGroup>
  );
}

const meta = {
  title: "Components/Forms/RadioGroup",
  id: "components-radio-group",
  component: RadioGroup,
  render: Example,
  args: {
    name: "contact",
    value: "email",
    disabled: false,
    onValueChange: fn(),
    options: [
      { value: "email", label: "Email" },
      { value: "fax", label: "Fax", disabled: true },
      { value: "sms", label: "SMS" },
    ],
  },
  argTypes: {
    value: { control: "select", options: ["email", "sms"] },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof RadioGroup>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};
export const Disabled: Story = { args: { disabled: true } };
export const Invalid: Story = {
  render: (args) => (
    <FieldGroup
      label="Contact method"
      labelMode="group"
      hint="Choose one."
      error="A method is required."
    >
      <RadioGroup {...args} value={undefined} defaultValue={undefined} required />
    </FieldGroup>
  ),
};
