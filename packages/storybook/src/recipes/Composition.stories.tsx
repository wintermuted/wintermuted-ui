import type { Meta, StoryObj } from "@storybook/react-vite";
import { SettingsForm } from "../../../showcase/src/examples/recipes/SettingsForm";
import { DocumentFilters } from "../../../showcase/src/examples/recipes/DocumentFilters";
import { PaginatedList } from "../../../showcase/src/examples/recipes/PaginatedList";
import { InvoiceTable } from "../../../showcase/src/examples/recipes/InvoiceTable";
import { DestructiveConfirmation } from "../../../showcase/src/examples/recipes/DestructiveConfirmation";
import { documents, invoices, locale } from "../../../showcase/src/examples/recipes/sample-data";

const meta = {
  title: "Recipes/Composition",
  id: "recipes-composition",
  parameters: {
    docs: {
      description: {
        component:
          "Shared showcase recipes using public workspace imports and application-owned state. Demo actions affect only the current mounted example. See docs/recipes.md for complete sources and persistence boundaries.",
      },
      story: { inline: false, height: "640px" },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Settings: Story = { render: () => <SettingsForm /> };
export const SettingsSaveFailure: Story = {
  render: () => (
    <SettingsForm
      onSave={async () => {
        throw new Error("Demo save failure");
      }}
    />
  ),
};
export const SearchableList: Story = { render: () => <DocumentFilters documents={documents} /> };
export const PaginatedDocumentList: Story = { render: () => <PaginatedList /> };
export const EmptyList: Story = { render: () => <DocumentFilters documents={[]} /> };
export const SortableTable: Story = {
  render: () => <InvoiceTable invoices={invoices} locale={locale} />,
};
export const EmptyTable: Story = { render: () => <InvoiceTable invoices={[]} locale={locale} /> };
export const DestructiveConfirmationFlow: Story = { render: () => <DestructiveConfirmation /> };
export const DeleteFailure: Story = {
  render: () => (
    <DestructiveConfirmation
      onDelete={async () => {
        throw new Error("Demo delete failure");
      }}
    />
  ),
};
