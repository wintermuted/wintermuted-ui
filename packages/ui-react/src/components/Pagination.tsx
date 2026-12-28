import { forwardRef } from "react";
import type { PaginationProps } from "../interfaces.js";
import { cx, formatNumber } from "../utils.js";

// A decorative glyph, not text: gaps are hidden from screen readers.
const gapGlyph = "\u2026";

/**
 * Shows previous and next buttons and a window of page buttons, with the first and last pages
 * always shown.
 *
 * Page numbers are written in the digits of `locale`, which defaults to the document's `lang`.
 *
 * Renders nothing when there are no pages. Throws a `RangeError` when the page numbers aren't safe
 * integers, `currentPage` is outside `1` to `totalPages` (or isn't `1` when there are no pages), or
 * `windowSize` isn't an integer from `1` to `9`.
 */
export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination(
  {
    currentPage,
    totalPages,
    onPageChange,
    label,
    previousLabel,
    nextLabel,
    pageLabel,
    windowSize = 5,
    disabled = false,
    locale,
    className,
    ...props
  },
  ref,
) {
  if (
    !Number.isSafeInteger(totalPages) ||
    totalPages < 0 ||
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1 ||
    currentPage > Math.max(1, totalPages) ||
    !Number.isInteger(windowSize) ||
    windowSize < 1 ||
    windowSize > 9
  ) {
    throw new RangeError(
      "Pagination requires safe integer pages within bounds and windowSize in 1..9; zero pages requires currentPage=1.",
    );
  }
  if (totalPages === 0) return null;

  const size = Math.min(windowSize, totalPages);
  const start = Math.max(1, Math.min(currentPage - Math.floor(size / 2), totalPages - size + 1));
  const end = start + size - 1;
  const pages: number[] = [];
  if (start > 1) pages.push(1);
  for (let offset = 0; offset < size; offset++) pages.push(start + offset);
  if (end < totalPages) pages.push(totalPages);

  function change(page: number): void {
    if (!disabled && page !== currentPage) onPageChange(page);
  }
  return (
    <nav {...props} ref={ref} className={cx("wm-pagination", className)} aria-label={label}>
      <button
        type="button"
        className="wm-pagination-button"
        aria-label={previousLabel}
        disabled={disabled || currentPage === 1}
        onClick={() => change(currentPage - 1)}
      >
        <svg
          className="wm-pagination-icon"
          viewBox="0 0 16 16"
          width="16"
          height="16"
          aria-hidden="true"
          focusable="false"
        >
          <path d="m10 3-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      {pages.map((page, index) => (
        <span className="wm-pagination-item" key={page}>
          {index > 0 && page - pages[index - 1] > 1 && (
            <span className="wm-pagination-ellipsis" aria-hidden="true">
              {gapGlyph}
            </span>
          )}
          <button
            type="button"
            className="wm-pagination-button"
            aria-label={pageLabel(page, page === currentPage)}
            aria-current={page === currentPage ? "page" : undefined}
            disabled={disabled}
            onClick={() => change(page)}
          >
            {formatNumber(page, locale, { useGrouping: false })}
          </button>
        </span>
      ))}
      <button
        type="button"
        className="wm-pagination-button"
        aria-label={nextLabel}
        disabled={disabled || currentPage === totalPages}
        onClick={() => change(currentPage + 1)}
      >
        <svg
          className="wm-pagination-icon"
          viewBox="0 0 16 16"
          width="16"
          height="16"
          aria-hidden="true"
          focusable="false"
        >
          <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </nav>
  );
});
