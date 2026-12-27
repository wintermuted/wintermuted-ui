import { createElement, forwardRef } from "react";
import type * as React from "react";
import type { Primitive } from "./interfaces.js";
import { cx } from "./utils.js";

/**
 * Creates a polymorphic component that renders an element with a fixed base class.
 *
 * The component forwards its ref, adds any `className` after the base class, and renders the
 * element named by its `as` prop instead of `tag` when one is given.
 *
 * @param tag - The element or component rendered when `as` is left out.
 * @param baseClass - The class name every rendered element gets.
 */
export function primitive<Default extends React.ElementType>(
  tag: Default,
  baseClass: string,
): Primitive<Default> {
  // forwardRef erases the relationship between `as`, native props, and the ref.
  return forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement> & { as?: React.ElementType }>(
    function Primitive({ as = tag, className, ...props }, ref) {
      return createElement(as, { ...props, ref, className: cx(baseClass, className) });
    },
  ) as Primitive<Default>;
}
