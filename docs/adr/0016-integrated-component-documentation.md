# 0016: Include React contracts in the HTML/CSS component guides

- Status: Proposed
- Recorded: 2026-12-04
- Kind: New decision
- Implementation evidence: This change
- Supersedes: None
- Superseded by: None

## Context

Separate visual guides and generated React reference pages require readers to
switch pages to learn one component. The existing catalog already connects
every React export to a corresponding HTML/CSS guide and owns the canonical
reference section model described in [ADR 0015](0015-unified-component-reference-pilots.md).

## Decision

Embed those generated React sections after the existing vanilla examples.
Keep contracts, props, README notes and runnable sources canonical; do not copy
them into authored HTML. Give each component namespaced heading IDs and retain
one mounted example and complete source per composition per guide.

Point catalog links, discovery and full-text document search at the integrated
guides. Remove the separate References sidebar group. Keep existing reference
URLs as unlisted compatibility pages so bookmarks and fragments continue to
work. Keep context-only theming composition in React Integration.

Seal both embedded and compatibility articles from the same release model,
preserving heading IDs, shared-example links, assets and surrounding markup.
No public package or component behavior changes.

## Alternatives and trade-offs

- Keeping separate references preserves shorter pages but retains the navigation split.
- Copying React prose and examples into each guide would introduce a second source of truth.
- Redirecting old pages would require translating existing section fragments and
  would remove the original no-JavaScript destinations.

Combined guides are longer, especially for compound components. Hierarchical
page outlines and local component links provide navigation, while shared
compositions avoid duplicate controls and source blocks on the same page.

## Consequences

New exports need an existing or new visual guide with the reference marker.
Source checks cover complete API coverage, unique fragments and example reuse;
browser checks exercise React behavior beside vanilla examples, accessibility,
narrow layouts and no-JavaScript content. Release checks cover both destinations.

## Evidence and references

- [Reference renderer](../../packages/showcase/src/templates/component-reference.mjs)
- [Catalog destinations](../../packages/showcase/src/templates/component-catalog-data.mjs)
- [Showcase guide](../../packages/showcase/README.md#unified-component-references)
- [Release sealing](../../scripts/release-documentation.mjs)
