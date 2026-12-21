import type { ReactElement } from "react";

import type { RankedBarListProps } from "../interfaces.js";

/**
 * Shows a list of items, each with a horizontal bar sized by its value relative to `maximum`.
 *
 * Items are shown in the order given. With no items, it shows `empty` in a group named by `label`
 * rather than an empty list. Throws a `RangeError` when `maximum` or a value is negative or not
 * finite, or when `minimumWidthPercent` is outside `0` to `100`.
 */
export function RankedBarList({
  items,
  label,
  heading,
  empty,
  maximum,
  minimumWidthPercent = 0,
}: RankedBarListProps): ReactElement {
  if (
    !Number.isFinite(maximum) ||
    maximum < 0 ||
    !Number.isFinite(minimumWidthPercent) ||
    minimumWidthPercent < 0 ||
    minimumWidthPercent > 100
  ) {
    throw new RangeError(
      "RankedBarList requires a nonnegative finite maximum and a minimum width between 0 and 100.",
    );
  }
  if (items.some((item) => !Number.isFinite(item.value) || item.value < 0)) {
    throw new RangeError("RankedBarList values must be finite and nonnegative.");
  }
  return (
    <div className="wm-ranked-list" role={items.length === 0 ? "group" : "list"} aria-label={label}>
      {heading && <p className="wm-ranked-heading">{heading}</p>}
      {items.length === 0 ? (
        <p className="wm-ranked-empty">{empty}</p>
      ) : (
        items.map((item) => (
          <div className="wm-ranked-item" role="listitem" key={item.id}>
            <div className="wm-ranked-item-header">
              {item.color && (
                <span
                  className="wm-ranked-chip"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
              )}
              <span className="wm-ranked-label">{item.label}</span>
              <span className="wm-ranked-count">{item.valueLabel}</span>
            </div>
            <div className="wm-ranked-track" aria-hidden="true">
              <div
                className="wm-ranked-fill"
                style={{
                  width: `${maximum > 0 ? Math.min(100, Math.max(minimumWidthPercent, (item.value / maximum) * 100)) : 0}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );
}
