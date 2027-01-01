# Architecture decision records

This repository records significant architecture decisions following the
[wintermuted ADR standard](https://github.com/wintermuted/corpo/blob/main/adr/STANDARD.md).
ADRs explain **why** significant architectural choices were made. The
[architecture guide](../architecture.md) describes the current system; package
READMEs define public contracts; the [release runbook](../releases.md) describes
operations. Link to those documents rather than copying their implementation
details into a decision record.

The standard is kept in a private repository. In short: each ADR is a file `docs/adr/NNNN-kebab-case-title.md`, numbered in order and never renumbered. It starts with the title `# NNNN: Title` and the metadata `Status` (`Proposed`, `Accepted`, `Superseded` or `Deprecated`), `Date`, `Supersedes`, `Superseded by` and an optional `Status note`, followed by the sections Context, Decision, Alternatives considered (optional) and Consequences. An accepted ADR isn't rewritten: a new ADR supersedes it.

## When to write an ADR

Add or supersede an ADR for the decisions the standard lists, including runtime,
hosting or persistence choices, trust boundaries, package boundaries, and
significant dependencies. In this repository that also covers changing package
ownership or dependency direction, public distribution contracts, sources of
truth, release/deployment trust
boundaries, or the long-lived documentation and validation strategy. Record
choices with meaningful alternatives and consequences, especially when reversal
would be expensive or a future contributor might reasonably question them.

Ordinary component additions, bug fixes within an existing decision, dependency
patches, and runbook updates do not need an ADR unless they change one of those
boundaries. ADRs are not task plans, incident reports, or a duplicate changelog.

## Workflow

Follow the [wintermuted ADR standard](https://github.com/wintermuted/corpo/blob/main/adr/STANDARD.md)
for file naming, metadata, section order, statuses, supersession and this index.
[ADR 0017](0017-adopt-wintermuted-adr-standard.md) records its adoption.

1. Copy [template.md](template.md) to `NNNN-kebab-case-title.md`. It is the
   [wintermuted ADR template](https://github.com/wintermuted/corpo/blob/main/adr/template.md)
   with this repository's `Kind` and `Implementation evidence` bullets and
   `Evidence and references` section. Use the next unused four-digit number in
   this index and resolve number collisions before merging. Numbers identify
   records, not historical decision order.
2. Set `Status: Proposed`, set `Date:` to the recording date, and explain the
   context, decision, alternatives, consequences, and evidence. Open the ADR for
   review before or with the implementation PR and link the relevant code and
   guides. When there is no separate review step, because the repository owner
   opens and merges the PR and merging it is the decision, file it as
   `Accepted` instead.
3. Use normal repository PR review to agree the decision; no separate committee
   or tooling is required. Once agreed, set `Status: Accepted` and update `Date:`
   and this index in the same PR before merging. A rejected proposal is usually
   not merged; if the rejection is worth recording, merge it as `Deprecated` and
   explain why in `Consequences`. Update affected architecture or consumer
   documentation alongside the record.
4. Do not rewrite an accepted record's context, decision, or consequences. Fix
   typos and broken links, and use an optional `Status note:` bullet for detail
   the status cannot express. `Status note`, `Kind` and `Implementation
   evidence` may be updated later without changing `Date`. For a material
   reversal, add a new ADR that
   supersedes the old one in the same PR, then set the old record's `Status`,
   `Date` and `Superseded by` metadata. Keep superseded and deprecated records.

Statuses are `Proposed`, `Accepted`, `Superseded`, and `Deprecated`. The index
and record status must agree. Link to ADR files or headings, not line anchors.
Reference ADRs in implementation PRs when they explain a non-obvious constraint.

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

Each record's `Date` is its recording date. Retrospective records also list
dated `Implementation evidence` from local Git history; those dates are not
inferred approval dates.

| ADR                                                                 | Title                                                                | Status   |
| ------------------------------------------------------------------- | -------------------------------------------------------------------- | -------- |
| [0001](0001-record-architecture-decisions.md)                       | Record significant architecture decisions in the repository          | Accepted |
| [0002](0002-nx-workspaces-and-independent-releases.md)              | Use Nx, npm workspaces, and independent releases                     | Accepted |
| [0003](0003-framework-independent-css-theme.md)                     | Keep the CSS theme independent of React                              | Accepted |
| [0004](0004-canonical-typescript-and-compiled-react-packages.md)    | Author canonical TypeScript and publish compiled React artifacts     | Accepted |
| [0005](0005-standalone-react-select-adapter.md)                     | Isolate react-select in a standalone adapter                         | Accepted |
| [0006](0006-complementary-showcase-and-storybook.md)                | Keep the static showcase and interactive Storybook complementary     | Accepted |
| [0007](0007-verified-publication-and-source-preserving-recovery.md) | Verify publication and preserve source identity during recovery      | Accepted |
| [0008](0008-layered-accessibility-and-visual-validation.md)         | Layer static, behavioral, browser, accessibility, and visual checks  | Accepted |
| [0009](0009-generated-and-versioned-agent-documentation.md)         | Generate agent documentation and preserve verified release snapshots | Accepted |
| [0010](0010-css-authoritative-design-token-exports.md)              | Generate one-way design-token exports from canonical CSS             | Accepted |
| [0011](0011-portable-skill-and-isolated-published-consumers.md)     | Distribute a portable skill and verify isolated published consumers  | Accepted |
| [0012](0012-reviewable-public-api-change-reports.md)                | Reviewable public API change reports                                 | Proposed |
| [0013](0013-framework-neutral-runtime-adapters.md)                  | Isolate framework-neutral third-party runtime adapters               | Proposed |
| [0014](0014-optional-react-runtime-transports.md)                   | Optional React runtime packages with external and bundled ESM        | Proposed |
| [0015](0015-unified-component-reference-pilots.md)                  | Generate unified component references from the existing catalog      | Proposed |
| [0016](0016-integrated-component-documentation.md)                  | Include React contracts in the HTML/CSS component guides             | Proposed |
| [0017](0017-adopt-wintermuted-adr-standard.md)                      | Adopt the wintermuted ADR standard                                   | Accepted |
| [0018](0018-adopt-wintermuted-accessibility-standard.md)            | Adopt the wintermuted accessibility standard                         | Accepted |
| [0019](0019-library-neutral-internationalization-contract.md)       | Keep the component packages free of an i18n library                  | Accepted |
| [0020](0020-follow-dir-in-theme-css.md)                             | Follow dir with attribute selectors in theme CSS                     | Proposed |
| [0021](0021-host-the-documentation-on-cloudflare-workers.md)        | Host the documentation on Cloudflare Workers                         | Accepted |
| [0022](0022-app-switcher-custom-element.md)                         | Link the jnyeholt.io apps with a shared custom element               | Proposed |
| [0023](0023-run-full-compatibility-on-main-and-nightly.md)           | Run the full compatibility matrix on main and nightly                | Proposed |
