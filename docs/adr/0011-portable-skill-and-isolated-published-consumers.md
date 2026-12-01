# 0011: Distribute a portable skill and verify isolated published consumers

- Status: Accepted
- Recorded: 2026-12-01
- Kind: Retrospective
- Implementation evidence: 2026-12-01
- Supersedes: None
- Superseded by: None

## Context

The repository-owned design-to-code skill initially lived alongside source.
Portable distribution and a separate published-consumer mode were then added.
Workspace imports and successful source tests alone cannot establish that an
external consumer uses the intended published artifacts.

## Decision

Export a standard skill directory with license and provenance, rewriting relative
source references to revision-pinned HTTPS links. Reuse existing contracts and
catalogs rather than copy another palette or component list. Keep source
provenance distinct from released-API compatibility.

Verify published consumers in a clean application outside the monorepo, using
explicit independent versions and checksums, rejecting workspace links and
unexpected nested packages, and exercising actual public imports and rendered
behavior. Preserve existing source/packed checks as separate coverage. Permit
verified official release assets only as an explicit alternate transport, never
an automatic fallback. Match sealed documentation to the installed combination
or disclose the missing match.

## Alternatives and trade-offs

Retrospectively, requiring a full checkout would couple consumers to development
setup. Copying documentation into the skill would create drift. Workspace-only
checks could mask unpublished APIs or accidental source resolution. Isolated
checks cost registry/browser setup but provide stronger origin evidence.

## Consequences

Consumers can install instructions without the repository, but host discovery,
model effectiveness, design fidelity, and native Figma integration remain
separate unproven capabilities. Network or transport limitations must be stated,
not presented as successful registry validation. Update artifact pins deliberately
after verifying publication, not from source manifests alone.

## Evidence and references

- [Portable skill and published-consumer mode, 2026-12-01](https://github.com/wintermuted/wintermuted-ui/commit/5eb710c9503477e0d6dbb27c35668021c8be6541)
- [Consumer installation, evidence, and transport limits](../agent-usage.md)
- [Skill exporter](../../scripts/export-design-skill.mjs), [consumer runner](../../tests/consumers.mjs)
- [Versioned documentation decision](0009-generated-and-versioned-agent-documentation.md)
