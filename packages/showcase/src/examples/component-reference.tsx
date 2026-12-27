import React from "react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";

const examples = import.meta.glob<{ default: ComponentType<{ headingLevel?: 2 | 3 | 4 | 5 | 6 }> }>(
  "./reference/*Example.tsx",
);

/** Returns the heading level one below the heading of the section that holds the example, from 2 to 6. */
function childHeadingLevel(element: HTMLElement) {
  const heading = element
    .closest("section")
    ?.querySelector(":scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5");
  return (heading ? Number(heading.tagName[1]) + 1 : 2) as 2 | 3 | 4 | 5 | 6;
}
for (const element of document.querySelectorAll<HTMLElement>("[data-reference-example]")) {
  // The integrated theme specimen is portaled from the page's existing provider.
  if (
    element.dataset.referenceExample === "ThemeExample" &&
    document.getElementById("react-showcase")
  )
    continue;
  const load = examples[`./reference/${element.dataset.referenceExample}.tsx`];
  if (!load) throw new Error(`Unknown reference example: ${element.dataset.referenceExample}`);
  void load()
    .then(({ default: Example }) => {
      createRoot(element, { identifierPrefix: element.dataset.referenceExample }).render(
        <Example headingLevel={childHeadingLevel(element)} />,
      );
    })
    .catch((error: unknown) => {
      console.error(`Unable to load reference example: ${element.dataset.referenceExample}`, error);
      element.setAttribute("role", "alert");
      element.textContent =
        "Unable to load the interactive React example. Reload to retry; its source remains available below.";
    });
}
