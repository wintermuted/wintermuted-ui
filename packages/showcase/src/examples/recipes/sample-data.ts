/** The sample documents shown by the document recipes. */
export const documents = [
  { id: "getting-started", title: "Getting started with your workspace", category: "guide" },
  { id: "sharing", title: "Sharing a reading list", category: "guide" },
  { id: "shortcuts", title: "Keyboard shortcuts reference", category: "reference" },
  { id: "preferences", title: "Notification preferences reference", category: "reference" },
] as const;

/** The sample invoices shown by the invoice table recipe, with totals in US dollars. */
export const invoices = [
  { id: "inv-104", customer: "Willow Studio", total: 240 },
  { id: "inv-102", customer: "Cedar Workshop", total: 85.5 },
  { id: "inv-103", customer: "Maple Collective", total: 120 },
  { id: "inv-101", customer: "Cedar Workshop", total: 120 },
] as const;

/**
 * The locale the English showcase and Storybook pass to the invoice table recipe, where an
 * application passes its active locale.
 */
export const locale = "en-US";
