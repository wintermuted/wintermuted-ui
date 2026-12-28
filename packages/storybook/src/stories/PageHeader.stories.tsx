import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, PageHeader } from "@wintermuted/ui-react";

const meta = {
  title: "Components/Layout/PageHeader",
  id: "components-pageheader",
  component: PageHeader,
  args: {
    title: "Documents",
    description: "Browse and manage shared documents.",
    action: <Button>Create document</Button>,
  },
  argTypes: {
    action: { control: false },
    icon: { control: false },
    classNames: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "A page header using canonical view-header styles. Its title is an h1 unless `headingLevel` sets another level. Copy, optional decorative icon and actions belong to the application.",
      },
    },
  },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};
export const TitleOnly: Story = { args: { description: undefined, action: undefined } };
export const SectionLevel: Story = {
  args: { headingLevel: 2, title: "Project documentation" },
  parameters: {
    docs: {
      description: {
        story:
          "An h2 title for a header inside content that already has an h1, such as a dialog or an embedded example. It keeps the page header's title style.",
      },
    },
  },
};
export const LongTitle: Story = {
  args: { title: "Shared documents and reference materials for the entire organization" },
};
export const Narrow: Story = {
  args: LongTitle.args,
  globals: { viewport: { value: "narrow", isRotated: false } },
  parameters: {
    docs: {
      description: {
        story:
          "390px Canvas: the long title wraps and the action remains reachable without horizontal scrolling.",
      },
    },
  },
};
export const Wide: Story = {
  args: LongTitle.args,
  globals: { viewport: { value: "wide", isRotated: false } },
  parameters: {
    docs: {
      description: {
        story:
          "1280px Canvas: the same title, description and action use the available horizontal space.",
      },
    },
  },
};
