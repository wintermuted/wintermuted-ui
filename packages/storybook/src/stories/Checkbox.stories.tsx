import type { Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import { Checkbox, FieldGroup, type CheckboxProps } from "@wintermuted/ui-react";

function Example(args: CheckboxProps) {
  const [, updateArgs] = useArgs<CheckboxProps>();
  return <FieldGroup label="Accept terms" hint="Required before saving.">
    <Checkbox {...args} onChange={event => {
      updateArgs({ checked: event.currentTarget.checked });
      args.onChange?.(event);
    }} />
  </FieldGroup>;
}

const meta = {
  title: "Components/Forms/Checkbox", id: "components-checkbox", component: Checkbox, render: Example,
  args: { checked: false, disabled: false, required: true, name: "terms", value: "accepted", onChange: fn() },
  argTypes: { checked: { control: "boolean" }, disabled: { control: "boolean" }, required: { control: "boolean" } },
} satisfies Meta<typeof Checkbox>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};
export const Disabled: Story = { args: { checked: true, disabled: true } };
export const Uncontrolled: Story = {
  render: () => <form><FieldGroup label="Accept terms"><Checkbox name="terms" defaultChecked /></FieldGroup>
    <button type="reset">Reset preference</button></form>,
};
