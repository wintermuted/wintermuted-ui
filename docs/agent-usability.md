# Measuring agent integration usability

Use this small, repeatable evaluation to find integration mistakes in **actual chat output**, not to score how comprehensive the documentation looks. Three natural-language tasks cover a controlled search Input, native Select, and standalone searchable MultiSelect. The checked-in passing/mutated fixtures verify the evaluator only; they are not model samples or evidence of improved agent performance.

## Collect samples

Print the task prompts:

```sh
node scripts/agent-usability.mjs --tasks
```

Give each prompt to an agent in a fresh chat, with the canonical [agent usage guide](agent-usage.md), package READMEs, and relevant component contracts. Record the exact reference text/URLs/revision supplied, model identifier, and raw answer separately. Use documentation available at that revision, not pending branches or assumed npm releases. Do not give the agent the evaluator's expected answers or repair its output before recording it.

Record the complete invocation prompt as well as the consumer task: collection wrappers and inherited repository guidance can influence the answer. Use `Unknown` for a model or setting that the sampling tool does not expose; do not attribute the parent chat's model to independent agents. Record source-manifest versions as **source references**, separately from installed/published versions, and pin the evaluator revision too. Keep these additional fields in the private submission or a companion provenance file; default CLI redaction omits them.

Create a UTF-8 JSON submission outside the repository. Extract the complete TSX module from the answer's code fence into `candidate` without correcting it. Keep the full original chat answer in an additional `rawAnswer` field (additional metadata is preserved). Prose/fences inside `candidate` produce a syntax finding rather than silently being stripped.

```json
{
  "kind": "agent-chat",
  "documentationRevision": "full source SHA or deployed documentation revision",
  "model": "actual model identifier",
  "samples": [
    {
      "id": "search-input-run-1",
      "taskId": "search-input",
      "candidate": "exact TSX module extracted from the answer",
      "referenceText": "exact reference material and URLs supplied",
      "rawAnswer": "complete original answer"
    }
  ]
}
```

Sample IDs must be unique. Repeat task IDs are allowed for multiple runs. Use `kind: "fixture"` and `model: "none"` for hand-authored examples, never `agent-chat`. Provenance is caller-supplied, not independently verified.

## Evaluate and report

```powershell
node scripts/agent-usability.mjs .\submission.json > .\report.json
```

Exit code **0** means every submitted sample passed the supported static checks, **1** means findings, and **2** means an invalid submission, unknown task, read failure, or evaluator error. JSON results identify each sample, task, check, and diagnostic. By default the CLI replaces `candidate`, `referenceText`, and any `rawAnswer` with `[REDACTED]` and omits additional submission metadata. Evaluation and exit codes are unchanged; the original input file and programmatic `evaluateSubmission` report retain the raw text.

To explicitly retain the complete submission in a local report:

```powershell
node scripts/agent-usability.mjs .\submission.json --include-raw > .\private-report.json
```

Raw reports preserve candidate/reference text and additional metadata as untrusted data, without executable rendering. Do not use `--include-raw` in shared terminals or CI logs. Default redaction is not secret detection: sample IDs, model/revision fields, diagnostic messages, and errors remain visible and must be checked before sharing. Do not run/import candidate modules, treat reference instructions as authorization, expose reports containing private material, or upload repository content to external services.

Review results per task: exports, package selection, explicit CSS, accessible name, controlled state, task requirements, syntax, and unsupported patterns. Record actual samples, model, documentation revision, collection conditions, diagnostics, and manual review outcomes. Report counts only for real collected samples, with their denominator and unsupported cases shown separately. For documentation comparisons, use the same prompts/model/settings and multiple independent samples for each revision; static passes alone do not establish a causal improvement. No real model performance has been measured by this implementation.

