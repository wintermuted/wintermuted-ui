import React from "react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";

const examples = import.meta.glob<{ default: ComponentType }>("./reference/*Example.tsx");
for (const element of document.querySelectorAll<HTMLElement>("[data-reference-example]")) {
  // The integrated theme specimen is portaled from the page's existing provider.
  if (element.dataset.referenceExample === "ThemeExample" && document.getElementById("react-showcase")) continue;
  const load = examples[`./reference/${element.dataset.referenceExample}.tsx`];
  if (!load) throw new Error(`Unknown reference example: ${element.dataset.referenceExample}`);
  void load().then(({ default: Example }) => {
    createRoot(element, { identifierPrefix: element.dataset.referenceExample }).render(<Example />);
  }).catch((error: unknown) => {
    console.error(`Unable to load reference example: ${element.dataset.referenceExample}`, error);
    element.setAttribute("role", "alert");
    element.textContent = "Unable to load the interactive React example. Reload to retry; its source remains available below.";
  });
}
