# NNNN: Title of the decision

- Status: Proposed
- Date: YYYY-MM-DD
- Supersedes: None
- Superseded by: None
- Kind: New decision / Retrospective
- Implementation evidence: Not yet implemented / dated commits

<!--
Copy this file to docs/adr/NNNN-kebab-case-title.md, using the next unused
four-digit number. Follow the wintermuted ADR standard:
https://github.com/wintermuted/corpo/blob/main/adr/STANDARD.md
This is the wintermuted ADR template with this repository's Kind and
Implementation evidence bullets and Evidence and references section.

Status is one of: Proposed, Accepted, Superseded, Deprecated. Open the PR
with Proposed and change it to Accepted (updating Date and the index) once
the decision is agreed. If merging the PR is itself the decision, file it
as Accepted. Always file the bootstrap ADR (0001) and backfilled ADRs,
which record decisions already made, as Accepted.
Link Supersedes / Superseded by to other ADRs, for example
[0002](0002-example-title.md), or write None.
Optionally add "- Status note: ..." after Superseded by for detail the
status cannot express, such as partial implementation, and add a Status
note column to the index. Status note, Kind and Implementation evidence may
be updated later without changing Date.
Repository-specific sections go after Consequences.
For a retrospective, separate documented facts from reconstructed rationale,
state what is unknown, and do not use Date as an invented historical approval
date.
Add the new ADR to docs/adr/README.md. Delete this comment.
-->

## Context

What problem, constraint or forces require a decision? Describe the current
situation and why it needs to change. For a backfilled decision, note when it
was originally implemented and link the evidence. Where the evidence records
no reason, write "Not recorded.", and start any reasoning you reconstruct
with "Reconstructed:".

## Decision

State the decision in the active voice: "We will ...". Keep it concise and
specific enough that a contributor can tell whether a change follows it.

## Alternatives considered

Optional. List the options that were rejected and the trade-offs that led to
the decision. For a backfilled decision, start alternatives that no record
shows were considered with "Reconstructed:".

## Consequences

What becomes easier or harder as a result? Include positive and negative
effects, follow-up work, and anything contributors must now maintain.

## Evidence and references

Link relevant commits/PRs, implementation paths, related ADRs, and living guides.
Distinguish source implementation from publication or deployment evidence.
