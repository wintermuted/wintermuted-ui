import { icons } from "lucide";
import { enhanceIcons as enhance } from "./index.js";

/**
 * Replaces every `data-lucide` placeholder inside a root, and the root itself, with its Lucide
 * SVG from the full Lucide catalog.
 *
 * @throws `Error` if a placeholder names an icon that Lucide doesn't have.
 */
export function enhanceIcons(root: ParentNode): SVGElement[] {
  return enhance(root, icons);
}
