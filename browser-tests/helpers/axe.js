// The WCAG 2.2 Level AA axe policy for every page scan, matching the Storybook gate.
// axe 4.14.1 has no wcag22a rules, and its only wcag22aa rule, target-size (2.5.8), is opt-in.
export const axeOptions = {
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
  rules: { "target-size": { enabled: true } },
};
