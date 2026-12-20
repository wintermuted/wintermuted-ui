import { useState } from "react";
import { Pagination } from "@wintermuted/ui-react";

export default function PaginationExample() {
  const [currentPage, setCurrentPage] = useState(6);
  return <>
    <p role="status">Selected page: {currentPage}</p>
    <Pagination currentPage={currentPage} totalPages={20} onPageChange={setCurrentPage}
      label="Example document pages" previousLabel="Previous page" nextLabel="Next page"
      pageLabel={(page, current) => `Page ${page}${current ? ", current page" : ""}`} />
  </>;
}
