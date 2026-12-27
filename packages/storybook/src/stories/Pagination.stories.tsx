import type { Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import { Pagination, type PaginationProps } from "@wintermuted/ui-react";

const meta = {
  title: "Components/Navigation/Pagination",
  id: "components-pagination",
  component: Pagination,
  render: function ControlledPagination(args) {
    const [, updateArgs] = useArgs<PaginationProps>();
    return (
      <Pagination
        {...args}
        onPageChange={(currentPage) => {
          updateArgs({ currentPage });
          args.onPageChange(currentPage);
        }}
      />
    );
  },
  args: {
    currentPage: 6,
    totalPages: 20,
    onPageChange: fn(),
    windowSize: 5,
    disabled: false,
    label: "Document pages",
    previousLabel: "Previous page",
    nextLabel: "Next page",
    pageLabel: (page, current) => `Page ${page}${current ? ", current page" : ""}`,
  },
  argTypes: {
    currentPage: { control: "number" },
    totalPages: { control: "number" },
    windowSize: { control: { type: "range", min: 1, max: 9, step: 1 } },
    disabled: { control: "boolean" },
    pageLabel: { control: false },
    locale: { control: "text" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "One-based controlled native-button pagination. Invalid values throw; zero pages requires currentPage=1 and renders nothing. Applications own count resets, data, announcements and fetching.",
      },
    },
  },
} satisfies Meta<typeof Pagination>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const First: Story = { args: { currentPage: 1 } };
export const Last: Story = { args: { currentPage: 20 } };
export const OnePage: Story = { args: { currentPage: 1, totalPages: 1 } };
export const ZeroPages: Story = { args: { currentPage: 1, totalPages: 0 } };
export const Disabled: Story = { args: { disabled: true } };
export const HugeCount: Story = {
  args: { currentPage: 4500000000000000, totalPages: Number.MAX_SAFE_INTEGER },
};
export const RTL: Story = {
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
};
export const ArabicDigits: Story = {
  args: {
    locale: "ar-EG",
    label: "صفحات المستند",
    previousLabel: "الصفحة السابقة",
    nextLabel: "الصفحة التالية",
    pageLabel: (page, current) =>
      `الصفحة ${new Intl.NumberFormat("ar-EG").format(page)}${current ? "، الصفحة الحالية" : ""}`,
  },
  decorators: [
    (Story) => (
      <div dir="rtl" lang="ar-EG">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "locale writes page numbers in that locale's digits. Without it, Pagination uses the document's lang.",
      },
    },
  },
};
export const Compact: Story = {
  decorators: [
    (Story) => (
      <div data-density="compact">
        <Story />
      </div>
    ),
  ],
};
export const Comfortable: Story = {
  decorators: [
    (Story) => (
      <div data-density="comfortable">
        <Story />
      </div>
    ),
  ],
};
export const Narrow: Story = { globals: { viewport: { value: "narrow", isRotated: false } } };
