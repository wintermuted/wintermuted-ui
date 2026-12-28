# Package import size budgets

The **Package size budgets** workflow measures public npm content, not source-file
totals or the npm unpacked-size badges. It uses the existing Nx React staging
targets and Vite consumer bundler; it does not change publication, prepack guards,
compatibility, browser, Storybook, or accessibility gates.

## Measurement contract

Every case bundles a fresh entry against real `npm pack` tarballs: source CSS from
`ui-theme`, compiled ESM from `dist/packages/ui-react` and
`dist/packages/ui-react-select`. Tarballs are extracted into an isolated consumer
package under `node_modules`, so public export maps and packed file selection
apply, not workspace TSX aliases. Consumer peers/transitives resolve from the
root's unchanged `npm ci` lockfile. This deliberately reuses the locked tooling
instead of installing floating peer versions in another consumer pipeline.
Existing packed-consumer compatibility checks separately exercise installation
with and without peers.
The consumer uses a fixed, exclusively created scratch path because Vite's
library output can include module-path comments. Each CI invocation measures
twice and requires identical reports/hashes, retaining both output sets. A
pre-existing scratch path fails instead of deleting another process's files.

| Case                                | Public imports                                | Measurement                                            |
| ----------------------------------- | --------------------------------------------- | ------------------------------------------------------ |
| theme-aggregate                     | Theme root (all CSS)                          | CSS plus any emitted JS loader                         |
| theme-modular                       | Tokens, global base, Button CSS               | Selected CSS plus any emitted JS                       |
| core-button-library / consumer      | Button from core barrel                       | Library contribution / reachable peer-inclusive output |
| core-interactive-library / consumer | Dialog, Tabs, Menu from core barrel           | Library contribution / reachable peer-inclusive output |
| theme-helper                        | initTheme, getThemeScript from ui-react/theme | React-free JavaScript                                  |
| select-library / consumer           | MultiSelect from standalone adapter           | Adapter contribution / reachable peer-inclusive output |
| core-all-library                    | All runtime core exports                      | Full-barrel tree-shaking reference, also budgeted      |

**Library** cases exclude only React and React DOM (and their subpaths); the
adapter additionally excludes react-select and its subpaths. All other
dependencies remain bundled and count toward the budget. **Consumer** cases
externalize nothing: reachable production React, React DOM, react-select and
transitive code count. They retain exported component values, not an empty
unused-import entry. These are import costs, not whole applications: no
`createRoot`, HTML, app shell, network headers, fonts, or application code.
CSS is deliberately separate from React imports.

`process.env.NODE_ENV` is explicitly production, target is ES2020, ESM output
uses Vite's Oxc library minifier and Lightning CSS minification, and sourcemaps
are disabled. Vite's ESM library minification preserves pure annotations and
does not promise the same whitespace treatment as an application build.
Budgets apply to exactly this repeatable output, not an assumed best-case size.

Raw size is the actual emitted JS/CSS byte count. Gzip (level 9) and Brotli
(quality 11) are computed separately for **each emitted file**, then summed,
matching independent compressed transfers rather than a concatenated archive.
Machine-readable JSON stores exact integer bytes; summaries use KB (1024 bytes)
or MB (1024 KB). A limit is inclusive; even one byte above fails.

Boundary guards inspect raw resolution requests before externalization and
resolved modules during bundling. CSS/helper entries reject React, and CSS
rejects the React package even through its React-free helper; all non-select
entries reject react-select and the adapter; the adapter rejects core; React and
helper entries reject implicit CSS. Unresolved imports fail normally. Button and
interactive library bundles must be smaller than the full barrel, and Button
must emit its implementation without other core component implementations.
`modules` in the report lists **emitted** modules with positive rendered length,
not every source traversed by the bundler.

## Environment and evidence

The job uses Ubuntu 24.04 x64, the Node line in `.nvmrc`, its bundled npm,
UTC/C.UTF-8 and the root lockfile. The runner rejects other measurement
platforms and Node lines. `.nvmrc` holds only the major line, so a Node patch
release doesn't need a new baseline: the comparison checks the recorded Node
line, and every other environment value exactly.
The report records the actual Node/Vite/peer versions, source revision, CI run
URL, lockfile SHA-256, package versions and packed-tarball SHA-256 hashes.

