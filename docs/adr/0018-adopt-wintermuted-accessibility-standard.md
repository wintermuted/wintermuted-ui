# 0018: Adopt the wintermuted accessibility standard

- Status: Accepted
- Status note: The standard's badges and statement are in place. [`docs/accessibility.md`](../accessibility.md) is the statement, and CI writes the WCAG 2.2 AA checks badge from the showcase page scans, which production documentation deploys after CI publish with the site they checked.
- Date: 2026-12-20
- Supersedes: None
- Superseded by: None
- Kind: New decision
- Implementation evidence: This change

## Context

[ADR 0008](0008-layered-accessibility-and-visual-validation.md) layers static
JSX lint, rendered Storybook keyboard and axe checks, native browser tests with
axe scans of showcase pages, and reviewed visual baselines. It did not name a
conformance target, and the 27 `jsx-a11y` error rules lived only in this
repository's `.oxlintrc.json`, so other wintermuted repositories could not share
them. Storybook scans selected the WCAG 2.2 AA tags but covered only the stories
listed in their coverage tables, and most showcase page scans stopped at WCAG
2.1 AA.

The [wintermuted accessibility standard](https://github.com/wintermuted/corpo/blob/main/accessibility/STANDARD.md)
now sets one target and one shared lint rule set for every wintermuted
repository. Adopting it here is tracked by
[issue #158](https://github.com/wintermuted/wintermuted-ui/issues/158), part of
[wintermuted/corpo#261](https://github.com/wintermuted/corpo/issues/261).

## Decision

We will target **WCAG 2.2 Level AA** and follow the wintermuted accessibility
standard. ADR 0008's layers stay in place.

We will keep the standard's rule list in `.oxlintrc.a11y.json`, a byte-identical
copy of the corpo file, and extend it from `.oxlintrc.json`. This repository's
own config keeps only what is specific to it: the semantic wrapper mappings,
`controlComponents` for `label-has-associated-control`, and its existing options
and categories. Local rule entries may configure a shared rule but not add,
remove or weaken one.

We will run every axe scan, in Storybook and in browser tests, with the tags
`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`, and explicitly enable
`target-size`, which the pinned axe release leaves off by default.

We will meet the standard's Storybook layer with a Playwright axe scan of every
story in the built Storybook index, in light and dark themes, that fails CI on
any violation. The curated keyboard and state cases stay in place on top of it.

## Alternatives considered

- Keep the rule list only in `.oxlintrc.json`: rejected because the shared copy
  lets every repository apply, and update, the same rules.
- Put the component mappings in the shared file: rejected because the mappings
  describe this repository's components.
- Keep WCAG 2.1 AA for page scans: rejected because the standard targets 2.2 and
  the Storybook gate already does.
- Set the a11y addon's `test` parameter to `error` and run stories through the
  Storybook test runner: rejected because it adds a second runner and policy
  for the same check. The Playwright scan already covers every story with the
  shared policy and fails CI on violations.

## Consequences

Updating the rule list means copying the new corpo file unchanged; the lint
configuration test fails if a local entry adds or weakens a rule. Nx caches the
`lint:a11y` targets on both config files. Page scans now check target size, so
new controls must meet the 24 by 24 CSS pixel minimum or one of its exceptions.
A new story is scanned as soon as it is built, so it must pass in both themes
before it merges.
Passing the automated checks still isn't proof of accessibility; the manual
checks in the standard remain required before a public release.

## Evidence and references

- [wintermuted accessibility standard](https://github.com/wintermuted/corpo/blob/main/accessibility/STANDARD.md)
- [ADR 0008](0008-layered-accessibility-and-visual-validation.md)
- [Accessibility coverage](../repository-guide.md#accessibility)
- [Static accessibility](../repository-guide.md#static-accessibility)
- [Contributor guide](../../AGENTS.md#accessibility)
