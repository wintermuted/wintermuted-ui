# Release runbook

Nx Release owns package versions, dependency-range updates, changelogs, npm publication, and GitHub releases. The checked-in workflow independently releases the six public packages below and `showcase` after compatibility checks. The private root, Storybook, and showcase are never published to npm.

This guide includes the original 1.0 split and the later standalone select package. A manifest version or successful documentation deployment is not evidence that a package has been published.

### Framework-neutral runtime packages

The independent release set additionally includes `ui-react-lucide`,
`ui-react-prism` and `ui-react-mermaid`. `scripts/stage-react-runtime.mjs` emits
external-peer ESM/declarations plus vendor-inclusive `/bundled` ESM with notices;
React and JSX runtimes remain external. Each new name needs its own publication
authorization. CI verifies both transports, including bundled-only installs with
no vendor peers. They use the same initial-release and recovery discipline as
the framework-neutral packages below.

The public release set also includes `ui-lucide`, `ui-prism`, and `ui-mermaid`,
independently versioned from the theme, React packages, and each other.
`scripts/public-packages.mjs` lists the shared publication identities and staged
roots. Their initial release uses explicit Nx `firstRelease` at 0.1.0 and the
parent of the package-introduction commit as changelog baseline, without
fabricating historical release tags.

CI stages them through `scripts/stage-runtime.mjs` after version preparation.
Published content includes ESM/declarations, self-contained classic scripts,
local runtime assets, and bundled upstream license notices. npm ESM keeps
upstream vendors as peers. The runtime adapter build must not bundle peers into
its ESM entry, inject CSS, or fetch remote grammars. Generic CSS remains in
`ui-theme`.

Configure npm trusted publishing separately for **each** new package on the Auto
Release workflow/environment, or provision an authorized initial-publication
token through the existing secret mechanism. Existing theme/React authorization
does not grant these package names. Source implementation does not prove registry
availability; do not migrate external applications until publication is verified.

Publication inspection/recovery, API reports, npm tarball attachment, and sealed
showcase identity include these packages. New snapshots verify every listed
public artifact; existing sealed snapshots without these packages remain valid
and immutable. Standalone bundle size evidence is collected separately from
existing reviewed core budgets; establish reviewed adapter budgets from actual
CI evidence rather than inventing baselines.

`ui-app-switcher` is released the same way, starting at 0.1.0, and also needs its
own publication authorization. `scripts/stage-app-switcher.mjs` stages it. Until
npm has it, apps install a tarball of the staged package that's committed to their
repository. Its built-in app list comes from `packages/ui-app-switcher/update-apps.mjs`.

## Release identities and artifacts

| Package                           | Source manifest                         | Published content                                                                                     | Tag                     |
| --------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------- |
| `@wintermuted/ui-theme`           | `packages/ui-theme/package.json`        | CSS, the CSS-loading root, README, and license                                                        | `ui-theme@X.Y.Z`        |
| `@wintermuted/ui-react`           | `packages/ui-react/package.json`        | Staged ESM, declarations, manifest, README, and license                                               | `ui-react@X.Y.Z`        |
| `@wintermuted/ui-react-select`    | `packages/ui-react-select/package.json` | Staged MultiSelect ESM, declarations, manifest, README, and license                                   | `ui-react-select@X.Y.Z` |
| `@wintermuted/ui-lucide`          | `packages/ui-lucide/package.json`       | Staged ESM, declarations, bundled classic script and notices                                          | `ui-lucide@X.Y.Z`       |
| `@wintermuted/ui-prism`           | `packages/ui-prism/package.json`        | Staged ESM, declarations, scoped CSS, bundled classic script and notices                              | `ui-prism@X.Y.Z`        |
| `@wintermuted/ui-mermaid`         | `packages/ui-mermaid/package.json`      | Staged ESM, declarations, bundled classic script and notices                                          | `ui-mermaid@X.Y.Z`      |
| `@wintermuted/showcase` (private) | `packages/showcase/package.json`        | GitHub release archive `showcase-X.Y.Z.tar.gz` containing `.nojekyll` and the static `showcase/` site | `showcase@X.Y.Z`        |

Versions are independent: a React-only change need not bump the theme. When the theme changes, Nx may also update the dependent React package and its required theme range. `preserveMatchingDependencyRanges` is disabled so an out-of-range major dependency update can be written instead of blocking release preparation.

Showcase versions advance for direct releasable changes and declared theme/React dependency updates. Its initial release is explicitly `0.1.0`, independent of the introducing commit's conventional type. No artificial historical showcase release tag is created. Subsequent releases use the latest reachable showcase tag as their baseline.

Legacy `vX.Y.Z` theme tags are retained. Do not rewrite them, move an existing package tag, or reuse an npm version for different content.

## Configuration map

