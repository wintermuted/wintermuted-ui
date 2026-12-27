import { forwardRef } from "react";
import type { TableProps } from "../interfaces.js";
import { cx } from "../utils.js";

/**
 * Shows a themed table.
 *
 * When `responsive` is set, the table is wrapped in a focusable region that scrolls sideways on
 * narrow screens.
 */
export const Table = forwardRef<HTMLTableElement, TableProps>(function Table(
  { responsive = false, regionLabel, className, ...props },
  ref,
) {
  const table = <table {...props} ref={ref} className={cx("wm-table", className)} />;
  return responsive ? (
    <div
      className="wm-table-responsive"
      tabIndex={0}
      role="region"
      aria-label={regionLabel || props["aria-label"] || "Scrollable table"}
    >
      {table}
    </div>
  ) : (
    table
  );
});
