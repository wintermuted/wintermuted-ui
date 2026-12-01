# 0007: Verify publication and preserve source identity during recovery

- Status: Accepted
- Recorded: 2026-12-01
- Kind: Retrospective
- Implementation evidence: 2026-11-23 to 2026-12-01
- Supersedes: None
- Superseded by: None

## Context

Independent npm publications and Git updates cannot form one transaction.
Verification and retry isolation were introduced before explicit recovery of
partially published releases. The later recovery commit requires compatibility
evidence for the original source. These sources document an evolving safety
boundary rather than one historically simultaneous decision.

## Decision

Pin normal releases to the compatibility-tested triggering source. Preserve
prepared identities and artifacts, verify exact downloadable npm content per
package, and accept existing content only when it matches the prepared artifact.
Use trusted publishing first; allow token fallback only for a confirmed
pre-submission login rejection, not an uncertain publication outcome.

Use read-only visibility checks after submission rather than automatically
republishing. Push prepared release references atomically only after required
artifact verification. For partial recovery, require original run/attempt/source
compatibility evidence and recover the original prepared content. Reconcile
newer main changes without moving immutable package tags or relabeling source.
Follow the living runbook for exact gates and recovery operations.

## Alternatives and trade-offs

Retrospectively, blindly retrying the whole release would be simpler but could
resubmit uncertain writes. Rebuilding from latest main would change identity
after some packages were already public. Treating a successful command or
manifest version as publication proof would miss unavailable or different bytes.
Fail-closed verification costs operational complexity and can require intervention.

## Consequences

Partial publication remains possible, but recovery must preserve its provenance.
Existing tags and artifacts cannot be overwritten to make retries pass.
Git atomicity does not imply npm atomicity. A failed or delayed transport is not
evidence that a version is safe to reuse.

## Evidence and references

- [Verification and isolated retries, 2026-11-23](https://github.com/wintermuted/wintermuted-ui/commit/abad659a4e2d0c954df402304c7ea2c0ae6dfc3d)
- [Source-preserving recovery, 2026-12-01](https://github.com/wintermuted/wintermuted-ui/commit/30f1789647886662c6ca0a7befe285d8fc82c1e7)
- [Release runbook](../releases.md)
- [Publication verification](../../scripts/release-publication.mjs), [source evidence](../../scripts/release-source.mjs), [Git reconciliation](../../scripts/release-push.mjs)
