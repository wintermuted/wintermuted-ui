# Architecture decision records

ADRs explain **why** significant architectural choices were made. The
[architecture guide](../architecture.md) describes the current system; package
READMEs define public contracts; the [release runbook](../releases.md) describes
operations. Link to those documents rather than copying their implementation
details into a decision record.

## When to write an ADR

Add or supersede an ADR when changing package ownership or dependency direction,
public distribution contracts, sources of truth, release/deployment trust
boundaries, or the long-lived documentation and validation strategy. Record
choices with meaningful alternatives and consequences, especially when reversal
would be expensive or a future contributor might reasonably question them.

Ordinary component additions, bug fixes within an existing decision, dependency
patches, and runbook updates do not need an ADR unless they change one of those
boundaries. ADRs are not task plans, incident reports, or a duplicate changelog.

## Workflow

1. Copy [template.md](template.md) to `NNNN-short-decision-title.md`. Use the next
   unused four-digit number in this index; resolve number collisions before
   merging. Numbers identify records, not historical decision order.
2. Set status to **Proposed**, use the actual recording date, and explain context,
   decision, alternatives, consequences, and evidence. Open the ADR for review
   before or with the implementation PR; link the relevant code and guides.
3. Use normal repository PR review to accept or reject the decision; no separate
   committee or tooling is required. Set **Accepted** or **Rejected** in the PR
   that records the outcome. A new accepted record takes effect when merged.
   Update this index and any affected architecture or consumer documentation.
4. Preserve an accepted record's decision and original context. Correct typos,
   repair links, and add clearly dated evidence notes, but do not rewrite history
   to describe a different decision. For a material reversal, add a new ADR,
   link it to the old one, then mark the old record **Superseded** and link back
   once the replacement is accepted. Keep rejected and superseded records.

Statuses are **Proposed**, **Accepted**, **Rejected**, and **Superseded**.
The index and record status must agree. Reference ADRs in implementation PRs
when they explain a non-obvious constraint.

## Retrospective records

The initial backfill records decisions already implemented in this repository.
**Accepted** on a retrospective record describes an existing adopted design,
not evidence that an ADR was reviewed at the time. Each record separates its
recording date from dated implementation evidence and links the relevant commits.
Those dates establish implementation, not an undocumented meeting or approval.

Retrospective context and alternatives are a present-day reconstruction from
the cited sources, not a claim about what the original authors discussed.
Unknown original rationale remains unknown. Where implementation evolved over
several commits, the record identifies that range rather than inventing a single
decision date. The initial backfill is selective, not an exhaustive history.

## Decision index

All initial records were recorded on 2026-12-01. Implementation dates below are
from local Git history, not inferred approval dates.

| ADR | Status | Implementation evidence | Decision |
| --- | --- | --- | --- |
| [0001](0001-record-architecture-decisions.md) | Accepted | This change | Record significant architecture decisions in the repository |
| [0002](0002-nx-workspaces-and-independent-releases.md) | Accepted | 2026-11-22 to 2026-11-23 | Use Nx, npm workspaces, and independent releases |
| [0003](0003-framework-independent-css-theme.md) | Accepted | 2026-11-22 | Keep the CSS theme independent of React |
| [0004](0004-canonical-typescript-and-compiled-react-packages.md) | Accepted | 2026-11-23 | Author canonical TypeScript and publish compiled React artifacts |
| [0005](0005-standalone-react-select-adapter.md) | Accepted | 2026-11-28 | Isolate react-select in a standalone adapter |
| [0006](0006-complementary-showcase-and-storybook.md) | Accepted | 2026-11-23 to 2026-11-24 | Keep the static showcase and interactive Storybook complementary |
| [0007](0007-verified-publication-and-source-preserving-recovery.md) | Accepted | 2026-11-23 to 2026-12-01 | Verify publication and preserve source identity during recovery |
| [0008](0008-layered-accessibility-and-visual-validation.md) | Accepted | 2026-11-29 | Layer static, behavioral, browser, accessibility, and visual checks |
| [0009](0009-generated-and-versioned-agent-documentation.md) | Accepted | 2026-11-28 to 2026-11-29 | Generate agent documentation and preserve verified release snapshots |
| [0010](0010-css-authoritative-design-token-exports.md) | Accepted | 2026-12-01 | Generate one-way design-token exports from canonical CSS |
| [0011](0011-portable-skill-and-isolated-published-consumers.md) | Accepted | 2026-12-01 | Distribute a portable skill and verify isolated published consumers |
| [0012](0012-reviewable-public-api-change-reports.md) | Proposed | This change | Report bounded public API changes against published release contracts |
| [0013](0013-framework-neutral-runtime-adapters.md) | Proposed | This change | Isolate framework-neutral runtime adapters with npm and standalone delivery |
| [0014](0014-optional-react-runtime-transports.md) | Proposed | This change | Isolate optional React runtimes with external and bundled ESM |
| [0015](0015-unified-component-reference-pilots.md) | Proposed | This change | Generate unified component reference pilots from the existing catalog |
| [0016](0016-integrated-component-documentation.md) | Proposed | This change | Include React contracts in the HTML/CSS component guides |
