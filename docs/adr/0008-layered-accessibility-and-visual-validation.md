# 0008: Layer static, behavioral, browser, accessibility, and visual checks

- Status: Accepted
- Date: 2026-12-01
- Supersedes: None
- Superseded by: None
- Kind: Retrospective
- Implementation evidence: 2026-11-29

## Context

The repository added rendered Storybook keyboard/accessibility checks,
deterministic visual regression, cross-browser overlay coverage, and a scoped
static JSX accessibility gate. The guides explicitly distinguish the limits of
these checks; none alone establishes accessible behavior or visual correctness.

## Decision

Keep source behavior tests, real native-browser checks, rendered Storybook
keyboard/axe checks, reviewed visual baselines, and packed-consumer compatibility
as complementary layers. Use a pinned Linux Playwright environment for visual
comparison and review baseline changes rather than silently regenerate them.

Retain CSS Stylelint and add only the explicit native Oxlint `jsx-a11y` error
rules with semantic wrapper mappings. Avoid unrelated default lint categories
and fictional DOM mappings. Scope suppressions narrowly, explain limitations,
and retain runtime coverage. Leave repository lint, typecheck, and builds to CI;
run the smallest applicable behavioral check locally.

## Alternatives considered

Retrospectively, static lint alone cannot establish focus, native checked state,
contrast, or caller-supplied accessible names. DOM emulation alone cannot prove
native overlay behavior. Screenshots alone cannot verify interaction. More layers
increase maintenance and CI cost but target different failure modes.

## Consequences

A passing layer must not substitute for the others or be called accessibility
certification. Behavioral checks and visual updates must exercise meaningful
states, themes, and viewport constraints. Baselines require reproducible capture
and human review; component changes must preserve native semantics.

## Evidence and references

- [Wintermuted accessibility standard](https://github.com/wintermuted/corpo/blob/main/accessibility/STANDARD.md),
  which these layers check; [ADR 0018](0018-adopt-wintermuted-accessibility-standard.md) records its adoption
- [Keyboard and accessibility gate](https://github.com/wintermuted/wintermuted-ui/commit/537aeb4cc62ebde8bd24db27c506a0cc87ac1fea)
- [Deterministic visual coverage](https://github.com/wintermuted/wintermuted-ui/commit/c273160541fc560350ae2c8e993b081dd1766658)
- [Static accessibility gate](https://github.com/wintermuted/wintermuted-ui/commit/36757ec6046c3da65cf46f85d2820bd9a1369a43)
- [Static accessibility scope](../repository-guide.md#static-accessibility)
- [Storybook validation and baseline procedure](../../packages/storybook/README.md)
- [Contributor validation responsibilities](../../AGENTS.md#focused-validation)
