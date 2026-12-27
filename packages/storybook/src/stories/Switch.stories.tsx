import type { Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import { FieldGroup, Switch, type SwitchProps } from "@wintermuted/ui-react";

function Example(args: SwitchProps) {
  const [, updateArgs] = useArgs<SwitchProps>();
  return (
    <Switch
      {...args}
      onChange={(event) => {
        updateArgs({ checked: event.currentTarget.checked });
        args.onChange?.(event);
      }}
    />
  );
}

const meta = {
  title: "Components/Forms/Switch",
  id: "components-switch",
  component: Switch,
  render: Example,
  args: { label: "Email notifications", checked: false, disabled: false, onChange: fn() },
  argTypes: {
    label: { control: "text" },
    checked: { control: "boolean" },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Switch>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};
export const Disabled: Story = { args: { checked: true, disabled: true } };
export const FieldValidation: Story = {
  render: () => (
    <FieldGroup
      label="Email notifications"
      hint="Use this device's preference."
      error="Confirm your preference."
    >
      <Switch defaultChecked />
    </FieldGroup>
  ),
};
