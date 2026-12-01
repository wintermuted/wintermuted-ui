# 0009: Generate agent documentation and preserve verified release snapshots

- Status: Accepted
- Recorded: 2026-12-01
- Kind: Retrospective
- Implementation evidence: 2026-11-28 to 2026-11-29
- Supersedes: None
- Superseded by: None

## Context

Agent-readable guides were added to the showcase and later extended with
verified versioned archives. Independently versioned packages mean latest source
documentation can describe APIs absent from an installed combination.
The following trade-offs are reconstructed from that implementation and its guides.

## Decision

Generate plain Markdown and structured agent assets from canonical contracts,
exports, types, and story metadata rather than maintain another component
implementation or value catalog. Record source revision, dirtiness, and
independent package identities. Label development, production, and PR output as
source documentation, not publication evidence.

Seal released showcase archives only after every public package in the snapshot
matches downloadable npm artifacts. Import original sealed archives into
immutable release paths and index exact package combinations. Pin source
references to the archived commit. Omit unsealed historical archives rather than
reconstruct past documentation from today's source. Do not treat live Storybook
as immutable release evidence.

## Alternatives and trade-offs

Latest-only documentation is easier to host but can mislead installed consumers.
Handwritten agent copies can drift. Rebuilding old sites from current source
would manufacture provenance. Verified immutable snapshots require identity,
checksum, archive validation, and deployment preservation logic.

## Consequences

Agents can select guidance matching installed packages and must disclose a
missing match. Documentation maintainers edit canonical inputs, not generated
output. Production deployment and preview cleanup must preserve release trees.
An archive or manifest alone does not establish that its packages were published.

## Evidence and references

- [Agent-readable documentation, 2026-11-28](https://github.com/wintermuted/wintermuted-ui/commit/149aaea5ca37d1377546661fd07d566746f5add1)
- [Verified versioned documentation, 2026-11-29](https://github.com/wintermuted/wintermuted-ui/commit/4d32b88ae6b4c99bc6134469ed030ebd0b32f9f2)
- [Showcase generation and archives](../../packages/showcase/README.md)
- [Agent usage](../agent-usage.md), [release sealing](../releases.md)
- [Related publication boundary](0007-verified-publication-and-source-preserving-recovery.md)
