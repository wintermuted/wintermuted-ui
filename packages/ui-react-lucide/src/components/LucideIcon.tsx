import { createElement, forwardRef, type SVGProps } from "react";

/** Trusted application-supplied Lucide icon data, not arbitrary user markup. */
export type LucideIconNode = [tag: string, attributes: Record<string, string | number>][];

/** Props for {@link LucideIcon}. Other SVG attributes are passed to the `svg` element. */
export interface LucideIconProps extends Omit<
  SVGProps<SVGSVGElement>,
  "children" | "dangerouslySetInnerHTML"
> {
  /** The icon to draw, such as an entry of the Lucide `icons` catalog. */
  icon: LucideIconNode;
}

/**
 * Shows a Lucide icon as an inline SVG.
 *
 * The icon is hidden from assistive technology unless it gets an `aria-label` or
 * `aria-labelledby`, in which case it is exposed as an image.
 */
export const LucideIcon = forwardRef<SVGSVGElement, LucideIconProps>(function LucideIcon(
  { icon, className, "aria-label": label, "aria-labelledby": labelledBy, ...props },
  ref,
) {
  const named = Boolean(label || labelledBy);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      aria-hidden={named ? undefined : true}
      role={named ? "img" : undefined}
      {...props}
      aria-label={label}
      aria-labelledby={labelledBy}
      className={["lucide", className].filter(Boolean).join(" ")}
      ref={ref}
    >
      {icon.map(([tag, attributes], index) => createElement(tag, { ...attributes, key: index }))}
    </svg>
  );
});
