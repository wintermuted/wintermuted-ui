import type { Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import { FieldGroup, Textarea, type TextareaProps } from "@wintermuted/ui-react";

function Example(args: TextareaProps) {
  const [, updateArgs] = useArgs<TextareaProps>();
  return (
    <FieldGroup label="Project notes" hint="Include any context for your team.">
      <Textarea
        {...args}
        onChange={(event) => {
          updateArgs({ value: event.currentTarget.value });
          args.onChange?.(event);
        }}
      />
    </FieldGroup>
  );
}

const meta = {
  title: "Components/Forms/Textarea",
  id: "components-textarea",
  component: Textarea,
  render: Example,
  args: { value: "", rows: 4, placeholder: "Add notes", disabled: false, onChange: fn() },
  argTypes: {
    value: { control: "text" },
    rows: { control: "number" },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Textarea>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};
export const Disabled: Story = { args: { value: "Notes unavailable", disabled: true } };
export const Invalid: Story = {
  render: (args) => (
    <FieldGroup label="Project notes" hint="Up to 200 characters." error="Shorten these notes.">
      <Textarea {...args} />
    </FieldGroup>
  ),
  args: { value: "Notes need revision", readOnly: true },
};
