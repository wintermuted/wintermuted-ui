import { createElement, type IconNode } from "lucide";

/** Lucide icons keyed by name, in kebab case (`arrow-right`) or Pascal case (`ArrowRight`). */
export type IconRegistry = Readonly<Record<string, IconNode>>;

/**
 * Replaces placeholders only inside root. Supply just the icons your application uses.
 *
 * @throws `Error` if a placeholder names an icon that isn't in `icons`. No placeholder is
 *   replaced in that case.
 */
export function enhanceIcons(root: ParentNode, icons: IconRegistry): SVGElement[] {
  const selector = "[data-lucide]:not(svg)";
  const nodes = [
    ...(root.nodeType === 1 && (root as Element).matches(selector) ? [root as Element] : []),
    ...root.querySelectorAll<Element>(selector),
  ];
  const resolved = nodes.map((node) => {
    const name = node.getAttribute("data-lucide") ?? "";
    const key = name.replace(/(^|-)([a-z0-9])/g, (_, _separator: string, letter: string) =>
      letter.toUpperCase(),
    );
    const icon = Object.hasOwn(icons, name)
      ? icons[name]
      : Object.hasOwn(icons, key)
        ? icons[key]
        : undefined;
    if (!icon)
      throw new Error(
        `Wintermuted Lucide: unregistered icon "${name}". Supply it in the icon registry.`,
      );
    return { node, name, icon };
  });
  return resolved.map(({ node, name, icon }) => {
    const attributes = Object.fromEntries(
      Array.from(node.attributes, (attribute) => [attribute.name, attribute.value]),
    );
    const svg = createElement([
      "svg",
      {
        xmlns: "http://www.w3.org/2000/svg",
        width: "24",
        height: "24",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        ...attributes,
      },
      icon,
    ]);
    svg.classList.add("lucide", `lucide-${name}`);
    if (!svg.hasAttribute("focusable")) svg.setAttribute("focusable", "false");
    if (
      !svg.hasAttribute("aria-hidden") &&
      !svg.hasAttribute("aria-label") &&
      !svg.hasAttribute("aria-labelledby")
    ) {
      svg.setAttribute("aria-hidden", "true");
    }
    if (
      !svg.hasAttribute("role") &&
      (svg.hasAttribute("aria-label") || svg.hasAttribute("aria-labelledby"))
    ) {
      svg.setAttribute("role", "img");
    }
    node.replaceWith(svg);
    return svg;
  });
}
