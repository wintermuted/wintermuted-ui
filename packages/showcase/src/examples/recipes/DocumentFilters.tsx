import { useState } from "react";
import {
  Button,
  FacetFilter,
  FieldGroup,
  FilterPanel,
  Input,
  ListGroup,
  ListItem,
} from "@wintermuted/ui-react";

/** The category a document belongs to. */
type Category = "guide" | "reference";
/** A document that can be searched and filtered. */
type DocumentRecord = {
  /** The unique id of the document. */
  id: string;
  /** The document title, which the search matches against. */
  title: string;
  /** The category the document is filtered by. */
  category: Category;
};
const categories: readonly { value: Category; label: string }[] = [
  { value: "guide", label: "Guides" },
  { value: "reference", label: "References" },
];

/** Lets the user search documents by title and filter them by category, and shows the matches. */
export function DocumentFilters({ documents }: { documents: readonly DocumentRecord[] }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Category[]>([]);
  const searchResults = documents.filter((record) =>
    record.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const options = categories.map((category) => {
    const count = searchResults.filter((record) => record.category === category.value).length;
    return { ...category, count, disabled: count === 0 && !selected.includes(category.value) };
  });
  const results = searchResults.filter(
    (record) => selected.length === 0 || selected.includes(record.category),
  );

  return (
    <section aria-label="Document library">
      <FilterPanel
        labels={{
          toggle: "Show filters",
          panel: "Document filters",
          title: "Filter documents",
          dismiss: "Dismiss filters",
          close: "Close filters",
        }}
        search={
          <FieldGroup label="Search documents">
            <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </FieldGroup>
        }
        summary={
          <p role="status">
            {results.length} {results.length === 1 ? "document" : "documents"} found
          </p>
        }
      >
        <FacetFilter<Category>
          label="Category"
          options={options}
          selected={selected}
          onChange={setSelected}
          available={documents.length > 0}
          emptyLabel="No categories available."
          reset={{
            label: "All categories",
            count: searchResults.length,
            selected: selected.length === 0,
            onSelect: () => setSelected([]),
          }}
          moreLabel="Show more categories"
          fewerLabel="Show fewer categories"
        />
      </FilterPanel>
      {results.length ? (
        <ListGroup>
          {results.map((record) => (
            <ListItem key={record.id}>{record.title}</ListItem>
          ))}
        </ListGroup>
      ) : (
        <p>No matching documents.</p>
      )}
      <Button
        variant="secondary"
        disabled={!query && selected.length === 0}
        onClick={() => {
          setQuery("");
          setSelected([]);
        }}
      >
        Clear search and filters
      </Button>
    </section>
  );
}
