import { icons } from "lucide";
import { enhanceIcons as enhance } from "./index.js";

export function enhanceIcons(root: ParentNode): SVGElement[] {
  return enhance(root, icons);
}