`scripts/package-size-budgets.json` holds explicit limits and the reviewed
baseline totals/provenance. CI never edits it. Every run retains `report.json`, `summary.md`,
and emitted files in the `package-sizes-<full revision>` artifact for 30 days.
Measurement failures also retain `failure.txt`; absent compiled exports, invalid config,
missing/tampered output, and excess size fail instead of skipping. Job summaries
show actual/budget sizes and deltas from the baseline. Artifacts can be downloaded
to compare code and module lists before approval. This is comparison with a fixed
reviewed baseline, not an automatically fetched previous green run.
Enforcing runs also retain the exact `budgets.json` used and `comparison.json`
(schema version, current/baseline revisions, pass status, and failure list).

## Deliberate review/update process

Initial limits came from [reproducible production run 46321494942](https://github.com/wintermuted/wintermuted-ui/actions/runs/46321494942)
at `90a8e32a7479f9d38d1047561b7e95aaace6a430`; both downloaded output sets,
file hashes and raw/compressed sizes were verified identical. This superseded
the preliminary collection's random scratch-path comments. Library contributions and the small helper
receive 15% headroom for focused implementation changes. CSS and peer-inclusive
cases receive 10% to flag transfer/dependency growth earlier. Each metric rounds
up to the next 64-byte boundary (less than 0.0625 KB additional allowance).
These are finite initial allowances, not permission to expand limits later.

1. Inspect the failed case's raw/gzip/Brotli delta, emitted code, module list,
   dependency/lockfile changes and the existing packed-consumer boundary checks.
   Fix accidental growth or coupling; do not raise budgets to make CI green.
2. For intentional growth, collect evidence using the workflow's manual
   `collect_only` option. It measures without enforcing budgets, is explicitly
   labeled non-gating, and never changes the checked-in config. PR/push checks
   always enforce budgets.
3. Download and verify the CI artifact. Compare the exact same environment and
   matrix against the checked-in baseline. Explain changed behavior, per-case
   measurements, and finite headroom in the change review.
4. Manually update only justified limits/baseline evidence in the config and
   rerun the normal enforcing workflow. Dependency/bundler/runtime upgrades
   require remeasurement and explicit review too; never silently normalize them.
   A collection-only success is not proof of passing the enforcing gate.

### Reviewed gallery/navigation aggregate growth

PR #90 combined opt-in gallery media-viewer CSS with the merged nested-navigation
styles. The enforcing [run 46545593879](https://github.com/wintermuted/wintermuted-ui/actions/runs/46545593879)
reported 109.41 KB raw aggregate CSS against the initial 106.63 KB limit.
The [collection run 46546098524](https://github.com/wintermuted/wintermuted-ui/actions/runs/46546098524)
at `0577b25d1dd222579e98c174187915d61a3fae88` reproduced 109.41 KB raw,
13.78 KB gzip and 11.92 KB Brotli. Both retained output sets, file hashes and
per-file compression sizes were verified identical. The aggregate contains
only CSS and an empty JavaScript entry; inspected output includes the intended
gallery styles and nested-navigation direction/logical-property compatibility
selectors, not a new runtime dependency.

The maintainer explicitly approved raising **only the aggregate raw limit to
110 KB**, leaving 0.59 KB of finite headroom. The original baseline/provenance
and all other limits remain unchanged, including the 13.88 KB gzip and
12.06 KB Brotli limits. This approval does not authorize further increases.

### Reviewed heading-permalink aggregate growth

PR #97's enforcing [run 46708506160](https://github.com/wintermuted/wintermuted-ui/actions/runs/46708506160)
exceeded the aggregate limits after adding opt-in heading-permalink styling.
The deliberate [collection run 46709155436](https://github.com/wintermuted/wintermuted-ui/actions/runs/46709155436)
at `22e5143b14cea11bb3c6104d03278924e41d4756` reproduced 111.26 KB raw,
13.98 KB gzip and 12.07 KB Brotli. Both retained output sets, file hashes and
per-file compression sizes were verified identical, including agreement with
the failed enforcing run.

Compared with successful main run 46699429235, only the aggregate changed:
+1.84 KB raw, +0.20 KB gzip and +0.15 KB Brotli. Inspection of the emitted CSS
showed only the intended permalink rules and generated logical-property/RTL
compatibility selectors; the JavaScript entry stayed empty. All other import
cases and the measurement environment were unchanged. No dependency or
lockfile changes were introduced by this feature.

On 2026-12-01 the maintainer explicitly approved raising only the aggregate
limits to **112 KB raw, 14.0625 KB gzip and 12.1875 KB Brotli**. These leave
approximately 0.74 KB, 0.09 KB and 0.11 KB of finite headroom respectively.
The original baseline/provenance and every other limit remain unchanged.
This approval does not authorize further increases. The normal enforcing
workflow must still pass; collection-only success is not a substitute.

### Reviewed CodePreview and grid-tabs aggregate growth

PR #106 added the reusable CodePreview and two-column grid-tabs styles.
The [collection run 47234110561](https://github.com/wintermuted/wintermuted-ui/actions/runs/47234110561)
at `3237a5a980361a21b53d34d43d09639d286fb17f` reproduced **112.99 KB raw,
14.21 KB gzip and 12.27 KB Brotli** aggregate CSS. Repeated collection outputs
and the failed enforcing run had identical aggregate CSS hashes. Inspection
found the intended component styles, not duplicated stylesheets or new runtime
dependencies.

On 2026-12-03 the maintainer explicitly approved aggregate-only limits of
**113 KB raw, 14.25 KB gzip and 12.3125 KB Brotli**, after reviewing the measured
sizes and the alternative of retaining existing limits and reducing CSS.
The original baseline/provenance, measurement contract and every other limit
remain unchanged. This finite approval does not authorize further increases;
the normal enforcing workflow must still pass.

### Reviewed modal Drawer aggregate growth

PR #126 added a native Dialog-composed modal Drawer and its scoped edge layout.
The [collection run 47467618317](https://github.com/wintermuted/wintermuted-ui/actions/runs/47467618317)
at `b7f8f301f4f6aca1424874149e2ea5bf61779cd3` reproduced **115.91 KB raw,
14.44 KB gzip and 12.47 KB Brotli** aggregate CSS. Both output sets,
file hashes and per-file compression sizes were verified identical.
Inspection showed intended Drawer rules and generated logical-property
compatibility selectors, not extra copies of Dialog/Button or new dependencies.

Compared with successful main [run 47459904823](https://github.com/wintermuted/wintermuted-ui/actions/runs/47459904823),
the aggregate grew by 2.92 KB raw, 0.23 KB gzip and 0.20 KB Brotli.
On 2026-12-04 the maintainer explicitly approved aggregate-only limits of
**116.5 KB raw, 14.5 KB gzip and 12.625 KB Brotli**, leaving approximately
0.59 KB, 0.06 KB and 0.16 KB of finite headroom respectively.
The original baseline/provenance, measurement contract and every other limit
remain unchanged. This approval does not authorize further increases;
the normal enforcing workflow must still pass.

Do not manufacture compiled artifacts locally. Run focused behavior checks
without compilation:

```powershell
node --test scripts\package-sizes.test.mjs
```

Measurement runs only in CI after the existing Nx build targets:

```powershell
npm run size:measure
```

Limitations: one locked React 19 peer set and one Vite import-cost matrix, not
React 18/application/SSR/Webpack bundle guarantees. Those compatibility checks
remain independent. This is not an npm download-size or browser performance
budget, and compression models transfer size without network overhead.

### Reviewed Pagination aggregate growth

PR #125's [collection run 47460953280](https://github.com/wintermuted/wintermuted-ui/actions/runs/47460953280)
at `ed6c8e0b314bb02b43acc623eb76b13d226dc217` measured **114.916 KB raw,
14.416 KB gzip and 12.4365 KB Brotli**. Both retained reports and aggregate
file hashes matched. Removing the single emitted Pagination block, including
generated RTL compatibility selectors, reproduced main-base aggregate CSS
exactly. The JavaScript entry stayed empty; no duplicate sheet, vendor runtime,
dependency or lockfile change was introduced.

Against [main-base run 47457950715](https://github.com/wintermuted/wintermuted-ui/actions/runs/47457950715)
at `d49981779b5f0cabf36bcac4cd7fddc6be598a9c`, with the identical recorded
environment and lockfile, aggregate growth was **1.9297 KB raw, 0.2041 KB gzip
and 0.1689 KB Brotli**. Every other import case was unchanged except the expected
full-core export contribution, which remained below its existing limits.

On 2026-12-04 the maintainer explicitly approved the smallest rounded
aggregate-only limits: **114.9375 KB raw, 14.4375 KB gzip and 12.4375 KB Brotli**.
These leave only approximately 0.022 KB, 0.022 KB and 0.001 KB of rounding
headroom. The original baseline/provenance and every other limit remain
unchanged. Drawer is a separate deliverable; this approval does not cover it
or authorize any future increase. Collection-only success is not an enforcing
gate pass; the normal workflow must still pass.

### Reviewed Pagination on merged Drawer main

After integrating Drawer from `main`, PR #125's enforcing
[run 47473764217](https://github.com/wintermuted/wintermuted-ui/actions/runs/47473764217)
exceeded the existing raw/gzip aggregate limits. The deliberate
[collection run 47474433364](https://github.com/wintermuted/wintermuted-ui/actions/runs/47474433364)
at `c3ec2ca9d292b2c5c93368469fec4de7bc5689cf` reproduced **117.8779 KB raw,
14.6543 KB gzip and 12.6172 KB Brotli**. Both output sets and the enforcing
artifact had identical cases, file hashes and compression sizes.

Against exact [main run 47473321829](https://github.com/wintermuted/wintermuted-ui/actions/runs/47473321829)
at `f30b15d1541142f18b0f8bb49982b54bb631c8e1`, removing the single **1.9297 KB**
Pagination CSS insertion reproduced main byte-for-byte. JavaScript stayed empty;
environment and lockfile matched. Aggregate gzip/Brotli deltas were **0.2109 KB /
0.1494 KB**. Every other case was unchanged except the expected full-core export,
which remained within its limits. There was no duplicate stylesheet or new vendor.

On 2026-12-04 the maintainer separately approved **117.9375 KB raw and 14.6875 KB
gzip**, retaining **12.625 KB Brotli**. These are the smallest rounded raw/gzip
limits, with approximately 0.0596 KB / 0.0332 KB of headroom. Original baseline,
Brotli and every other limit remain unchanged. This approval covers this exact
combined head only, not future growth; neither prior independent approval was
treated as permission. Normal enforcing CI must pass after the update.

### Reviewed Press typography on merged main

PR #127's [collection run 47543401499](https://github.com/wintermuted/wintermuted-ui/actions/runs/47543401499)
at `a36c6555feab364975d6213c13762bd8452f4472` reproduced **117.8877 KB raw,
14.6260 KB gzip and 12.6504 KB Brotli**. Both retained reports and actual emitted
file hashes match, including the [enforcing failure 47542518169](https://github.com/wintermuted/wintermuted-ui/actions/runs/47542518169).

Against the previously approved combined-head collection run 47474433364 above,
the recorded environment and lockfile are identical. Emitted aggregate CSS
differs only in canonical heading/monospace font declarations and removal of
redundant code-copy resets/fallbacks. JavaScript stays empty, with no duplicated
sheet or vendor growth. Every other case is unchanged except the intended
modular theme CSS, which remains within its existing limits. Aggregate growth
is **0.0098 KB raw and 0.0332 KB Brotli**; gzip decreased by **0.0283 KB**.

On 2026-12-05 the maintainer explicitly approved **only 12.6875 KB aggregate
Brotli**, conditional on this reproducible evidence of intentional typography
growth. This smallest rounded limit leaves approximately **0.0371 KB** of
headroom. Raw/gzip limits, original baseline/provenance and every other case
limit remain unchanged. This approval does not authorize future increases;
collection-only success is not an enforcing gate pass.

### Proposed internationalization aggregate growth

PR #169 (closes #166) makes the theme mirror right to left. It converts the
remaining one-sided `left`/`right` placement to logical properties, and mirrors
the gallery navigation and action-disclosure glyphs. The enforcing check failed
because main already sat within 0.05 KB of the aggregate limits.

Size work before this proposal:

- One-sided `inset-inline-start`/`-end` and `:dir(rtl)` expand into long
  `:lang()` selector lists for older build targets. The branch uses equal inline
  insets with an auto margin and `[dir="rtl"]` selectors instead.
- Symmetric centering and spacing use direction-neutral shorthands, so the
  bundler doesn't expand them into logical longhands.

The [collection run 50745006058](https://github.com/wintermuted/wintermuted-ui/actions/runs/50745006058)
at `634b51c6fcda36655644bc93486df14c02ff0c40` measured **118.2617 KB raw,
14.7070 KB gzip and 12.6982 KB Brotli**. Both emitted aggregate CSS files
match. Against green [main run 50703690730](https://github.com/wintermuted/wintermuted-ui/actions/runs/50703690730)
at `a90e06a907546f08468e4da176869946d3a951c9`, the environment and lockfile
are identical.

The aggregate grew by **383 bytes raw, 83 bytes gzip and 49 bytes Brotli**.
The emitted CSS differs only in:

- logical placement for the toast, gallery, code copy, checkbox filter and
  ranked list;
- viewer margin resets;
- two `[dir="rtl"]` glyph mirrors.

JavaScript stays empty. The modular theme is unchanged. The core React cases
grew only through the new optional text props, within their existing limits.

**Pending maintainer approval**, the PR proposes the smallest 64-byte-rounded
aggregate-only limits: **118.3125 KB raw, 14.75 KB gzip and 12.75 KB Brotli**.
They leave about 0.05 KB of headroom on each metric. The original
baseline/provenance and every other limit stay unchanged. If the proposal is
declined, revert the budget commit and drop RTL CSS fixes instead. This
proposal doesn't authorize future growth.

### Proposed Node 26 measurement environment

The change for #173 and #174 moves every Node pin to `.nvmrc`, which holds the
Node 26 line, as [wintermuted ADR 0002](https://github.com/wintermuted/corpo/blob/main/docs/adr/0002-node-version-policy.md)
requires. The size job used to run on an exact `22.23.5` pin, so the enforcing
check would fail on the environment change alone.

The [collection run 50954050698](https://github.com/wintermuted/wintermuted-ui/actions/runs/50954050698)
at `aa0cada50118553207166c671c224a647ef2787c` measured on Node `v26.13.1`.
Against the Node `v22.23.5` [main run 50943788801](https://github.com/wintermuted/wintermuted-ui/actions/runs/50943788801)
at `f5a93677ec0c4e089efa5e4e4eb0b3377a0f3beb`:

- Every emitted file in all 10 cases has the same SHA-256, so every raw, gzip
  and Brotli total is unchanged. The run's repeated build matches too.
- Vite, React, React DOM, react-select, the platform and the architecture are
  unchanged.
- The lockfile hash and tarball hashes differ, because the branch adds `oxfmt`,
  esbuild's optional platform binaries and `engines` fields. None of them reach
  the measured output.

**Pending maintainer approval**, the PR changes only
`baseline.environment.node` to `v26.13.1`. The comparison checks the Node major
line, so later Node 26 patch releases don't need a new baseline. The original
baseline revision, totals, provenance and every limit stay unchanged. If the
proposal is declined, the size job can't run on the `.nvmrc` line and the Node
policy can't be met.

### Direction rules without language lists

The change for #171 replaces the theme's `:dir(rtl)` rules with `[dir="rtl"]`
ancestor selectors, as [ADR 0020](adr/0020-follow-dir-in-theme-css.md)
records. Lightning CSS lowers `:dir()` to long `:lang()` selector lists for any
target without native `:dir()`, including this measurement's ES2020 target, but
leaves attribute selectors alone. The measurement target is unchanged.

Measured locally with this measurement's Vite configuration, which reproduces
the 118.2617 KB raw, 14.7070 KB gzip and 12.6982 KB Brotli that PR #169's
collection run recorded for main:

| Case            | Main (raw / gzip / Brotli)      | Change                          | Saving                  |
| --------------- | ------------------------------- | ------------------------------- | ----------------------- |
| theme-aggregate | 118.2617 / 14.7070 / 12.6982 KB | 115.1953 / 14.6670 / 12.6611 KB | 3.0664 KB / 41 B / 38 B |
| theme-modular   | 22.2998 / 3.0332 / 2.6289 KB    | 21.3945 / 3.0264 / 2.6133 KB    | 0.9053 KB / 7 B / 16 B  |

The aggregate raw limit returns to its value before PR #169, **117.9375 KB**,
leaving 2.74 KB of headroom. The gzip and Brotli savings are
smaller than PR #169's 64-byte increases, so those limits stay at 14.75 KB and
12.75 KB, and their headroom grows from 44 and 53 bytes to 85 and 91. The
original baseline/provenance and every other limit stay unchanged. The
enforcing check on the pull request confirms these sizes.
