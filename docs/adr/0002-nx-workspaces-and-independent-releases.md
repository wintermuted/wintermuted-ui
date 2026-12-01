# 0002: Use Nx, npm workspaces, and independent releases

- Status: Accepted
- Recorded: 2026-12-01
- Kind: Retrospective
- Implementation evidence: 2026-11-22 to 2026-11-23
- Supersedes: None
- Superseded by: None

## Context

The monorepo migration separated the theme, React implementation, and Vite
showcase while initially preserving legacy exports. These packages share
dependencies but do not always change together. The cited commits establish the
adoption; the trade-off analysis below is retrospective.

## Decision

Use a private Nx monorepo with npm workspaces and one root lockfile. Declare
dependencies in the workspace that owns them and derive the task graph from
those manifests. Use Nx caching and upstream inputs for applicable tasks.

Let Nx Release select independent versions, dependency updates, changelogs, and
package-specific tags from conventional commits. Include the private showcase
as an independently versioned static archive; exclude Storybook from release
and npm publication. Do not manually maintain versions or nested lockfiles.

## Alternatives and trade-offs

Separate repositories would isolate ownership but require cross-repository
coordination for shared CSS/React changes. Lockstep versions would simplify the
version matrix but couple unrelated changes. Custom per-package scripts would
duplicate graph and release selection logic. Independent Nx releases retain
shared development while requiring accurate dependency and cache metadata.

## Consequences

React-only changes need not release the theme. Dependency changes may still
advance dependent packages, and consumers must reason about package combinations.
Release automation must preserve per-project baselines and legacy tags rather
than fabricate historical releases.

## Evidence and references

- [Monorepo migration, 2026-11-22](https://github.com/wintermuted/wintermuted-ui/commit/69b4bc1bf54b73b716749676327d727762db36f2)
- [Versioned showcase, 2026-11-23](https://github.com/wintermuted/wintermuted-ui/commit/89ab8b1ddb21ec9342c69dab1bfb54751403e79e)
- [Nx configuration](../../nx.json)
- [Architecture](../architecture.md), [release runbook](../releases.md)
