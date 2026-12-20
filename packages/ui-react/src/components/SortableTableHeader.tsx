import type { ReactElement } from "react";

import type { SortableTableHeaderProps } from "../interfaces.js";

/**
 * Shows a table column header with a button that sorts by the column and a button that switches the
 * sort direction.
 *
 * The header's `aria-sort` reflects the direction while the column is active.
 */
export function SortableTableHeader<Key extends string>({
  column,
  label,
  active,
  direction,
  onSort,
  onDirection,
  directionLabel,
  directionIcon,
}: SortableTableHeaderProps<Key>): ReactElement {
  return (
    <th
      scope="col"
      aria-sort={active ? (direction === "asc" ? "ascending" : "descending") : "none"}
    >
      <div className="wm-sort-head">
        <button
          type="button"
          className={`wm-sort-btn${active ? " is-active" : ""}`}
          onClick={() => onSort(column)}
        >
          {label}
        </button>
        <button
          type="button"
          className={`wm-sort-dir-btn${active ? " is-active" : ""}`}
          aria-label={directionLabel}
          onClick={() => onDirection(column)}
        >
          {directionIcon}
        </button>
      </div>
    </th>
  );
}
