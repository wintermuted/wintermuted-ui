# 0023: Run the full compatibility matrix on main and nightly

- Status: Proposed
- Date: 2026-12-31
- Supersedes: None
- Superseded by: None
- Kind: New decision
- Implementation evidence: This change

## Context

The full React package compatibility workflow tests React 18 and 19 and combines
source behavior, build and typecheck, browser and accessibility scans, visual
baselines, packed consumers, and release checks. Running both compatibility
lanes for every pull request makes the pre-merge CI cycle long. Pull requests
still need fast feedback for builds, native browser behavior, and accessibility.

The repository requires the `CI` check before merge. Its production documentation
deploy also publishes the WCAG checks badge from the completed CI run for the
site's commit, including when scans fail. Auto Release independently uses the
full compatibility workflow as its release gate. [ADR 0008](0008-layered-accessibility-and-visual-validation.md)
requires complementary validation layers; this decision changes their cadence,
not their scope or independence.

## Decision

We will run the full React 18/19 compatibility matrix on pushes to `main` and
nightly at 09:00 UTC, while retaining the full matrix as Auto Release's gate.
Pull requests will run focused React build and typecheck checks, Storybook
keyboard/accessibility tests, browser behavior tests, and showcase page and
palette scans. The Node 24 build and unit/integration suite, lint, and package
size checks also remain on pull requests.

The required `CI` job will require the event's expected React validation lane
to succeed, not merely allow every job to be skipped. The WCAG badge job will
run after a main or nightly compatibility job fails as well as after it succeeds.
Missing scan reports must produce and upload a failing "no scans ran" badge, and
the required CI result must remain failed. Production deployment will continue
to publish the badge artifact from the CI run that produced the site; pull
request previews remain without a badge.

## Alternatives considered

- Run the full React 18/19 matrix on every pull request: rejected because its
  packed-consumer and release checks extend pre-merge CI even when a single
  focused React lane can provide browser, accessibility, and build feedback.
- Skip the full matrix on pull requests without a focused replacement: rejected
  because it removes pre-merge browser and accessibility feedback.
- Skip badge generation when the compatibility job fails: rejected because a
  previous passing badge could remain visible or a deploy could lack evidence
  that the scans did not run.

## Consequences

- Pull requests get the focused checks and required Node 24 suite; full
  React-version and consumer compatibility evidence arrives on main and nightly.
- Main pushes and nightly runs can still fail CI, and an incomplete or failed
  scan set is visible in the published badge.
- Workflow conditions, the required-check gate, badge generation, deployment
  provenance, accessibility coverage documentation, and workflow tests must
  stay aligned when the cadence changes.
- The nightly run and the main-push run can both test a commit if no new changes
  have landed since the latest push.

## Evidence and references

- [CI workflow](../../.github/workflows/ci.yml) and
  [focused pull request checks](../../.github/workflows/react-pr-checks.yml)
- [Full compatibility workflow](../../.github/workflows/react-package.yml) and
  [Auto Release gate](../../.github/workflows/auto-release.yml)
- [Workflow behavior tests](../../scripts/pages-workflows.test.mjs) and
  [badge behavior tests](../../scripts/showcase-axe-badge.test.mjs)
- [Accessibility coverage](../repository-guide.md#accessibility) and the
  [accessibility statement](../accessibility.md)
- [ADR 0008](0008-layered-accessibility-and-visual-validation.md),
  [ADR 0018](0018-adopt-wintermuted-accessibility-standard.md), and
  [ADR 0021](0021-host-the-documentation-on-cloudflare-workers.md)
