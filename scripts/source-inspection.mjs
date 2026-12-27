import { parse } from "@babel/parser";

export const syntax = (source) =>
  parse(source, { sourceType: "module", plugins: ["jsx", "typescript"] }).program;

export function walk(node, visit) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) return node.forEach((child) => walk(child, visit));
  if (node.type) visit(node);
  for (const [key, value] of Object.entries(node)) {
    if (!["loc", "start", "end", "extra"].includes(key)) walk(value, visit);
  }
}
