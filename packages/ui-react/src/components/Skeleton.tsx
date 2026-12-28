import { forwardRef } from "react";
import type { SkeletonProps } from "../interfaces.js";
import { cx } from "../utils.js";

/** Shows a placeholder shape, hidden from screen readers, while content loads. */
export const Skeleton = forwardRef<HTMLSpanElement, SkeletonProps>(function Skeleton(
  { width, height, shape = "rectangle", animated = true, className, style, id, title },
  ref,
) {
  return (
    <span
      ref={ref}
      id={id}
      title={title}
      aria-hidden="true"
      className={cx(
        "wm-skeleton",
        shape === "circle" && "wm-skeleton-circle",
        animated && "wm-skeleton-animated",
        className,
      )}
      style={{ ...style, width, height }}
    />
  );
});