| File                                    | Responsibility                                                                                                                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `nx.json`                               | Released projects, independent versions, tag format, conventional commits, dependency updates, changelogs                                                                      |
| `packages/*/package.json`               | Public exports, package files, dependencies, pack/publish targets                                                                                                              |
| `scripts/release.mjs`                   | Dry run, preparation state, and GitHub release finalization                                                                                                                    |
| `scripts/release-publication.mjs`       | First-time-name publication order, per-package authentication fallback, and exact downloadable-content verification                                                            |
| `scripts/release-push.mjs`              | Pre-publication merge check (`--check`) and atomic release tag/main reconciliation without changing prepared source identity                                                   |
| `scripts/release-source.mjs`            | Pin normal releases to the tested triggering main SHA and require original compatibility evidence for recovery                                                                 |
| `scripts/release-assets.mjs`            | Attach checksum-verified npm tarballs to existing matching GitHub releases without overwriting assets                                                                          |
| `scripts/release-documentation.mjs`     | Seal source/tag/package identity after exact npm verification and attach immutable showcase archives                                                                           |
| `scripts/stage-release-docs.mjs`        | Import sealed release archives into the `release-docs` branch and maintain the package-combination index without historical reconstruction                                     |
| `scripts/release-changelog.mjs`         | Finalize each changed project's notes from its own pre-release baseline                                                                                                        |
| `scripts/release-baseline.mjs`          | Temporary legacy/first-React baselines and first showcase/select release detection                                                                                             |
| `scripts/stage-react.mjs`               | Assemble either React package without bundling peers                                                                                                                           |
| `.github/workflows/react-package.yml`   | Full compatibility matrix reused as the release gate and by main-push/nightly CI                                                                                               |
| `.github/workflows/auto-release.yml`    | Publication, atomic Git push, finalization, and theme downstream dispatch. Node comes from the workflow revision's `.nvmrc`, so recovery can release a source that predates it |
| `.github/workflows/publish-package.yml` | Inspect publication, recover package assets, or deliberately republish an existing tagged package                                                                              |
| `.github/workflows/bump-downstream.yml` | Notify configured downstream theme consumers                                                                                                                                   |

## Version selection

Use conventional commits and preserve the intended message when squashing a PR:

