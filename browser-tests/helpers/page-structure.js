// Best-practice page-structure rules (#230). They run in a separate pass, so the one exclusion
// below can't hide a WCAG failure.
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
// PageHeader always renders an h1 (#270), so the section heading after an embedded PageHeader
// demo skips levels. axe orders every heading on the page, so the demo h1 itself can't be excluded.
export const pageStructureContext = {
  exclude: [[".docs-main section:has(.wm-page-header h1) + section > [data-docs-heading]"]],
};
