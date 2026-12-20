# 0017: Adopt the wintermuted ADR standard

- Status: Accepted
- Date: 2026-12-18
- Supersedes: None
- Superseded by: None
- Kind: New decision
- Implementation evidence: This change

## Context

[ADR 0001](0001-record-architecture-decisions.md) introduced ADRs in
`docs/adr/` with a repository-local template, a `Recorded` date, a
`Proposed`/`Accepted`/`Rejected`/`Superseded` vocabulary and an
`Alternatives and trade-offs` section. Other wintermuted repositories use
different layouts, so contributors and agents cannot rely on one format or
status vocabulary across projects.

The wintermuted ADR standard now defines a shared location, file naming,
metadata, section order, status vocabulary, index and agent guidance. Adopting
it here is tracked by
[issue #128](https://github.com/wintermuted/wintermuted-ui/issues/128) (Wave 1
of the rollout in [wintermuted/corpo#1](https://github.com/wintermuted/corpo/issues/1)).
Number 0001 is already taken and accepted records are not rewritten, so this
adoption record uses the next free number and leaves ADR 0001's decision text
unchanged.

## Decision

We will record significant architecture decisions in `docs/adr/` following the
[wintermuted ADR standard](https://github.com/wintermuted/corpo/blob/main/adr/STANDARD.md),
starting new ADRs from its
[template](https://github.com/wintermuted/corpo/blob/main/adr/template.md).
Where the standard differs from the workflow in ADR 0001 or the local ADR guide,
the standard governs: statuses are `Proposed`, `Accepted`, `Superseded` and
`Deprecated`, and accepted records change only as the standard permits.

We will conform ADRs 0001-0016 to the standard without changing the decisions
they record: rename `Recorded` to `Date` and keep its value, place the required
metadata bullets first, and rename `Alternatives and trade-offs` to
`Alternatives considered`. Conforming does not change any ADR's status.

We will keep this repository's extensions that the standard allows: the
`Kind` and `Implementation evidence` metadata bullets after the required ones,
an `Evidence and references` section after `Consequences`, and the
retrospective-record guidance in the [index](README.md).

We will keep the index current and give agents the standard's ADR guidance in
the [contributor guide](../../AGENTS.md), with a pointer from
[`.github/copilot-instructions.md`](../../.github/copilot-instructions.md).

## Alternatives considered

- Keep the local format: rejected because it diverges from other wintermuted
  repositories in metadata names, statuses and section headings.
- Rewrite ADR 0001 to describe the standard: rejected because accepted records
  are not rewritten.
- Supersede ADR 0001: rejected because its core decision, Markdown ADRs in
  `docs/adr/` reviewed through pull requests with evidence-based backfill,
  remains in force; this record only aligns the format and workflow.
- Renumber existing ADRs so adoption is 0001: rejected because the standard
  forbids reusing numbers and existing links would break.

## Consequences

Decisions follow one documented location, format and status vocabulary across
wintermuted repositories, and agents are told to check them before
architectural changes. Contributors must add or update the index in the same
pull request as an ADR, open new ADRs as `Proposed` and set them to `Accepted`
before merging, and change direction through superseding ADRs rather than
rewriting accepted ones. A rejected proposal is no longer recorded as
`Rejected`; it is usually not merged, or is merged as `Deprecated` when the
rejection is worth recording.

## Evidence and references

- [wintermuted ADR standard](https://github.com/wintermuted/corpo/blob/main/adr/STANDARD.md)
- [ADR 0001](0001-record-architecture-decisions.md)
- [ADR index](README.md)
- [Contributor guide](../../AGENTS.md#architecture-decision-records)
