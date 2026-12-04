# 0015: Generate unified component references from the existing catalog

- Status: Proposed
- Recorded: 2026-12-03
- Kind: New decision
- Implementation evidence: This change
- Supersedes: None
- Superseded by: None

## Context

Selection data, README contracts, runnable showcase examples and Storybook
already exist, but readers must assemble them to understand one component.
The catalog currently extracts only required library props. A human-readable
reference must not create another API/default registry or imply exhaustive
native/vendor coverage. Source previews and sealed releases have different
identity and Storybook-link obligations.

## Decision

Extend the catalog's Babel TypeScript parser to retain every explicit library
property, requiredness, callback signature and documented `@default` annotation.
Retain the existing required-prop projection and Markdown/JSON endpoints.
Defaults without an annotation are explicitly unknown, not inferred from
optional types, implementation expressions or Storybook args. Link inherited
React/native and react-select APIs instead of flattening them.

Generate HTML and Markdown from one reference section model. Pilot Button,
FieldGroup, Dialog and MultiSelect only. README contracts own behavioral,
styling, keyboard and limitation prose. Example modules import public components;
the same files run in the showcase and supply the displayed source.
Curated catalog guidance selects examples and reference destinations, not props.
Only documented styling hooks are supported; selector scraping is not an API.

Add registered HTML destinations without replacing existing showcase filenames.
The same Vite transform renders them in development and production. Preserve
documentation identity and revision-pin source links; sealed references link
to Storybook source, never to an unarchived live story.

## Alternatives and trade-offs

- Handwritten pages and prop tables are simple initially but drift independently.
- A second API extraction tool duplicates the catalog parser and its boundaries.
- Flattening inherited declarations misrepresents version-dependent native and
  vendor contracts and requires an installed dependency version to be meaningful.
- A full catalog rollout would obscure parser/template feedback; four different
  API shapes provide a bounded foundation instead.

## Consequences

New pilots supply canonical README sections and a runnable example plus catalog
metadata, without new renderer branches. Unsupported declarations fail
generation visibly; extending syntax requires an explicit parser change and
regression case. Unknown defaults remain visible until documented at the type.
Existing non-pilot documentation and runtime APIs are unchanged.

## Evidence and references

- [Existing catalog parser](../../packages/showcase/src/templates/component-catalog.mjs)
- [Documentation generator](../../packages/showcase/src/templates/agent-docs.mjs)
- [Showcase extension guide](../../packages/showcase/README.md)
- [Generated/versioned documentation decision](0009-generated-and-versioned-agent-documentation.md)
- [Complementary showcase and Storybook](0006-complementary-showcase-and-storybook.md)

This records source-generation strategy, not npm publication or deployment.

## Addendum: version-local search data (2026-12-04)

The later all-component reference rollout and global article search retain this
decision's catalog/parser and shared reference renderer. Extend that existing
`docs-search.mjs` generator rather than introduce another index or ranking/UI
implementation. Registered article HTML is expanded before extraction, and every
catalog component contributes one HTML reference record with canonical import
metadata. Generated leaf recipes and theme/customization guidance supplement
HTML; canonical CSS supplies searchable token names. Markdown component twins,
aggregate recipe copies, shared navigation, standalone previews and contributor
operations are excluded rather than crawled.

Keep the existing array endpoint compatible. An additive schema-versioned
sidecar binds its exact hash and measured sizes to the existing source/release
identity. Validate required fields, unique stable identities, local destinations
and fragments; sort deterministically and fail on malformed or oversized output.
The [showcase data contract](../../packages/showcase/README.md#static-search-data-contract)
records the schema, inclusion rules and measured budget rationale.

Development and static emission use one generator. Release sealing regenerates
only the newly prepared source copy with verified release identity, then normal
immutable archive attachment/import rules apply. Historical archives are not
reconstructed or modified. This addendum concerns data guarantees only; it does
not add search UI, change ranking or claim publication from manifest versions.
