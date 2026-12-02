# 0012: Reviewable public API change reports

- Status: Proposed
- Recorded: 2026-12-01
- Kind: New decision
- Implementation evidence: This change
- Supersedes: None
- Superseded by: None

## Context

Consumer checks cover selected integrations but cannot inventory every accidental
declaration, CSS export or token removal. Generated declarations exist only in
staged React packages. Releases are independent; source manifests or a single
repository-wide version are not sufficient baselines.

## Decision

Produce bounded Markdown/JSON review evidence in the existing compatibility
workflow, comparing each package's latest reachable stable release's
checksum-verified npm content with CI-staged declarations or canonical source
CSS. Share release tag selection and token conversion with existing tooling.
Retain exact changed declaration text alongside structural findings.

Potential breaks do not automatically fail the report or choose a semver bump.
Missing baselines and unsupported evidence are explicit, nonzero outcomes, not
successful compatibility assertions. The report needs only read permissions and
never mutates baselines, tags or versions.

## Alternatives and trade-offs

A source-only comparison would avoid downloads but compare TSX rather than the
published declaration contract. Rebuilding historical releases would execute
old tooling and mix compiler environments. A TypeScript compatibility gate would
need a substantially broader consumer/variance model and could overstate what
is proven. Checked-in snapshots would introduce another baseline update and
review lifecycle.

Published content plus conservative syntax observations gives reviewers useful
evidence without those claims. It adds npm availability and archive inspection
as evidence dependencies.

## Consequences

Reviewers must interpret raw declaration edits, complex types, inherited props
and intentional breaks. Network failures or missing builds can stop evidence
generation and must be fixed rather than replaced with synthetic baselines.
Reporting does not replace behavioral, packed-consumer, visual or release checks.
Future compatibility automation must preserve these distinctions.

## Evidence and references

- [Reporter and evidence boundaries](../../scripts/api-report.mjs)
- [Focused fixtures](../../scripts/api-report.test.mjs)
- [Use and limitations](../api-reports.md)
- [Compatibility workflow](../../.github/workflows/react-package.yml)
- [Existing compiled package decision](0004-canonical-typescript-and-compiled-react-packages.md)
- [CSS-authoritative tokens](0010-css-authoritative-design-token-exports.md)
