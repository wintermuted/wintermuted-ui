# 0005: Isolate react-select in a standalone adapter

- Status: Accepted
- Recorded: 2026-12-01
- Kind: Retrospective
- Implementation evidence: 2026-11-28
- Supersedes: None
- Superseded by: None

## Context

Core React consumers do not all need a searchable select. The extraction commit
explicitly moved MultiSelect out of `ui-react` and removed its react-select peer
and `ui-react/select` export. This further separates optional behavior within
the React side of [ADR 0003](0003-framework-independent-css-theme.md).

## Decision

Own MultiSelect in `@wintermuted/ui-react-select`, with a required react-select
peer and a direct theme dependency, independent of `ui-react`. Keep native Select
in core. Do not re-export the adapter from core or restore the removed subpath.

Preserve upstream option/group generics, prop contracts, controlled
state, styling overrides, and portal behavior. Reuse shared theme tokens rather
than fork react-select's option/state model or a second palette.

## Alternatives and trade-offs

Retrospectively, an optional core peer or subpath would retain one package name
but blur installation requirements. A homegrown searchable select would remove
the upstream peer at the cost of owning its interaction model. A separate adapter
makes the dependency explicit while adding another package and migration step.

## Consequences

Core works without react-select. Adapter consumers install the new package and
peer explicitly. CI must exercise core without the adapter installed and then
test the adapter separately. Consumers still own portal targets and scoped-theme
inheritance.

## Evidence and references

- [Standalone adapter extraction, 2026-11-28](https://github.com/wintermuted/wintermuted-ui/commit/17d63844384cf781590e87e5f04f812a63a454a1)
- [Adapter manifest](../../packages/ui-react-select/package.json)
- [React public contract](../../packages/ui-react/README.md)
- [React architecture](../../packages/ui-react/docs/architecture.md)
