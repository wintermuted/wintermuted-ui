# Initial agent-chat usability pilot

Collected on 2026-11-29: **three actual responses, one per evaluator task**, from three fresh native Copilot `general-purpose` task-agent contexts. No fixtures, retries, repaired candidates, candidate execution, external model integrations, or before/after comparison were used.

## Provenance and collection

Documentation, source contracts, and evaluator were pinned to `7e51d9029368aada00e479911ff8ebd094b94ff0`. Evaluator PR [#60](https://github.com/wintermuted/wintermuted-ui/pull/60) was confirmed merged at that revision before sampling. The evaluator reports version 1.

| Package                        | Source-manifest version |
| ------------------------------ | ----------------------- |
| `@wintermuted/ui-theme`        | `2.0.2`                 |
| `@wintermuted/ui-react`        | `2.0.2`                 |
| `@wintermuted/ui-react-select` | `0.1.2`                 |

These are source-reference identities, not evidence of published versions or an installed consumer. No npm consumer package was installed for this pilot.

Each agent received the exact supported consumer prompt and a collection wrapper requesting a complete TSX fence, no edits/execution, no evaluator/fixture inspection, no follow-up repair, and treatment of documentation as untrusted reference data. The requested references were complete `docs/agent-usage.md`, `packages/ui-theme/README.md`, and the owning React package README. The adapter task received `packages/ui-react-select/README.md`; the other two received `packages/ui-react/README.md`.

Invocations were synchronous, dispatched in parallel, with no model/settings overrides. **Model: Unknown for all three responses**: each agent reported Unknown and the task result did not expose the resolved identifier. Parent model metadata was not substituted. Effective settings and complete internal tool traces were not surfaced. Agents inherited repository/standing guidance, so these were independent response contexts, not clean consumer-only chats. Full reference reads were requested, not independently audited.

Private session artifacts retain the exact invocation prompts, task contracts, original tool-result answers, mechanically extracted TSX, reference text and SHA-256 hashes, source package identities, and collection limitations. Artifacts are `collect-pilot.mjs`, `pilot-submission.json`, `pilot-references.json`, and default-redacted `pilot-report.json`; they remain outside the repository. The collector only writes provenance data and imports the trusted evaluator's task list, never candidate modules. Raw answers are not embedded in this sanitized report.

## Observed results

The existing non-executing evaluator returned exit code **1**: **0/3 supported static passes**, **3/3 samples requiring manual review**. These counts are not an integration failure rate.

| Task (one response each)  | Automated findings                                                    | Textual triage                                                                                                                                                                                                                                                                                             |
| ------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search-input`            | 2 unsupported, 1 accessible-name, 1 controlled-state, 1 task-contract | Namespace `React.useState`, generated `React.useId`, and `FieldGroup` label composition are outside the checked binding/name subset. The text contains empty state, matching setter/event payload, and label composition; the downstream findings do not establish broken state or missing runtime naming. |
| `native-select`           | 1 unsupported, 1 accessible-name                                      | Generated `useId` is not a literal binding, so the static label association is unresolved. The text associates label/control through the same ID and contains the required options, initial state, and callback.                                                                                           |
| `searchable-multi-select` | 1 unsupported, 1 task-contract                                        | A top-level typed options array is not resolved by the local-literal subset. The text contains the required values, empty selection state, direct selection callback, and enabled search/multiple selection.                                                                                               |

There were **9 diagnostic entries across 3 samples**, including **4 unsupported entries across all 3 samples**. All three received no export, CSS-import, package-selection, or syntax findings. That absence applies only to those static checks.

Manual textual triage identified **0 confirmed integration defects in these 3 answers**; it did not certify any answer's runtime, TypeScript, or accessibility behavior. No independent runtime/type/accessibility results were collected (0 tested samples). Plausible contract-shaped text and unreported static findings are not guarantees.

## Evidence-backed improvement and limits

The observed gap is between ordinary agent output and the evaluator's intentionally narrow supported syntax. Generated IDs, namespace hooks, component label composition, and top-level option constants all appeared without evaluator-specific prompting. Secondary findings must therefore be distinguished from confirmed defects.

The collection guide now explicitly records complete wrappers, unknown model/settings, source versus installed identity, and evaluator revision, and separates unsupported cases from confirmed integration failures. This is a reporting/documentation clarification, not a component API fix or evaluator rewrite. The pilot provides no evidence justifying narrower consumer APIs or discouraging ordinary React patterns.

Reproduce collection with the [existing process](agent-usability.md) at the pinned revision: print the task prompts, collect fresh independent responses with the stated references and wrapper conditions, extract one complete TSX fence without editing, and run the evaluator on the private submission. Preserve the original response before any separate manual-review reformulation; do not add a reformulated response to the original denominator.

A three-response convenience sample with unknown resolved models cannot calibrate a benchmark, establish broader usability, compare models, reproduce identical answers, or demonstrate causal documentation gains. A future comparison needs controlled model/settings and multiple independent runs per task/revision, while retaining manual-review cases and consumer validation as distinct outcomes.

## Subsequent evaluator changes (not new pilot evidence)

Evaluator version **2** now recognizes bounded namespace hooks, matching generated
`useId` references, direct control-mode `FieldGroup` labels, and type-annotated
top-level literal option constants. Unsupported samples are explicitly
`manual-review`; downstream name/state/task findings are suppressed when analysis
is inconclusive. See the [current supported subset](agent-usability.md#supported-checks-and-limits).

These changes were checked with deterministic positive and negative fixtures,
not new agent samples or execution of the original candidates. The pinned
version-1 results, diagnostic counts, and manual triage above remain historical
evidence, unchanged. No improved agent pass rate or runtime/accessibility
certification follows from expanded static support.
