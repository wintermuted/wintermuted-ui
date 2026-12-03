import React from "react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";

const examples = import.meta.glob<{ default: ComponentType }>("./reference/*Example.tsx", { eager: true });
for (const element of document.querySelectorAll<HTMLElement>("[data-reference-example]")) {
  const Example = examples[`./reference/${element.dataset.referenceExample}.tsx`]?.default;
  if (!Example) throw new Error(`Unknown reference example: ${element.dataset.referenceExample}`);
  createRoot(element).render(<Example />);
}