| Change                                 | Example merge message                              | Expected selection                                                                                                                 |
| -------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Bug fix                                | `fix: correct dialog focus restoration`            | Patch for affected released projects                                                                                               |
| New compatible feature                 | `feat: add a component variant`                    | Minor for affected released projects                                                                                               |
| Removed export or incompatible API     | `feat!: separate CSS theme from React integration` | Major for affected released projects                                                                                               |
| Dropped Node.js line in `engines.node` | `feat!: require Node.js 24 or newer`               | Major for affected released projects. Update the [upgrade guidance](supported-platforms.md#nodejs-version) and package READMEs too |
| Non-releasable maintenance             | `chore: update repository tooling`                 | No bump unless other releasable changes exist                                                                                      |

A `BREAKING CHANGE:` footer is another way to express a breaking release. A message alone does not select every package: Nx combines commit history with affected project files and dependency relationships. Review the dry-run output rather than assuming a version from the PR title.

To release previously merged non-releasable work (such as a `refactor:`), follow it with an unscoped `fix:` commit updating release documentation inside each intended package. Package-local README changes count as affected files. For the typed TSX migration, preserve `fix: release all packages after typed TSX migration` as the merge message: the theme, React package, and showcase each receive a patch selection. Leave manifests and changelogs unchanged until Auto Release prepares them with Nx; showcase receives a GitHub archive, not an npm publication.

Zero-major adjustment is disabled. A major selection from theme 0.22.0 becomes 1.0.0, not another 0.x minor.

### The initial 1.0 split

Both source manifests were set to 1.0.0 through Nx Release's explicit version command, without creating release tags or publishing locally. Preserve an unscoped breaking merge message for the split so automated preparation selects 1.0.0 from the previous theme and initial React baselines.

Before the first standalone React release, the wrapper finds the commit that introduced `packages/ui-react/package.json` and temporarily tags that commit with its original version. It does not use the newly bumped manifest as the historical baseline. Once a real reachable `ui-react@...` release exists, that tag becomes the baseline.

For theme history without an Nx tag, the wrapper temporarily maps the latest reachable legacy `v...` tag to the equivalent `ui-theme@...` tag. Temporary tags are removed after success or failure. Missing history fails explicitly rather than silently treating the theme as a new package.

## Before merging

### Standalone react-select package

Removing `@wintermuted/ui-react/select` requires a breaking merge message for
ui-react. Consumers install `@wintermuted/ui-react-select` and its required
react-select peer; native Select stays in ui-react.

The first ui-react-select release explicitly uses Nx `firstRelease` with 0.1.0,
independent of the introducing commit's conventional type. Its changelog baseline
is the parent of the package-introduction commit (or that commit in a root-only
history). No fabricated adapter tag is created. Later releases use the latest
reachable `ui-react-select@...` tag and conventional-commit selection.

Both React packages are staged after version preparation. Publication inspection,
verified npm asset attachment, and recovery support the new package name and
`wintermuted-ui-react-select-X.Y.Z.tgz` artifact. Showcase declares the adapter as
a dependency and follows its releases; Storybook uses a workspace `*` range.

Configure trusted publishing separately for `@wintermuted/ui-react-select` on
the Auto Release workflow, or ensure the existing NPM_TOKEN fallback can publish
it. Theme/core publishing authorization does not automatically authorize the new
package. Do not migrate consumers before the new package is available on npm.

Confirm the public package boundary, update directly related documentation, and include migration instructions for breaks. For this split, external React consumers must migrate all removed subpaths, not merely upgrade the CSS dependency.

Check the `CI` result, which covers lint, formatting, the event's required React validation lane, size budgets and the Node 24 tests. Pull requests run focused React build, browser and accessibility checks; main-push and nightly CI run the full compatibility matrix. Auto Release directly waits for its own run of the reusable compatibility workflow; it does not depend on CI's other jobs or the documentation deploy. The `main` ruleset requires the `CI` check before merge.

Review the compatibility job's [public API change report](api-reports.md) for
declaration, CSS export and token changes against each package's published
release baseline. Findings are review evidence, not automatic compatibility or
semver decisions. Missing/inconclusive evidence is explicit and fails the report
step; its artifact is retained even on failure.

Preview version selection without publication:

```sh
npm run release -- --dry-run
```

Use a checkout with full reachable release history. Uncommitted edits are not conventional-commit history; preview a committed candidate when checking its release selection. The dry run does not change manifests or publish, and cleans up temporary baseline tags.

Lint, typecheck, and builds remain CI responsibilities. The runbook commands below describe workflow operations, not a requirement to run them locally before every commit.

## Automated release sequence

```mermaid
flowchart TD
    Merge["Push to main"] --> Checks["Compatibility workflow"]
    Checks --> Prepare["Nx preparation: versions, ranges, changelogs, local commit + tags"]
    Prepare --> Changes{"Any package changed?"}
    Changes -->|"No"| Stop["Finish without publication"]
    Changes -->|"Yes"| Stage["Stage public packages; build/check/archive released showcase"]
    Stage --> MergeCheck{"Prepared commit merges into main and no remote tag differs?"}
    MergeCheck -->|"No"| Block
    MergeCheck -->|"Yes"| Public{"Public packages released?"}
    Public -->|"No"| Seal
    Public -->|"Yes"| Trusted["Verify existing content; publish each missing prepared package with provenance / trusted publishing"]
    Trusted --> Result{"Publication succeeded?"}
    Result -->|"Confirmed pre-submission login rejection"| Token["Verify registry; retry only the failed package with NPM_TOKEN"]
    Result -->|"Uncertain failure and still invisible"| Block
    Token --> Retry{"Publication succeeded?"}
    Retry -->|"No"| Block["Fail: do not push release commit or tags"]
    Result -->|"Yes"| Seal["Verify every snapshot package; seal/archive any showcase release"]
    Retry -->|"Yes"| Seal
    Seal --> Push["Atomically push release commit + package tags"]
    Push --> Finalize["Create GitHub package releases"]
    Finalize --> Assets["Attach verified npm package tarballs"]
    Assets --> Archive["Attach any showcase static archive"]
    Archive --> Theme{"Theme released?"}
    Theme -->|"Yes"| Notify["Dispatch downstream theme update"]
    Theme -->|"No"| Done["Finish without theme dispatch"]
```

Auto Release runs on pushes to `main`. Compatibility checks run outside the
`auto-release` concurrency group so a stalled test cannot prevent another run
from checking its source or a manual recovery from starting. Only the `release`
job holds that group, from source selection/preparation through npm publication,
atomic Git reconciliation, and GitHub finalization. Active publication is never
automatically cancelled; `queue: max` retains up to 100 waiting release jobs
instead of replacing a pending recovery. Normal runs still require their own
successful compatibility gate and retain their tested triggering SHA.
The package recovery workflow shares the same group, non-cancelling policy, and
`queue: max`, including its read-only verification and assets-only modes.
The release job uses the GitHub environment `wintermuted-ui-theme` for all public
packages.

Before anything is published, the job runs the copied reconciliation helper with
`--check`. It fetches main, checks that origin holds none of the prepared tags at
another commit, and merges the prepared commit with main without writing a ref. A
conflict stops the run while nothing is public, and the error names the
conflicting files. Main can still move between the check and the push, so the
push repeats the same checks.

Before publishing, the job looks up every prepared package name in the registry
and publishes names that have never been published before the names that already
exist, otherwise preserving the prepared order. A first-time name needs its own
npm authorization (see [framework-neutral runtime packages](#framework-neutral-runtime-packages)),
so missing authorization stops the run before it consumes a version of an
existing package. Any lookup error other than an explicit 404 stops the run
before publication. After a name exists, it returns to the normal order.

Compatibility can finish out of push order. After acquiring the publication lock,
source selection fetches current main and tags and skips a normal source already
covered by a canonical Nx release commit on main. Evidence must be a stable
project tag that exists on origin, contains the tested source in its ancestry,
and matches its tagged manifest version. Ordinary tags, local prepared tags,
unmerged releases, and main advancement alone do not establish coverage.
The check runs inside the lock because another publisher can finish while a job
waits. A covered run reports `released=false` without installing, preparing,
publishing, or notifying consumers. Uncovered sources stay pinned to their tested
SHA. Explicit recovery still validates the original run's compatibility evidence
and is never skipped by this coverage check: npm/Git publication can have
completed while GitHub finalization or asset upload still needs recovery.

Compatibility package jobs have a 30-minute deadline, with five minutes for the
initial source behavior checks and ten minutes for the complete unit/release
integration suite. Visual jobs have a 15-minute deadline. Both React peers remain
enabled with `fail-fast: false` for independent evidence; failures and timeouts
still block normal publication. These limits fail stalled checks rather than
retrying or suppressing failed assertions.

The wrapper has three modes:

| Mode                   | Effect                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| `--dry-run` or no flag | Preview versions/changelogs; skip publication and persistent version writes                          |
| `--prepare`            | Require a clean checkout, run Nx version/changelog preparation, create local commit/tags, save state |
| `--finalize`           | Require saved state matching HEAD; create GitHub releases without re-versioning or pushing           |

Preparation writes `.nx/release-state.json` with each project's pre-release baseline commit, project version data, and prepared commit. Workflow outputs distinguish any release (`released`), a theme release (`theme_released`), and a showcase release (`showcase_released`). `projects` contains only changed npm-publishable project names; `tags` contains all release tags, including showcase. Publication is skipped when the public project filter is empty. Showcase outputs also include its version and tag.

Publication processes public projects individually. Before publishing, it checks the exact registry version and downloads its tarball, verifies SHA-1 and SHA-512, and compares the published checksum with the prepared package's `npm pack --dry-run --ignore-scripts` checksum. Identical existing content is skipped; different content or registry/transport errors fail closed. A trusted failure is checked again read-only. Token fallback is allowed only for npm's confirmed pre-submission `ENEEDAUTH` login rejection, identified from the captured summary/detail that Nx preserves; it targets only that package and uses a temporary credential configuration. A 404 after an uncertain failed command is not proof of rejection: staged/delayed visibility stops recovery without resubmission. Other failures, including generic HTTP authentication errors, are not classified as safe fallback. After a successful publication command, an explicit metadata or tarball 404 triggers read-only checks every 15 seconds for up to 10 minutes of waiting; this never retries publication. A tarball 404 before submission or after a failed command still blocks publication/fallback, rather than treating visible metadata as an absent version. Registry/transport errors, other tarball failures, and content mismatches still fail immediately. After submission, the package must be downloadable and match before Git references or releases advance. Exhausting the visibility window stops finalization and requires read-only investigation, not automatic resubmission.

Finalization generates notes separately for each changed project, from its saved baseline to the prepared commit. The React baseline advances independently of the theme, preventing earlier React-only changes from appearing again in later releases. Finalization depends on that state; a fresh tagged checkout alone cannot reconstruct it.

React is staged **after** version preparation so `dist/packages/ui-react/package.json` contains the released version and current dependency ranges, not stale compatibility-build metadata.

After finalization, CI downloads each released public package directly from npm, verifies its exact metadata identity and SHA-1/SHA-512 checksums, and attaches those original bytes as `wintermuted-ui-theme-X.Y.Z.tgz` or `wintermuted-ui-react-X.Y.Z.tgz` to the matching GitHub release. It downloads the attached asset again and compares the bytes. An identical existing asset is accepted; a different asset fails without deletion or overwrite. Upload failures are not retried automatically. These are installable npm packages, not GitHub source archives.

When showcase releases, CI builds it after version preparation and checks all built pages and relative assets. After any npm publication, sealing verifies downloadable npm SHA-1/SHA-512 content for **every** theme/core/adapter version in the snapshot, compares each prepared artifact's checksum, and checks the showcase tag points to the actual build commit. An unpublished unchanged package, mismatched artifact, dirty source, or stale build identity blocks sealing; manifest versions alone never establish publication.

Sealing regenerates only agent assets with `release` identity, independent package versions and registry checksums, and pins repository references to the archived commit. The existing archive at `dist/showcase-X.Y.Z.tar.gz` retains `.nojekyll` and `showcase/` for current URLs. CI extracts it into a fresh temporary directory and compares its complete contents with the sealed site. After finalization, archive upload verifies any existing bytes without clobbering or automatic retries. Build/check/seal/archive/upload errors fail the workflow. Showcase-only releases do not invoke npm publication or need npm publishing credentials, but still require downloadable matching public packages.

Successful Auto Release completion triggers the documentation deploy via `workflow_run`, restricted to this repository's main runs. Its `releases` job, in main and manual deployments too, reconciles GitHub release archives with the `release-docs` branch, which stores `releases/` outside `gh-pages`, and every site copies the branch's `releases/`. Sealed archives are copied unchanged to `releases/showcase-X.Y.Z/showcase/`; `releases/llms.txt` and `releases/index.json` expose exact package combinations, source revisions, and original release/archive links. Imports validate the tag commit, reject links/special files/path traversal, and refuse changed snapshot content or identity. The job only adds to the branch: it pushes without force and fails rather than change or remove a stored snapshot. PR deployments read the branch and never modify it. Historical archives without sealed identity are skipped, not rebuilt from current source.

If upload or the documentation deploy fails after npm/Git finalization, inspect the existing release/archive read-only before recovery. Never clobber an archive or move tags to make a retry pass. A manual dispatch of `deploy-showcase-pages.yml` from `main` reconciles already-uploaded archives and redeploys the site; missing archives require the original sealed artifact, not reconstructed historical documentation. Before the first sealed release, the index explicitly reports no available snapshots. Live Storybook is not immutable release evidence: snapshot component links use pinned Storybook source instead.

Closing a PR deletes its Worker Preview through `cloudflare-preview-cleanup.yml`;
if that fails, its log says how to delete the preview with `wrangler preview delete`.
Nothing publishes PR previews to GitHub Pages any more, and the notice that replaced
the old site left none on `gh-pages`.

The release commit and all selected package tags are pushed together with `git push --atomic`. This protects Git references only. npm publication is a separate external operation and is not transactional across packages.

## Publication prerequisites

All three public packages publish to npm. The release runner installs npm 11.5.1, enables provenance, and grants `id-token: write` for trusted publishing.

Configure npm trusted publishing separately for each package, using the repository and Auto Release workflow identity and matching environment where required. The new React package needs its own configuration; the theme's configuration does not authorize it automatically. If the initial package cannot yet use trusted publishing, provide an authorized `NPM_TOKEN` fallback for the first publication.

Keep `NPM_TOKEN` and `DOWNSTREAM_PAT` in GitHub secrets with the required package/repository permissions. Do not put credentials in manifests, logs, examples, or release state. GitHub's workflow token supplies Git pushes and GitHub release creation; npm authorization is separate.

For terminal GitHub operations on wintermuted-owned repositories, use wintermuted's authorized credentials. Copilot account selection is separate from repository publication identity.

## First stable release checklist

Before announcing 1.0:

1. Verify the split's breaking merge message and dry-run selections for both packages.
2. Confirm npm publication access for both package names, especially the new React package.
3. Let Auto Release publish both packages and push their release commit/tags.
4. Confirm the registry versions, package dependency ranges, and successful GitHub releases.
5. Migrate Overworld using the [1.0 guide](migration-to-v1.md); keep other React consumers on 0.x until both packages are available.

Registry verification is read-only:

```sh
npm view @wintermuted/ui-theme@1.0.0 version
npm view @wintermuted/ui-react@1.0.0 version dependencies peerDependencies
```

The automatic downstream matrix includes `wintermuted/cv`, `wintermuted/sub-killer`, and `wintermuted/jsonresume-theme-wintermuted`, not Overworld or every discovered theme consumer. Matrix fail-fast is disabled so one recipient's access or API failure does not cancel notification attempts for the others; failed dispatch jobs still report failure. After successful Auto Release publication and finalization, only `theme_released == 'true'` calls the dispatch workflow; React-only and showcase-only releases do not notify consumers. External published releases are accepted only for `ui-theme@X.Y.Z` or legacy `vX.Y.Z` tags.

Each recipient receives the repository dispatch event `ui-theme-release` with `client_payload.version` (the stable `X.Y.Z` version without a prefix) and `client_payload.release_tag` (the matching `ui-theme@X.Y.Z` or legacy `vX.Y.Z` tag). Manual calls default an omitted tag to `ui-theme@<version>` and reject mismatched or non-stable versions/tags. The existing `DOWNSTREAM_PAT` must have repository-dispatch access to all three recipients, including the resume theme; secret metadata cannot confirm its repository selection. If dispatch reports missing access, have the credential owner authorize that repository rather than replacing credentials. Their repository dispatch handlers control what happens next; a successful dispatch is not a completed consumer migration.

## Reserving a new package name

npm only accepts a trusted publisher for a package that exists. To create new names without
publishing from a developer machine:

1. Run the **Reserve New npm Packages** workflow from `main`. Set `ref` to the branch that adds
   the package. It finds every non-private `packages/*` name that npm does not have and stages a
   `0.0.0` placeholder for it with `NPM_TOKEN`.
2. Approve the staged versions on npmjs.com.
3. Add the trusted publisher to each package, using the links in the workflow summary.
4. Release within 2 days, before the new trusted publisher configuration expires.

`NPM_TOKEN` must be a granular token with read and write access to the `@wintermuted` scope. It
only needs to stage, so it keeps working after npm stops tokens from publishing directly. This
reserves names only; a new package still has to be registered for release in
`scripts/public-packages.mjs` and the release workflow.

## Recovery

Identify the failed stage and inspect npm and GitHub before retrying. Never infer that nothing published merely because the overall job failed.

| Failure                      | What may already exist                                                    | Response                                                                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Compatibility or preparation | No publication from this run                                              | Fix the reported source/configuration problem and rerun CI.                                                                                                               |
| Pre-publication merge check  | No publication from this run                                              | Reconcile main with the named files, or recover deliberately. Never publish a release that cannot reach main.                                                             |
| Trusted npm attempt          | Some package versions may exist                                           | Inspect the fallback result and registry before further action.                                                                                                           |
| Both npm attempts            | One package may have published; Git refs have not been pushed by this run | Correct permissions/content problems, then recover the failed release run. Do not reuse a published version with different content.                                       |
| Atomic Git push              | npm packages may exist; release Git refs were not updated by that push    | Resolve remote advancement/access issues and verify the exact published content before retrying. Do not force-push main.                                                  |
| GitHub finalization          | npm packages and Git tags exist                                           | Recover GitHub release creation using the prepared state from the same release context or deliberate maintainer recovery; do not republish just to create a release page. |
| Package asset upload         | npm packages and matching GitHub releases exist                           | Use assets-only recovery to attach the checksum-verified registry tarball. Never republish npm or overwrite a different existing asset.                                   |
| Showcase archive upload      | Git tags and GitHub releases exist; the static asset may be absent        | Recover the exact tagged site's checked static archive and upload it to the matching showcase release. Do not bump versions or republish npm packages.                    |
| Downstream dispatch          | Packages, tags, and GitHub releases exist                                 | Retry the dispatch for the existing theme version; do not create another package release.                                                                                 |

If main advanced after a failed run, do not blindly rerun an older preparation and publish different content under an existing npm version. Compare the release logs, manifests, tags, and registry first. A published npm version is immutable.

### Recovering a partial release before its tags were pushed

Auto Release accepts a manual `recovery_run` input identifying a failed main
Auto Release run. After correcting npm authorization, use the run that originally
published the package, not a later run that failed with different content:

```powershell
gh workflow run auto-release.yml --repo wintermuted/wintermuted-ui --ref <recovery-workflow-branch> -f recovery_run=46539159213
```

Recovery validates the run identity and fetches every page of jobs from its
specific attempt. It requires completed, successful React 18, React 19, and
visual compatibility jobs, plus success for any additional compatibility jobs,
all belonging to that same run, attempt, and source SHA. Missing, skipped,
failed, cancelled, or mismatched evidence blocks recovery before checkout.
Recovery then checks out that exact source revision; it does not substitute newer
source. It reconstructs preparation with that revision's lockfile and verifies
existing npm content before skipping publication. Any content mismatch stops
recovery; never bypass it or move an existing tag. Reconstruction is suitable only
when the original prepared artifacts were not retained and the original release
baselines are still available. Once tags exist, use the original saved state
and artifact recovery instead of re-preparing.

The workflow saves a Git bundle, prepared state, staged React packages, and built
showcase before npm publication, plus the sealed showcase archive before the Git
push. Artifacts are retained for 90 days. The push helper preserves the prepared
checkout and immutable tags, integrating their commit with newer main changes
without force-pushing. Conflicts stop recovery. Leaving `recovery_run` empty
requires a main-branch dispatch and runs the normal compatibility gate. Normal
releases stay pinned to the triggering `GITHUB_SHA` that compatibility checked,
even if main advances while checks run; newer main changes are integrated only
during the safe Git push.

This adds recovery evidence and safe Git reconciliation, not an automatic
partial-release lock. Resolve incomplete publication before starting a newer
release; a conflicting existing npm version still fails closed.

On December 1, 2026, recovery run
[46680369559](https://github.com/wintermuted/wintermuted-ui/actions/runs/46680369559)
reconstructed original run `46539159213` from source
`4af31d33ecfebb981b654819f1658a6748355504`. It verified and skipped the already
published theme `2.2.0`, published and verified React `2.2.0` and adapter `0.3.0`
using trusted publishing, and finalized all three package releases and showcase
`0.10.0` with verified assets. Their tags identify prepared commit
`be0b2cf44df393ca3e8e104f0abb75440e977cec`. Integration commit
`6e2722a193cc82687cbfe847f648d3033ddaf8d8` preserved the newer gallery changes
on main without adding them to the immutable `2.2.0` packages.
Manual Pages reconciliation
[46682303922](https://github.com/wintermuted/wintermuted-ui/actions/runs/46682303922)
completed successfully. Downstream dispatch
[46682344324](https://github.com/wintermuted/wintermuted-ui/actions/runs/46682344324)
returned HTTP 401 `Bad credentials` for all three consumers; the owner must
replace the invalid `DOWNSTREAM_PAT` before retrying notifications. This does
not invalidate the recovered npm packages, tags, or release assets.

### Complementary publication successes and staged conflicts

On December 3, 2026, Auto Release
[47139322420](https://github.com/wintermuted/wintermuted-ui/actions/runs/47139322420)
from source `f41fbd9af3349936bc32409474ce6fe9dcf63441` published and verified
theme `2.4.0`, React `2.4.0`, and select `0.5.0`, then stopped when publication
of `@wintermuted/ui-lucide@0.1.0` returned npm `404 Not Found` / missing
publication permission. All three original compatibility jobs passed. The
retained `prepared-release` artifact records prepared commit
`75bec278d566e80af5c6fa6119ecc15a5e1bf686`, its state, Git bundle, staged
packages, and built showcase. No `2.4.0` theme/React tags were present at the
December 4 investigation.

Later preparations from newer sources failed the existing-content check for
theme or React `2.4.0`; those are not fresh publication failures or permission to
replace their content. Correct npm authorization for every new framework-neutral and
React runtime adapter before recovering the original run. Prefer its retained
prepared artifacts and exact checksums over a newer preparation. Do not bump
versions, relax verification, or move tags to conceal the partial release.
The documented `recovery_run` path reconstructs the original source; it does not
automatically restore the retained artifact. Stop on any reconstruction mismatch
and recover from the original saved state instead.

As of December 20, 2026, the partial release was still unrecovered. No Auto
Release run on main had succeeded since run 47139322420. Each later run either
failed compatibility, or prepared theme or React `2.4.0` again from newer source
and stopped with the existing-content refusal, most recently
[50589214859](https://github.com/wintermuted/wintermuted-ui/actions/runs/50589214859)
on `d254046d9452c040445177bf2751037f1309cfa4`. Nx resolves current versions from
pushed tags, and `ui-theme@2.4.0`, `ui-react@2.4.0` and `ui-react-select@0.5.0`
were never pushed, so every normal run plans those versions again. A December 4
manual dispatch,
[47440668950](https://github.com/wintermuted/wintermuted-ui/actions/runs/47440668950),
created no jobs and was cancelled after 43 minutes, so no recovery job has run.

The December 20 investigation verified, without publishing, that recovery remains possible:

- An isolated `npm ci` and build of prepared commit `75bec27` reproduced all
  three registry tarballs exactly: theme `2.4.0`
  `ac1bf5edcbf1d6d80ab9662bb7952686701dbb4b`, React `2.4.0`
  `67757d12fcffbacd575a81de6583b2699bb51245`, and select `0.5.0`
  `e25dfda4cb521ab3e4916344ad2a2b80c569a80b`. Changelogs are not packed, so
  re-preparing on a later date does not change package content.
- `git merge-tree --write-tree` merged `75bec27` with main `d254046` without
  conflicts.
- Run 47139322420 is a failed `main` push run with exactly one successful
  `package (18)`, `package (19)` and `visual` compatibility job, as recovery
  requires. Its `prepared-release` artifact expires on March 3, 2027.
- None of the six runtime adapter names had been published.

To recover:

1. A package owner gives the `wintermuted-ui-theme` environment's `NPM_TOKEN`
   permission to create `@wintermuted/ui-lucide`, `ui-prism`, `ui-mermaid`,
   `ui-react-lucide`, `ui-react-prism` and `ui-react-mermaid`, or configures
   trusted publishing for each name. The token was rotated on December 4 but
   has not been exercised since.
2. Replace `DOWNSTREAM_PAT`, which has returned HTTP 401 since December 1.
   Otherwise the theme notification fails and marks the run failed after
   publication.
3. Dispatch the recovery from main, then watch it until it finishes:

   ```powershell
   gh workflow run auto-release.yml --repo wintermuted/wintermuted-ui --ref main -f recovery_run=47139322420
   ```

   Recovery runs source `f41fbd9`'s publication script. It verifies and skips
   the three published packages, publishes the six runtime packages at `0.1.0`,
   then pushes the prepared tags with a reconciliation merge into main. If a
   runtime publication is still rejected, it stops before the Git push. Correct
   the authorization and dispatch the same recovery again; never bump past
   `2.4.0`. If a dispatch creates no jobs, check the `auto-release` concurrency
   queue before dispatching again.

4. The next push to main then plans versions after the recovered tags.

On December 29, 2026, step 3 stopped being safe as written:

- [#294](https://github.com/wintermuted/wintermuted-ui/pull/294) reformatted every
  package manifest on December 27. Prepared commit `75bec27` now conflicts with
  main `145552b` in `package-lock.json` and the `showcase`, `ui-lucide`,
  `ui-react-mermaid` and `ui-react-prism` manifests. Recovery publishes before it
  pushes, so that dispatch would have published the six runtime packages at `0.1.0`
  from December 3 source and then failed at the push, leaving a second partial
  release. The pre-publication merge check now stops it before anything is
  published. Don't dispatch it until
  [#153](https://github.com/wintermuted/wintermuted-ui/issues/153) settles how
  `2.4.0` is reconciled.
- [#178](https://github.com/wintermuted/wintermuted-ui/pull/178) made the Node.js
  24 requirement a breaking change on December 21, so normal runs now plan theme
  and React `3.0.0` and select `1.0.0`, not `2.4.0`. They no longer reach the
  existing-content refusal.
- Auto Release
  [52614821472](https://github.com/wintermuted/wintermuted-ui/actions/runs/52614821472)
  on `145552b` published first-time names first, as intended. Trusted publishing
  of `@wintermuted/ui-lucide@0.1.0` was rejected before submission, and the
  `NPM_TOKEN` fallback got `404 Not Found` on `PUT`. It published nothing and
  pushed no commit or tag, so it needs no recovery. The environment's
  `NPM_TOKEN`, last changed on December 4, can't create the new names.
  `DOWNSTREAM_PAT` was last changed in May.

Once the six names are authorized, the next normal run publishes them and theme
and React `3.0.0` from current main. Recovering run `47139322420` afterwards would
no longer be possible, because its runtime `0.1.0` content would differ, and `2.4.0`
would keep no tag or GitHub release unless they were added separately. Decide in
#153 before authorizing the names.

Releases prepared after this incident publish first-time names before existing
ones (see [Automated release sequence](#automated-release-sequence)), so a
missing first-publication authorization no longer consumes existing versions.

Run `45313138618` prepared `1.0.1` from source commit `a8308b4e69c0f40b494baae1f0464004547f4b4e`. Its trusted attempt accepted theme `1.0.1` (SHA-1 `8c2bbaea765c35abaa76c2406972f1a431b23594`) but React required login. The blanket token retry accepted React `1.0.1` (SHA-1 `f403e5810f1825f843da249f0f04e251b6116467`) and failed on the previously accepted theme with `409 Cannot publish over previously staged version`. The failed aggregate status therefore does not mean either submission failed, and “staged” alone does not establish public availability or a required npm approval.

Use the recovery workflow's read-only `verify_only=true` mode to inspect an exact registry version even when its Git tag was never pushed:

```sh
gh workflow run publish-package.yml --repo wintermuted/wintermuted-ui -f release_tag=ui-theme@1.0.1 -f verify_only=true
gh workflow run publish-package.yml --repo wintermuted/wintermuted-ui -f release_tag=ui-react@1.0.1 -f verify_only=true
```

This mode downloads and verifies the tarball and reports exact dependency ranges and checksums; it does not publish, create tags, or finalize releases. Compare its checksums with the failed run before recovering missing Git references. Local npm transport failures are not proof of absent versions. If npm has accepted a version but it remains unavailable, a package maintainer must inspect npm's package settings/status and any actual approval request, or contact npm support. Do not delete/unpublish versions, bypass approval gates, or bump versions to conceal the conflict. React trusted publishing still requires its own authorized configuration; token fallback does not repair that configuration.

On November 23, 2026, read-only verification runs [45315774312](https://github.com/wintermuted/wintermuted-ui/actions/runs/45315774312) (theme) and [45315777648](https://github.com/wintermuted/wintermuted-ui/actions/runs/45315777648) (React) downloaded both `1.0.1` tarballs and verified their SHA-1/SHA-512 digests. Both SHA-1 values matched the original publication logs; React required theme `^1.0.1`. No new publication or npm approval was needed. The failed run had not pushed `ui-theme@1.0.1`, `ui-react@1.0.1`, or `showcase@0.2.1`, so registry recovery and Git/GitHub release reconciliation remain distinct.

### Delayed visibility after the component transfer

Auto Release [45551981808](https://github.com/wintermuted/wintermuted-ui/actions/runs/45551981808) prepared theme `1.0.3`, React `1.2.0`, and showcase `0.2.3` from source commit `d12d5c6da5643d2d6aedce6da79ddaa6a3dc93da`. Theme publication reported success at 05:15:59 UTC on November 25, 2026, but the immediate exact-version lookup returned 404. Read-only verification [45552452550](https://github.com/wintermuted/wintermuted-ui/actions/runs/45552452550) still returned 404 at 05:16:59. A later read-only run [45553131827](https://github.com/wintermuted/wintermuted-ui/actions/runs/45553131827) downloaded the package at 05:22:41 with SHA-1 `931a54133332d43ca90d6e6d5962ac2ee1589f1c`, matching the original upload. No upload retry was needed. This confirms delayed public visibility, not a dry-run upload; the registry's internal reason for the delay is unknown.

The locked Nx 24.0.6 publisher constructs its success message from npm's successful JSON output and Nx's own dry-run flag, and suppresses successful npm stderr. It does not independently verify availability. No Nx cache hit or configured dry-run was present in the failed publication log. The separate `npm pack --dry-run` checksum command runs in a child process and does not change the parent's environment. An inherited npm dry-run setting could theoretically mislead Nx, but it does not explain this now-downloadable matching upload.

Recovery must treat theme `1.0.3` as already published and immutable. React publication was not reached, and the release commit, tags, GitHub releases, and showcase archive were not pushed/uploaded. The failed run retained no prepared-state/package archive artifact. Before authorizing recovery:

1. Reconstruct the original prepared release in an isolated checkout of the exact source revision with the original lockfile/toolchain and release baselines. Do not prepare from newer `main` and assume the same versions contain the same content.
2. Verify theme `1.0.3` read-only again and compare the reconstructed theme package checksum with `931a54133332d43ca90d6e6d5962ac2ee1589f1c`. Stop on any mismatch. Do not republish or overwrite it.
3. Inspect React `1.2.0` read-only before any authorized publication. Rebuild only the original prepared React content, verify its version and theme dependency range, and skip it only if existing registry content matches exactly. A 404 alone does not authorize a new upload.
4. With maintainer approval, publish only a confirmed missing React package, verify its downloadable content, then reconcile the prepared release commit/tags against current `main` without force-pushing or losing newer changes. Finalize project releases and attach the matching checked showcase archive from that same recovered state. Do not use the existing-tag recovery workflow for tags that were never pushed.

### Existing-tag publication recovery

To recover only an installable GitHub package asset, select `assets_only=true`:

```powershell
gh workflow run publish-package.yml --repo wintermuted/wintermuted-ui -f release_tag=ui-theme@1.0.4 -f assets_only=true
```

Run it separately for a React tag when required. Assets-only mode runs the workflow revision's recovery script, requires an existing matching public GitHub release, and downloads the exact published npm bytes with checksum verification. It does not install dependencies, build packages, publish npm versions, create releases, or change tags. `project` and `dry_run` apply only to publication mode; `assets_only=true` explicitly requests an upload. Do not combine it with `verify_only=true`. A mismatched existing asset requires maintainer investigation; recovery never clobbers it.

The manual **Publish package (recovery)** workflow accepts an existing matching package tag and a package selection. It checks out that tag, verifies the manifest version, stages React when selected, and publishes only that project through Nx. It defaults to a dry run and never bumps versions.

Preview a tagged React publication:

```sh
gh workflow run publish-package.yml --repo wintermuted/wintermuted-ui -f release_tag=ui-react@1.0.0 -f project=ui-react -f dry_run=true
```

After inspecting the preview, a maintainer can deliberately invoke it with `dry_run=false`. A theme recovery uses `project=ui-theme` and a matching theme tag.

This workflow cannot recover a tag that was never pushed, create missing GitHub releases, or dispatch downstream updates. Those are different failure stages. It uses the npm token path with provenance, so verify that the recovery environment has valid publication authorization.

### Downstream dispatch recovery

For an already-published theme release:

```sh
gh workflow run bump-downstream.yml --repo wintermuted/wintermuted-ui -f version=1.0.0 -f release_tag=ui-theme@1.0.0
```

Do not dispatch a theme bump for a React-only release. Auto Release explicitly calls this workflow because GitHub releases created with the workflow token do not trigger another release-event workflow.

## What release automation does not do

It does not migrate consumer imports, guarantee publication is atomic across npm packages, validate external applications, or turn Pages deployment into an npm release. A dependency bump in a consumer is not sufficient for a breaking API migration.

For Overworld, upgrade imports and manifests together only after both packages are available. For release rollback, restore consumer versions and code together; do not move tags or attempt to overwrite an npm version.
