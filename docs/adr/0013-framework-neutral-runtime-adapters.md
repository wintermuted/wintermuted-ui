# 0013: Isolate framework-neutral third-party runtime adapters

- Status: Proposed
- Recorded: 2026-12-02
- Kind: New decision
- Implementation evidence: This change
- Supersedes: None
- Superseded by: None

## Context

Lucide icons, Prism highlighting, and Mermaid diagrams have runnable showcase
examples but rely on CDN globals and private initialization. Consumers cannot
install that integration behavior independently. The CSS theme must remain
framework-independent and core React consumers must not acquire optional vendors.

## Decision

Own these integrations in `ui-lucide`, `ui-prism`, and `ui-mermaid`, independently
released packages depending on the theme and their respective upstream peers.
Keep the existing standalone react-select adapter unchanged. Do not re-export
adapters from the theme, core React, or other adapters.

Publish compiled ESM/declarations for npm and self-contained classic browser
bundles with explicit Wintermuted globals. Both transports share implementation.
Imports do not initialize libraries, scan the DOM, inject CSS, or fetch vendors.
Applications explicitly initialize integrations and load styles. Standalone
bundles include upstream license notices and locally hosted runtime assets.

Keep generic code-block/gallery/chart styles in the theme. Adapter-specific
styles belong to the adapter. Prism uses explicitly registered local grammars,
not a remote autoloader. Mermaid defaults to strict security and explicit
asynchronous rendering; applications request theme rerenders.

## Alternatives and trade-offs

A single integrations package reduces package count but couples unrelated vendor
requirements and releases. Core optional peers obscure installation boundaries.
Private showcase modules do not give consumers a supported integration contract.
Framework-specific wrappers are deferred until actual consumer requirements exist.

Standalone bundles duplicate vendor code when applications already load it, but
avoid vendor-global ordering and undeclared network dependencies. npm consumers
retain tree shaking and peer-version control.

## Consequences

Each package requires independent publication authorization, packed-consumer and
browser coverage, size/API reporting, and release-documentation identity.
Existing generic CSS exports remain valid. Showcase examples migrate away from
remote grammar loading and Mermaid loose mode; consumers needing permissive
diagrams must make that security choice explicitly. No existing public core API
is removed.

## Evidence and references

- [Existing select boundary](0005-standalone-react-select-adapter.md)
- [Architecture](../architecture.md)
- [Release runbook](../releases.md)
- [Lucide](../../packages/ui-lucide/README.md)
- [Prism](../../packages/ui-prism/README.md)
- [Mermaid](../../packages/ui-mermaid/README.md)
