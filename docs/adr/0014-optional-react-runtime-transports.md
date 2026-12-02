# 0014: Optional React runtime packages with external and bundled ESM

- Status: Proposed
- Recorded: 2026-12-02
- Kind: New decision
- Implementation evidence: This change, PR #107
- Supersedes: None
- Superseded by: None

## Context

The framework-neutral runtime adapters do not provide React lifecycle ownership.
Applications need icons, highlighted source and diagrams without adding those
vendors to core React. Some consumers want shared external runtimes; others need
a vendor-inclusive artifact without installing vendor peers.

## Decision

Add independent `ui-react-lucide`, `ui-react-prism`, `ui-react-mermaid` packages.
Their default ESM keeps integration runtimes external. Their explicit `/bundled`
ESM embeds the vendor implementation and transitive runtime dependencies, but
always externalizes React, React DOM and JSX runtimes.

Vendor/adapter peers are optional in metadata only to support bundled-only
installation. The default entry requires its documented peer. Public wrapper
declarations reference React/local types, not optional vendor declarations.
Bundled Prism CSS is copied from its canonical adapter at staging, not maintained
as a new stylesheet. Bundle notices come from the actual module graph.

Lucide icon nodes render declaratively through React, not placeholder replacement.
Prism and Mermaid reuse framework-neutral behavior. Wrappers preserve escaped SSR
source, report current failures visibly and via callbacks, invalidate stale work,
and release diagram ownership on cleanup. Theme selection stays caller-owned.

## Alternatives and trade-offs

Putting wrappers in core would make optional integrations part of the default
dependency/API surface. Separate bundled package names would multiply release
identities and invite version drift. Required vendor peers would defeat a
vendor-free bundled installation; optional peers instead require explicit
default-entry install instructions and isolated compiled-consumer checks.

Bundled icons include the full registry; selected external icons are preferable
for size-sensitive consumers. Mixing transports duplicates runtime state; use
one transport per integration in an application. These ESM artifacts are for
React/module consumers, not new script-tag globals.

## Consequences

Three additional names need publication authorization and independent release
evidence. CI checks compiled exports, declarations, external React identity,
SSR/hydration, browser updates and missing vendor installations. Core remains
unmodified. No existing imports move and no new wrappers are re-exported by core.

## Evidence and references

- [Framework-neutral adapters](0013-framework-neutral-runtime-adapters.md)
- [React staging](../../scripts/stage-react-runtime.mjs)
- [Lucide](../../packages/ui-react-lucide/README.md),
  [Prism](../../packages/ui-react-prism/README.md),
  [Mermaid](../../packages/ui-react-mermaid/README.md)
