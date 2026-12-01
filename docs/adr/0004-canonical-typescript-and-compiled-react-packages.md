# 0004: Author canonical TypeScript and publish compiled React artifacts

- Status: Accepted
- Recorded: 2026-12-01
- Kind: Retrospective
- Implementation evidence: 2026-11-23
- Supersedes: None
- Superseded by: None

## Context

The typed TSX migration established canonical component implementations and
generated declarations. The current staging contract separates workspace source
resolution from what npm consumers install. Original deliberation beyond the
cited implementation and guides is not recorded here.

## Decision

Author React components in `src/components/*.tsx`, shared interfaces in
`src/interfaces.ts`, and keep `src/index.tsx` re-export-only. Internal imports
target their defining modules rather than the public barrel.

Compile ESM and declarations into staged distribution directories without
bundling peers. Stage manifests with compiled export paths, README, and license.
Pack and publish those directories, not the source workspaces; retain the
source prepack guard. Generate declarations from implementation rather than
maintain parallel hand-authored declarations or legacy component copies.

## Alternatives and trade-offs

Retrospectively, publishing TSX would shift compiler requirements to consumers.
Handwritten declarations could drift from JavaScript behavior. Bundling React
would reduce apparent setup but risk duplicate runtimes and peer incompatibility.
Compilation keeps the installed contract explicit at the cost of staging logic.

## Consequences

Consumers receive executable JavaScript and corresponding types. CI must check
real packed resolution and peer compatibility, not just workspace source.
Release staging runs after version preparation to avoid stale manifest metadata.
Local source behavior tests can transform TSX without requiring a package build.

## Evidence and references

- [Typed TSX migration, 2026-11-23](https://github.com/wintermuted/wintermuted-ui/commit/104af8da9cfebd8ae94194f273d534220b8d77dc)
- [React staging](../../scripts/stage-react.mjs)
- [Source packing guard](../../scripts/block-react-source-pack.mjs)
- [React architecture](../../packages/ui-react/docs/architecture.md)
