// Best-practice page-structure rules (#230), run in a separate pass from the WCAG rules.
export const pageStructureOptions = {
  runOnly: {
    type: "rule",
    values: [
      "page-has-heading-one",
      "heading-order",
      "landmark-one-main",
      "landmark-no-duplicate-main",
      "landmark-unique",
    ],
  },
};
