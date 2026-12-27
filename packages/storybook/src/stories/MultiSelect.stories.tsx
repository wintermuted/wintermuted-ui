import { useId } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { expect, fn } from "storybook/test";
import { MultiSelect, type MultiSelectProps } from "@wintermuted/ui-react-select";

interface Option {
  value: string;
  label: string;
}
type SelectArgs = MultiSelectProps<Option, true>;

const options: Option[] = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "documentation", label: "Documentation" },
];

// The menu's message, not the visually hidden status that repeats it for screen readers.
const inMenu = { selector: "[id$='-listbox'] *" };

const groupedOptions = [
  {
    label: "Product",
    options: [
      { value: "design", label: "Design" },
      { value: "research", label: "Research" },
    ],
  },
  { label: "Delivery", options: [options[1], options[2]] },
];

function MultiSelectExample(args: SelectArgs) {
  const id = useId();
  const [, updateArgs] = useArgs<SelectArgs>();
  return (
    <div className="wm-storybook-field">
      <label htmlFor={id}>Project teams</label>
      <MultiSelect<Option, true>
        {...args}
        inputId={id}
        onChange={(value, action) => {
          updateArgs({ value });
          args.onChange?.(value, action);
        }}
      />
    </div>
  );
}

const meta = {
  title: "Components/Forms/MultiSelect",
  id: "components-multiselect",
  render: MultiSelectExample,
  args: {
    options,
    value: [],
    placeholder: "Choose teams",
    isDisabled: false,
    onChange: fn(),
  },
  argTypes: {
    options: { control: false },
    value: {
      control: "object",
      description: "Selected option objects; selections also update Controls.",
    },
    placeholder: { control: "text" },
    isDisabled: { control: "boolean" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The standalone react-select integration, imported from @wintermuted/ui-react-select with a required react-select peer. The example adds an associated label and typed multi-selection options.",
      },
    },
  },
} satisfies Meta<SelectArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Selected: Story = { args: { value: [options[0], options[1]] } };
export const Disabled: Story = { args: { value: [options[0]], isDisabled: true } };
export const GroupedOptions: Story = {
  args: { options: groupedOptions },
  parameters: {
    docs: {
      description: {
        story:
          "Options grouped under headings. The play opens the menu, so the every-story axe scan checks the headings' contrast.",
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Project teams" }));
    await expect(await canvas.findByText("Product")).toBeVisible();
    await expect(canvas.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
  },
};
export const NoMatchingOptions: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A search that matches nothing. The menu shows only its message, so it isn't exposed as a list box. react-select's own live region announces the empty results, so the status stays empty.",
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("combobox", { name: "Project teams" }), "Marketing");
    await expect(await canvas.findByText("No options", inMenu)).toBeVisible();
    await expect(canvas.queryByRole("listbox")).toBeNull();
    await expect(canvas.getByRole("status")).toHaveTextContent("");
  },
};
export const NoOptions: Story = {
  args: { options: [] },
  parameters: {
    docs: {
      description: {
        story:
          "A source with no options. react-select doesn't announce this, so a visually hidden status repeats the menu's message for screen readers.",
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Project teams" }));
    await expect(await canvas.findByText("No options", inMenu)).toBeVisible();
    await expect(canvas.queryByRole("listbox")).toBeNull();
    await expect(canvas.getByRole("status")).toHaveTextContent("No options");
  },
};
export const Loading: Story = {
  args: { options: [], isLoading: true },
  parameters: {
    docs: {
      description: {
        story:
          "Options that are still loading. The menu shows only its loading message, so it isn't exposed as a list box, and a visually hidden status announces it.",
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Project teams" }));
    await expect(await canvas.findByText("Loading...", inMenu)).toBeVisible();
    await expect(canvas.queryByRole("listbox")).toBeNull();
    await expect(canvas.getByRole("status")).toHaveTextContent("Loading...");
  },
};
