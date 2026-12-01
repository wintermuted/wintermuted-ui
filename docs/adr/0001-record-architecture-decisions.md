# 0001: Record significant architecture decisions in the repository

- Status: Accepted
- Recorded: 2026-12-01
- Kind: New decision
- Implementation evidence: This documentation change; effective on merge
- Supersedes: None
- Superseded by: None

## Context

Package splits, release automation, documentation surfaces, and validation rules
are described across guides and commits. Contributors can discover the current
design but lack a stable, concise record of why these boundaries exist. The
repository owner requested ADR adoption and a backfill of prior major decisions.

## Decision

Keep numbered Markdown ADRs under `docs/adr`, with an index and reusable template.
Use normal PR review to propose, accept, reject, and supersede decisions. Record
significant cross-cutting choices before or alongside implementation, not every
routine change. Preserve accepted decisions when later choices supersede them.

Backfill implemented decisions from identifiable repository evidence. Record
today's date separately from historical implementation dates and label
reconstructed rationale and alternatives. Do not invent historical approvals.
The [ADR guide](README.md) defines the workflow and selection criteria.

## Alternatives and trade-offs

Commit messages and PR discussions alone retain useful evidence but scatter the
decision across implementation details. Expanding only the architecture guide
would mix historical rationale with the current system description. An external
decision service adds a separate access and maintenance boundary; Markdown keeps
records reviewable and versioned with the source without additional tooling.

## Consequences

Contributors gain a durable rationale trail and must maintain the index and
supersession links. Architecture guides remain the current-state reference;
ADRs do not replace public contracts or runbooks. The initial historical
selection is necessarily incomplete and can be extended with further evidence.

## Evidence and references

- [Contributor guide](../../AGENTS.md)
- [Current architecture](../architecture.md)
- [ADR workflow and initial backfill](README.md)