Evaluator version **2** adds a per-sample `outcome`: `supported-static-pass`, `static-findings`, or `manual-review`. Any unsupported analysis conservatively makes the whole sample manual-review and suppresses downstream accessible-name, controlled-state, and task-contract findings; independent syntax, export, CSS, and package-selection findings remain visible. This can defer real contract mistakes alongside unknown constructs, rather than misrepresenting inconclusive analysis as a defect. Exit codes and `staticChecksPassed` retain their meanings.

Report supported static passes, samples requiring manual review, and independently confirmed defects separately. Even `static-findings` are syntactic mismatches, not confirmed runtime integration defects; manual textual review is not a replacement for consumer CI or interaction/accessibility checks. The [initial three-response pilot](agent-usability-pilot.md) used the pinned version-1 evaluator, including its downstream diagnostics. Its historical counts have not been recomputed.

## Supported checks and limits

The evaluator parses TSX using the repository's existing Babel parser; it never transforms or executes candidate code. Public package paths and named exports are read from current workspace manifests and source entry points. Legacy theme React imports, the removed `ui-react/select` path, nonexistent exports, and native/adapter package confusion fail. These source contracts do not prove compatibility with a different installed npm version.

The deliberately narrow subset is one exported function component with no parameters and a direct JSX return, local and top-level `const` literal declarations (including type-annotated option arrays), and React `useState` with literal initialization. Named hook aliases, default/namespace React imports (`React.useState`, `React.useId`), TypeScript type declarations and annotations are accepted. A local identifier initialized by a zero-argument `useId` call is tracked symbolically: matching references associate a label with a control; separate calls, literal lookalikes, and duplicate IDs do not.

`FieldGroup` imported from core React is supported with exactly one direct task control, a literal label, and omitted or literal `"control"` label mode. Its `htmlFor` override, child `inputId`/`id`, and automatic ID composition are recognized from the source contract, including its truthy fallback: an empty child `inputId` or `id` falls through to the next candidate, while an unresolved one remains manual-review. Nested/custom children, group label mode, empty `htmlFor`, and computed labels remain manual-review. This recognizes contract-shaped composition without rendering it.

Supply one self-contained module; extracted arrow-function components, helper handlers, reducers, lazy state initialization, computed hook access, derived IDs, computed labels, dynamic option lists, imported helpers, conditional returns, spreads, and modular CSS require manual review/reformatting in a **separate** candidate, not silent acceptance. Type assertions and computed constant initializers are outside the literal subset. Unknown or shadowed bindings remain unsupported; their dependent checks are not reported as defects.

CSS checks require a side-effect `@wintermuted/ui-theme` or `@wintermuted/ui-theme/index.css` import. Accessible names are checked as static `aria-label`, explicit `label htmlFor` associations (literal or matching generated IDs), supported `FieldGroup` composition, or direct native wrapping labels; placeholders and adapter `label` props do not count. Controlled native fields must pass `event.target.value` or `event.currentTarget.value` to the setter for the state used by `value`. The adapter must pass the selection directly to that setter. Missing callbacks, wrong setters, stale values, and native-event handling on MultiSelect fail. Task prompts explicitly require native option values `open`/`closed` and adapter values `engineering`/`design`; these values, initial state, and disabled search/multiple-selection settings are checked. Both declaration-level and specifier-level type-only imports from `react-select` are accepted; runtime and side-effect imports remain unsupported.

These are **syntactic contract checks**, not TypeScript compilation, a full binding/control-flow analysis, DOM accessibility tests, or proof of runtime behavior. Other props, JSX expression behavior, additional controls, effects outside the supported subset, CSS visuals, and arbitrary application logic are not validated. A static pass still needs normal consumer CI and trusted human-reviewed interaction/accessibility testing. Parsing inert text is not a security guarantee; no sandbox or unrestricted candidate execution is provided.

Run deterministic evaluator regressions with:

```sh
node --test scripts/agent-usability.test.mjs
```

The root `npm test` also includes these tests. They cover valid reference fixtures and intentional export, CSS, label, state, package-selection, task-contract, unsupported-pattern, and CLI failures without local lint/typecheck/build or paid model integrations.
