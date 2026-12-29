# 0006: Keep the static showcase and interactive Storybook complementary

- Status: Accepted
- Status note: Since [ADR 0021](0021-host-the-documentation-on-cloudflare-workers.md), production publishes to a Cloudflare Worker and pull requests to Worker Previews, not GitHub Pages. Each still serves the showcase and Storybook side by side at distinct URLs, `showcase/` and `storybook/`.
- Date: 2026-12-01
- Supersedes: None
- Superseded by: None
- Kind: Retrospective
- Implementation evidence: 2026-11-23 to 2026-11-24

## Context

The showcase documents CSS and complete examples in HTML. Storybook was added
for interactive React development and then published alongside it, not in place
of it. Shared showcase layouts preceded that addition. This record reconstructs
the combined boundary from those changes and the workspace guides.

## Decision

Keep the private Vite showcase as plain HTML content with internal build-time
layouts and one page/navigation registry. Preserve stable public filenames and
relative assets for nested deployment paths; do not turn it into a public site
framework.

Use a separate private Storybook workspace for canonical React stories, controls,
and interaction documentation. Stories import public workspace components and
theme CSS, not copied implementations. Keep workspace-linked library dependencies.
Publish both surfaces in shared production/PR Pages trees while keeping their
URLs distinct. Showcase releases static archives; Storybook is not released.

## Alternatives considered

Retrospectively, replacing the showcase with Storybook would concentrate tooling
but lose the established HTML-first surface and stable pages. Showcase alone
would not provide the same isolated interactive React workflow. Maintaining both
costs documentation effort; canonical imports and shared examples limit drift.

## Consequences

CSS changes need showcase coverage; React changes need both showcase and relevant
stories. Production CSS stays in the theme. Deployment must preserve sibling
sites, preview isolation, immutable release trees, and runtime assets.

## Evidence and references

- [Static layouts, 2026-11-23](https://github.com/wintermuted/wintermuted-ui/commit/4f6c74c665b1d771ca8cba1866159c1f0a3a29a5)
- [Storybook component coverage, 2026-11-24](https://github.com/wintermuted/wintermuted-ui/commit/1bb3d6be1a0dd544715ffe30a15dfcfded6d38cb)
- [Joint Pages deployment, 2026-11-24](https://github.com/wintermuted/wintermuted-ui/commit/d9c7c9430c78a0a947ed4a16475dd9643775ed2e)
- [Showcase guide](../../packages/showcase/README.md), [Storybook guide](../../packages/storybook/README.md)
