import { useState } from "react";
import { SortableTableHeader, Table } from "@wintermuted/ui-react";

/** An invoice row in the table. */
type Invoice = {
  /** The unique invoice id, used to order rows with equal sort values. */
  id: string;
  /** The customer name. */
  customer: string;
  /** The invoice total, in US dollars. */
  total: number;
};
/** The column the table can be sorted by. */
type SortKey = "customer" | "total";
/** The current sort of the table. */
type Sort = {
  /** The column the rows are sorted by. */
  key: SortKey;
  /** The sort order: ascending (`asc`) or descending (`desc`). */
  direction: "asc" | "desc";
};

/** Shows invoices in a table that the user can sort by customer or total. */
export function InvoiceTable({ invoices }: { invoices: readonly Invoice[] }) {
  const [sort, setSort] = useState<Sort>({ key: "customer", direction: "asc" });
  const rows = [...invoices].sort((left, right) => {
    const comparison = sort.key === "total"
      ? left.total - right.total : left.customer.localeCompare(right.customer, "en");
    return (sort.direction === "asc" ? comparison : -comparison)
      || left.id.localeCompare(right.id, "en");
  });
  // oxlint-disable-next-line wintermuted-i18n/active-locale -- The showcase is English documentation, so its sample invoices are formatted in US English. https://github.com/wintermuted/wintermuted-ui/issues/168
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  function selectColumn(key: SortKey) {
    setSort({ key, direction: "asc" });
  }
  function reverseColumn(key: SortKey) {
    setSort(current => ({
      key, direction: current.key === key && current.direction === "desc" ? "asc" : "desc",
    }));
  }

  return <Table responsive aria-label="Invoices">
    <caption>Invoices in US dollars</caption>
    <thead><tr>
      {(["customer", "total"] as const).map(key => {
        const next = sort.key === key && sort.direction === "desc" ? "ascending" : "descending";
        const label = key === "customer" ? "Customer" : "Total";
        return <SortableTableHeader key={key} column={key} label={label}
          active={sort.key === key} direction={sort.direction}
          onSort={selectColumn} onDirection={reverseColumn}
          directionLabel={`Sort ${label.toLowerCase()} ${next}`}
          directionIcon={<span aria-hidden="true">{next === "ascending" ? "+" : "-"}</span>} />;
      })}
    </tr></thead>
    <tbody>
      {rows.map(invoice => <tr key={invoice.id}>
        <th scope="row">{invoice.customer}</th><td>{money.format(invoice.total)}</td>
      </tr>)}
      {rows.length === 0 ? <tr><td colSpan={2}>No invoices available.</td></tr> : null}
    </tbody>
  </Table>;
}
