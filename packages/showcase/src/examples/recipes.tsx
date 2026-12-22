import { createRoot } from "react-dom/client";
import { SettingsForm } from "./recipes/SettingsForm";
import { DocumentFilters } from "./recipes/DocumentFilters";
import { PaginatedList } from "./recipes/PaginatedList";
import { InvoiceTable } from "./recipes/InvoiceTable";
import { DestructiveConfirmation } from "./recipes/DestructiveConfirmation";
import { StressWorkspace } from "./recipes/StressWorkspace";
import { documents, invoices } from "./recipes/sample-data";

const examples = [
  ["settings-recipe", <SettingsForm />],
  ["search-recipe", <DocumentFilters documents={documents} />],
  ["pagination-recipe", <PaginatedList />],
  ["table-recipe", <InvoiceTable invoices={invoices} />],
  ["confirmation-recipe", <DestructiveConfirmation />],
  ["stress-recipe", <StressWorkspace narrow compact />],
] as const;

for (const [id, example] of examples) {
  const root = document.getElementById(id);
  if (!root) throw new Error(`Missing recipe root: ${id}`);
  createRoot(root).render(example);
}
