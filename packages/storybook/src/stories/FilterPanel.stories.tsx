import type { Meta, StoryObj } from "@storybook/react-vite";
import { FieldGroup, FilterPanel, Input, Select } from "@wintermuted/ui-react";

const meta = {
  title: "Components/Forms/FilterPanel",
  id: "components-filterpanel",
  component: FilterPanel,
  args: {
    labels: {
      toggle: "Refine",
      panel: "Document filters",
      title: "Refine documents",
      dismiss: "Dismiss refinement",
      close: "Close refinement",
    },
    search: <Input aria-label="Find documents" placeholder="Find documents" />,
    summary: "Showing all documents",
    children: (
      <>
        <FieldGroup label="Owner">
          <Input defaultValue="Ada" />
        </FieldGroup>
        <FieldGroup label="Document type">
          <Select defaultValue="all">
            <option value="all">All types</option>
            <option value="notes">Notes</option>
          </Select>
        </FieldGroup>
      </>
    ),
  },
  argTypes: {
    search: { control: false },
    children: { control: false },
    classNames: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Responsive, non-modal disclosure: inline above 48rem and expandable at or below it. Inputs stay mounted; Escape, close and scrim restore toggle focus. No focus trap or scroll lock. Use the Narrow, Wide, At Breakpoint and Above Breakpoint Canvas stories for reproducible viewport sizes; Playground remains freely resizable.",
      },
    },
  },
} satisfies Meta<typeof FilterPanel>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};
export const Narrow: Story = {
  globals: { viewport: { value: "narrow", isRotated: false } },
  parameters: {
    docs: {
      description: {
        story:
          "390px Canvas: open Refine to edit the mounted fields, then dismiss with Escape, Close refinement or the scrim. Search remains available while filters are collapsed.",
      },
    },
  },
};
export const Wide: Story = {
  globals: { viewport: { value: "wide", isRotated: false } },
  parameters: {
    docs: {
      description: {
        story: "1280px Canvas: filters are inline without a disclosure toggle or scrim.",
      },
    },
  },
};
export const AtBreakpoint: Story = {
  globals: { viewport: { value: "filterBreakpoint", isRotated: false } },
  parameters: {
    docs: {
      description: {
        story:
          "768px Canvas: the inclusive width <= 48rem query still uses the narrow disclosure layout at the default 16px browser font size.",
      },
    },
  },
};
export const AboveBreakpoint: Story = {
  globals: { viewport: { value: "filterInline", isRotated: false } },
  parameters: {
    docs: {
      description: {
        story:
          "769px Canvas: one CSS pixel above the breakpoint, fields are inline and the toggle is hidden.",
      },
    },
  },
};
