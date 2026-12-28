import { useState } from "react";
import { FieldGroup, Input, ListGroup, ListItem, Pagination } from "@wintermuted/ui-react";
import { documents } from "./sample-data";

/** Lets the user search the sample documents and page through the results, two at a time. */
export function PaginatedList() {
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 2;
  const results = documents.filter((record) =>
    record.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const totalPages = Math.ceil(results.length / pageSize);
  const visible = results.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  return (
    <section aria-label="Paginated document library">
      <FieldGroup label="Search paginated documents">
        <Input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setCurrentPage(1);
          }}
        />
      </FieldGroup>
      <p role="status">
        {totalPages ? `Page ${currentPage} of ${totalPages}` : "No matching documents."}
      </p>
      {visible.length > 0 && (
        <ListGroup>
          {visible.map((record) => (
            <ListItem key={record.id}>{record.title}</ListItem>
          ))}
        </ListGroup>
      )}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        label="Document list pages"
        previousLabel="Previous document page"
        nextLabel="Next document page"
        pageLabel={(page, current) => `Page ${page}${current ? ", current page" : ""}`}
      />
    </section>
  );
}
