# 0003: Keep the CSS theme independent of React

- Status: Accepted
- Recorded: 2026-12-01
- Kind: Retrospective
- Implementation evidence: 2026-11-22
- Supersedes: None
- Superseded by: None

## Context

The 0.x theme exposed React components and theme helpers. The 1.0 split explicitly
removed those paths and established a framework-independent CSS package. This
follows the workspace separation in [ADR 0002](0002-nx-workspaces-and-independent-releases.md);
the cited breaking commit documents the removal and replacement imports.

## Decision

Keep tokens, base styles, scoped component CSS, and stylesheet exports in
`ui-theme`. Its root loads only CSS, with no React dependency or JavaScript
initialization. Keep React components and preference helpers in `ui-react`,
which depends on the theme, never the reverse.

Applications explicitly load CSS and own its cascade placement. React components
reuse that CSS rather than inject styles or maintain another visual implementation.
Non-React applications can set theme attributes without a runtime helper.
Preserve existing modular CSS paths and selector aliases. Do not restore removed
theme React paths as forwarding shims.

## Alternatives and trade-offs

Retrospectively, keeping optional React exports in the theme would reduce upgrade
work but retain the mixed package contract. Automatic style injection would
simplify first use but remove application control over CSS loading. The chosen
boundary favors framework independence over zero-configuration React setup.

## Consequences

CSS-only consumers need no React installation. React consumers must import CSS
explicitly and migrate removed imports; changing component styles can affect both
React and plain HTML users. Theme preference JavaScript remains outside the
theme package even though its helper implementation is React-free.

## Evidence and references

- [React-free 1.0 split, 2026-11-22](https://github.com/wintermuted/wintermuted-ui/commit/b051c09020072f2224d38a31bc89c9c42a3d6155)
- [1.0 migration](../migration-to-v1.md)
- [Theme architecture](../../packages/ui-theme/docs/architecture.md)
- [React architecture](../../packages/ui-react/docs/architecture.md)
