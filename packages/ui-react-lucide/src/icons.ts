import { icons as catalog } from "lucide";
import type { LucideIconNode } from "./components/LucideIcon.js";

/** The full Lucide icon catalog, keyed by Pascal-case icon name, for use with `LucideIcon`. */
export const icons: Readonly<Record<string, LucideIconNode>> = catalog;
