# 0010: Generate one-way design-token exports from canonical CSS

- Status: Accepted
- Recorded: 2026-12-01
- Kind: Retrospective
- Implementation evidence: 2026-12-01
- Supersedes: None
- Superseded by: None

## Context

The design system's visual values already live in CSS custom properties.
Design-tool interchange was added as DTCG 2025.10 JSON without changing that
authority or adding a CSS compilation step. The commit and architecture guide
establish the implemented direction; alternatives below are retrospective.

## Decision

Keep `packages/ui-theme/styles/tokens.css` authoritative. Generate and commit
five public token JSON files using the repository exporter: complete light/dark
snapshots and independent density overlays. Preserve CSS names, source values,
relative units, and explicit default-density reset metadata.

Use a deliberately constrained exporter that fails on unsupported canonical
syntax rather than pretending to parse arbitrary CSS. Require generated-file
parity. Ship the exports alongside CSS without importing them into the runtime.
Document importer limitations; JSON exports do not imply native Figma mappings
or a working bidirectional design-tool synchronization.

## Alternatives and trade-offs

Making JSON authoritative would require a new CSS generation pipeline. A
hand-maintained design palette or bidirectional synchronization would create
another value authority and conflict-resolution problem. One-way generation
keeps runtime CSS stable but limits supported syntax and importer fidelity.

## Consequences

Token edits require regeneration with `npm run tokens:export`, never manual
editing of exported JSON. Consumers can use interchange files without adding a
runtime dependency. Importers must handle documented extensions and resets;
unsupported semantics cannot be silently converted into invented values.

## Evidence and references

- [Portable token exports, 2026-12-01](https://github.com/wintermuted/wintermuted-ui/commit/90b412e6dddf9d6215868673d7bdb9b10c4ef3b0)
- [Token exporter](../../scripts/export-design-tokens.mjs)
- [Theme architecture](../../packages/ui-theme/docs/architecture.md)
- [Public interchange contract](../../packages/ui-theme/README.md#design-tool-token-exports)
