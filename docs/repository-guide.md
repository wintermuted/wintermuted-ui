# Repository guide

Detailed setup, integration, validation and deployment guidance for the
Nx-powered npm workspace. Start with the [contributor guide](../AGENTS.md)
before making changes, or return to the [documentation index](README.md).

## Contents

- [Package metrics](#package-metrics)
- [Setup](#setup)
- [Package usage](#package-usage)
- [Nx tasks and behavioral checks](#nx-tasks)
- [Accessibility](#accessibility)
- [Static accessibility](#static-accessibility)
- [Static internationalization](#static-internationalization)
- [Local consumer linking](#local-consumer-linking)
- [Documentation deployments](#documentation-deployments)
- [Releases](#nx-release)

## Package metrics

The [root package listing](../README.md#packages) links public packages to npm.
Each Nx project matches its workspace directory name under `packages/`.

Size badges show the latest npm release's **unpacked package size** in KB/MB,
not a minified browser bundle or its dependencies. Badges for packages that have
not yet been published are unavailable until their first npm release.
Dependency counts reflect the checked-in manifest's direct `dependencies` plus
separately listed `peerDependencies`, including optional peers; they exclude
development and transitive dependencies and can differ from the latest release.
**Not measured** means the current unit coverage command does not instrument
that package, not that it has no tests. CSS coverage is not measured.

Coverage badges measure runtime-transformed React library code exercised by
component and integration unit tests, excluding tests, tooling, and CSS.
The aggregate badges combine `ui-react` and `ui-react-select`; the package
listing separates their line coverage, weighted by measured line counts rather
than averaging file percentages. The documentation deploy publishes coverage from
successful `main` deployments (package badges become available after the first
deployment with this reporter); PR previews cannot replace production coverage.
Download the `react-unit-coverage` artifact from a workflow run for the per-file
report.

[![React unit line coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted-ui.jnyeholt.io%2Fcoverage%2Flines.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/deploy-showcase-pages.yml?query=branch%3Amain)
[![React unit branch coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted-ui.jnyeholt.io%2Fcoverage%2Fbranches.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/deploy-showcase-pages.yml?query=branch%3Amain)
[![React unit function coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted-ui.jnyeholt.io%2Fcoverage%2Ffunctions.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/deploy-showcase-pages.yml?query=branch%3Amain)

[Package size budgets](package-sizes.md) separately gate real packed CSS and
JavaScript import costs in CI, with explicit peer-exclusive and peer-inclusive
cases, compressed transfer sizes, and reviewed finite headroom.

Private workspaces are not published to npm:

| Workspace            | Nx project  | Purpose                                                                        |
| -------------------- | ----------- | ------------------------------------------------------------------------------ |
| `packages/showcase`  | `showcase`  | Private, versioned static documentation and React examples powered by Vite     |
| `packages/storybook` | `storybook` | Private React component playground and interactive documentation; not released |

## Setup

Use the Node.js line in [`.nvmrc`](../.nvmrc) and npm 10 or newer. `.nvmrc` holds
only the major line, 26, and is the repository's only Node pin, as
[corpo ADR 0002](https://github.com/wintermuted/corpo/blob/main/docs/adr/0002-node-version-policy.md)
requires; nvm and fnm read it, and every workflow reads it with
`node-version-file`. The published packages declare `engines.node` `>=24`, and CI
also runs the tests on Node.js 24, the lowest line they support.

Dependencies may run install scripts only when `allowScripts` in the root
`package.json` approves them by name (`esbuild` and `nx`). `.npmrc` sets
`strict-allow-scripts`, so `npm ci` fails when a new dependency brings an install
script nobody has reviewed. Decide it with `npm install-scripts approve <name>`
or `deny <name>`. `fsevents`, a macOS-only optional dependency, is denied by hand,
because npm only records decisions for packages installed on your platform.

```sh
npm ci
npm run showcase:serve
```

Open `http://localhost:4174/showcase/`. The HTML pages, React examples, and light/dark behavior are preserved. `npm run showcase:open` starts Vite and opens the site; the `:sample-data` and `:forms` variants open those pages.

Accept `.github/github-app.yml` when prompted in the Copilot app to enable automatic dependency installation and the manual showcase script. Automatic browser opening remains disabled. Stop an existing server before starting another: port 4174 is fixed.

The setup script uses `npm ci --prefer-offline --no-audit --no-fund` to reuse
npm's shared download cache across sessions, fetching missing packages when
needed. Each worktree still gets its own fresh `node_modules` and workspace
links; installed directories are not shared or cached. Accept the updated app
configuration to apply this setting to future sessions.

For isolated React component development, run:

```sh
npm run storybook:serve
```

Open `http://127.0.0.1:6006`. [Storybook](../packages/storybook/README.md) covers all exported React components with controls, generated docs, accessibility inspection, and light/dark switching. Compound Card and ListGroup primitives are documented together with dedicated slot examples. It complements the showcase without replacing its pages. The Pages workflow publishes Storybook alongside the showcase, and CI retains a downloadable `storybook-static` artifact. Storybook remains private and is not independently released or published to npm.

## Package usage

Check [supported platforms and integration requirements](supported-platforms.md)
for package peers, native overlay features, tested environments, CSS/SSR setup
and failure recovery before choosing an integration.

### Choose the integration

Icons, highlighting and diagrams are optional. Neither the CSS theme nor core
`ui-react` installs or re-exports these integrations.

| Need              | React-owned rendering and cleanup                                              | Explicit DOM/JavaScript API, without React                                |
| ----------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Icons             | [`ui-react-lucide`: `LucideIcon`](../packages/ui-react-lucide/README.md)       | [`ui-lucide`: `enhanceIcons`](../packages/ui-lucide/README.md)            |
| Code highlighting | [`ui-react-prism`: `PrismCodeBlock`](../packages/ui-react-prism/README.md)     | [`ui-prism`: `initPrism`](../packages/ui-prism/README.md)                 |
| Diagrams          | [`ui-react-mermaid`: `MermaidDiagram`](../packages/ui-react-mermaid/README.md) | [`ui-mermaid`: `createMermaidRenderer`](../packages/ui-mermaid/README.md) |

All package names above use the `@wintermuted/` scope. Use the React components
inside React trees; they manage updates and cleanup. Use the framework-neutral
adapters for plain HTML, other frameworks, or application-managed rendering.
Do not let both APIs modify the same DOM subtree.

### Choose dependency ownership

For each optional React integration, choose one entry:

| Entry                                                      | Install                                                | Prefer when                                                                            |
| ---------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Package root, such as `@wintermuted/ui-react-lucide`       | The component plus its documented adapter/vendor peers | Sharing dependencies or tree-shaking selected Lucide icons.                            |
| `/bundled`, such as `@wintermuted/ui-react-lucide/bundled` | The component; no separate adapter/vendor install      | You want a prebuilt vendor-inclusive module. Bundled Lucide includes the full catalog. |

**External does not mean excluded from your application's final bundle.** The
default entry leaves dependencies for your application bundler to resolve,
bundle or externalize. `/bundled` includes them in our distributed JavaScript.
Both are ESM imports, not classic script globals; neither includes React or
injects CSS. Follow each README's complete installation and stylesheet example.
Use one entry per integration to avoid duplicate runtimes; different integrations
may use different entries.

The six runtime packages are not yet published. The commands in their source
guides describe intended post-publication use, not current registry availability.
For working React examples and both installation modes, see the
[optional React runtime showcase](https://wintermuted-ui.jnyeholt.io/showcase/react-runtimes.html).

### Framework-neutral delivery

The optional [Lucide](../packages/ui-lucide/README.md),
[Prism](../packages/ui-prism/README.md), and [Mermaid](../packages/ui-mermaid/README.md)
adapters support npm and self-contained classic scripts without adding vendor
dependencies to the theme or core React. Their source manifests are not proof
of npm availability; verify publication before migrating external applications.
Load CSS and initialize explicitly. See each package's consumer guide for peers,
standalone globals, local assets, and failure handling.

### Local consumption

The existing local-link helper remains CSS-only. For runtime adapters and their
optional React components, consume
the compiled `dist/packages/ui-*` output downloaded from CI, never a link to the
TypeScript source workspace. Link/install that staged directory and install the
documented adapter/vendor peers for a default entry; `/bundled` does not need
those peers. For framework-neutral classic scripts, copy the `standalone`
directory intact for plain HTML.
Local builds, lint and typechecks remain CI-owned.

### Theme and core React

For complete external application baselines, copy a [minimal consumer starter](../starters/README.md)
for CSS-only, client React, or Node SSR. Each includes its own entry files and
manifest, with explicit installation and package-version guidance.

```sh
npm install @wintermuted/ui-theme
```

```js
import "@wintermuted/ui-theme";
```

All existing modular CSS exports remain available. See [theme usage](../packages/ui-theme/README.md).

Core React implementation lives in `packages/ui-react`; MultiSelect lives in `packages/ui-react-select`. Within the workspace:

```js
import "@wintermuted/ui-theme/index.css";
import { Button, ThemeProvider } from "@wintermuted/ui-react";
import { MultiSelect } from "@wintermuted/ui-react-select";
import { initTheme } from "@wintermuted/ui-react/theme";
```

Starting with 1.0.0, `ui-theme` is CSS-only: it has no React dependencies, React exports, or compatibility copies. React consumers install `@wintermuted/ui-react`, which depends on `ui-theme` and declares the React peers. See the [1.0 migration guide](migration-to-v1.md), [documentation index](README.md), and [React package guidance](../packages/ui-react/README.md).

MultiSelect requires `@wintermuted/ui-react-select` and its react-select peer.
The old `@wintermuted/ui-react/select` export is removed; native Select remains
in ui-react, which no longer declares a react-select peer.

```sh
npm install @wintermuted/ui-react-select react-select
```

The root is now private. New monorepo tags are not a drop-in GitHub-source npm install of the theme; use npm releases or a packed theme tarball.

## Nx tasks

```sh
npm run graph
npx nx show projects
npx nx build showcase
npx nx build ui-react
npx nx build ui-react-select
npx nx pack ui-theme
npx nx pack ui-react
npx nx pack ui-react-select
```

The theme needs no CSS compilation. React's build compiles TypeScript/TSX to ESM and generates declarations in `dist/packages/ui-react`, without bundling peers. Vite builds every showcase HTML page into `dist/packages/showcase/showcase`, using relative URLs compatible with nested previews. Workspace dependencies and shared configuration participate in Nx cache invalidation.

CI owns lint, typecheck, and build validation. Every pull request, push to
`main`, and nightly schedule runs the [CI workflow](../.github/workflows/ci.yml),
with no paths filter. Pull requests run Lint, package sizes, the Node.js 24
`npm run build` and `npm test`, and the focused React workflow for build,
typecheck, browser behavior, Storybook accessibility and showcase axe scans.
The full React 18/19 compatibility matrix runs on pushes to `main` and nightly;
Auto Release keeps its own full compatibility gate. A manual CI dispatch on a
non-main branch uses the focused React workflow. The required `CI` job checks
that the event's validation lane succeeded and that no other job failed; a
skipped required lane cannot make the result green. `CI` is the one check the
`main` ruleset requires, as
[corpo ADR 0004](https://github.com/wintermuted/corpo/blob/main/docs/adr/0004-keep-pull-requests-and-default-branches-green-grouping-runs-by-pull-request.md)
describes, so add new PR jobs to its `needs`. A new push to a pull request cancels
that pull request's older CI run; a run on `main` is never cancelled once it starts.

The root `package.json` defines the standard `lint`, `format:check`, `typecheck`,
`test` and `build` scripts, and CI runs all five. `format:check` runs
[oxfmt](https://oxc.rs/docs/guide/usage/formatter); `npm run format` writes its
fixes. It checks every file except the generated files, lint fixtures and corpo
copies that `.oxfmtrc.json` ignores. Put `<!-- prettier-ignore -->` before an HTML
element whose text must keep its line breaks, such as a Mermaid diagram's source.
oxfmt writes LF line endings, so check from a checkout with LF endings.

`.git-blame-ignore-revs` lists commits that reformat code, such as
[#294](https://github.com/wintermuted/wintermuted-ui/pull/294), which formatted
the existing code, so `git blame` shows the commit that wrote each line
instead. GitHub's blame view reads it automatically. To use it locally, run
this once in your checkout:

```sh
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

Blame gives each line a listed commit changed to the commit before it, so it
also hides the few lines that commit changed on purpose; run
`git blame --ignore-revs-file=` (with nothing after `=`) to see them. Lines the
commit added, such as a closing `);` on its own line, have no earlier version
and still show it; run `git config blame.markUnblamableLines true` to mark them
with `*`. Add a commit only if it's almost all formatting, after its pull
request merges, with a comment naming the pull request.

Behavioral and package checks are available locally:

```sh
npm test
npm run test:coverage
npm run test:pack
npm run test:browser
```

`test:pack` requires compiled output for both React packages from CI; it never builds locally. `test:consumers` additionally runs TypeScript 7 bundler/NodeNext, Vite 8, and Webpack 5 consumer checks in CI, including core React usage without react-select or the standalone adapter package. Node behavior tests transform TSX source directly, and Vite resolves workspace source during showcase development.

Every browser test declares a timeout, and `test:browser` runs with `--test-force-exit`: when a test times out, node:test skips its `finally` cleanup, so the forced exit is what closes its browser and Vite server and lets the run fail promptly. Add the same flag when running a browser test file directly in CI. To wait for theme or layout transitions before measuring or running axe, use `settleAnimations` from `browser-tests/helpers/animations.js`. It polls each finite animation's `playState` with a time limit, because Chromium can leave an animation's `finished` promise pending after the animation ends.

Native overlay checks run headlessly in Chromium, Firefox, and WebKit in both
React compatibility lanes, alongside the existing Chromium Storybook keyboard/axe
and pinned visual gates. Run the focused source checks without a local build:

```powershell
node --test browser-tests/popover.test.js browser-tests/overlays.test.js browser-tests/react.test.js
```

The tests print each engine's actual version. Missing browsers, native Popover
API/ResizeObserver support, runtime errors, and failed interactions fail the
check rather than skip coverage. If a run reports missing binaries, install the
lockfile's browsers with `npx playwright install chromium firefox webkit`. CI runs
these checks in the pinned `mcr.microsoft.com/playwright` image that matches the
lockfile's Playwright version, which already has the browsers and their system
libraries, so CI never installs them through apt. A Playwright update must also
update both container image tags in `.github/workflows/react-package.yml`;
`scripts/pages-workflows.test.mjs` checks them against the lockfile. These
Playwright engines are regression coverage, not
certification of every Firefox/Safari/Chrome release or OS accessibility mode.
Popover checks cover focus, controlled dismissal, nested overlays, scrolling,
viewport resizing, flipping/clamping, and light/dark responsive axe checks.
Dialog/menu checks cover native keyboard opening, focus containment/restoration,
disabled-item navigation, selection, outside dismissal, owner-vetoed cancellation,
programmatic closure, and unmount. They use public components through Vite source
resolution; no copied implementation or visual baseline is involved.

## Accessibility

This repository follows the
[wintermuted accessibility standard](https://github.com/wintermuted/corpo/blob/main/accessibility/STANDARD.md):
**WCAG 2.2 Level AA**. [ADR 0008](adr/0008-layered-accessibility-and-visual-validation.md)
records the layered checks and [ADR 0018](adr/0018-adopt-wintermuted-accessibility-standard.md)
records the standard's adoption. Any failing layer fails CI. The
[accessibility statement](accessibility.md) is the public summary: what the
checks cover, the last manual check, and the known limitations, one for each
open barrier issue.

| Layer             | What CI checks                                                                                                                                                                                                                                                             | Where                                                                                                                                        | Workflow                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Static JSX lint   | The standard's 27 `jsx-a11y` error rules on core React, the select adapter, the React runtime wrappers, showcase React examples and Storybook                                                                                                                              | `.oxlintrc.a11y.json`, extended by `.oxlintrc.json`; see [static accessibility](#static-accessibility)                                       | Lint: `npm run test:lint-a11y`, `npm run lint:a11y`                                                         |
| Storybook         | An axe scan of every story in the built `index.json`, in light and dark themes, plus keyboard interactions and named axe cases for the stories and states in the [coverage tables](../packages/storybook/README.md#automated-interaction-and-accessibility-checks)         | `packages/storybook/tests`; `every-story.test.mjs` runs the full scan                                                                        | Focused PR checks and full React package compatibility: `npm run test:storybook`                            |
| Showcase pages    | An axe scan of every page registered in `packages/showcase/src/site.config.mjs`, in light and dark themes at 1280 px, against the built site; plus axe scans of selected pages and sections across viewports and, for overlays, Chromium, Firefox and WebKit               | `browser-tests/every-page/axe.test.js` runs the full scan; the others are `browser-tests/*.test.js`. Both use `browser-tests/helpers/axe.js` | Focused PR checks and full React package compatibility: `npm run test:showcase-axe`, `npm run test:browser` |
| Showcase palettes | An axe scan of each Theme menu palette other than the default, in light and dark themes at 1280 px, on the built home, code block, tables, forms and feedback pages; plus a contrast check of every palette's text, accent, status and slider-value colors on its surfaces | `browser-tests/every-page/palettes.test.js` and `tests/showcase-palette-contrast.test.js`                                                    | Focused PR checks and full React package compatibility: `npm run test:showcase-palettes`; Test: `npm test`  |
| Behavior          | Accessible names, keyboard behavior and native state in source tests for each React component                                                                                                                                                                              | `tests/react/*.test.js`                                                                                                                      | Node 24 `npm test` on PRs and main; full React package compatibility on main/nightly                        |
| Visual            | Reviewed screenshot baselines of selected stories                                                                                                                                                                                                                          | `packages/storybook/visual`                                                                                                                  | Full React package compatibility on main/nightly and Auto Release: `npm run test:visual`                    |

Every axe scan selects the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and
`wcag22aa`, and explicitly enables `target-size` (2.5.8), which axe-core 4.14.1
leaves off by default. axe-core has no `wcag22a` rules.
`tests/storybook-accessibility.test.js` fails if the page and Storybook policies
differ. Violations fail the check; results axe marks incomplete are logged for
manual review, not counted as passes.

**Storybook layer.** The standard's Storybook layer is met by the Playwright
axe run over every built story, not by the a11y addon's `test: 'error'`
setting. `packages/storybook/tests/every-story.test.mjs` reads every story
from the built `index.json`, waits for each render, play function and addon
check to finish, and scans it in light and dark themes; a story that pins its
own theme is scanned in that theme. Any violation fails the React package
compatibility workflow. The a11y addon's panel stays available to authors in the
Storybook UI with its default rules; it is a development aid, not the gate.

**Showcase layer.** `browser-tests/every-page/axe.test.js` scans every page in
the showcase registry, in light and dark themes, in one Chromium. It serves CI's
built showcase from `dist/packages/showcase/showcase`, or a running showcase at
`SHOWCASE_TEST_URL` (with the `/showcase/` base path and trailing slash), and
never builds. Each scan waits for the network, fonts, Mermaid diagrams and
animations to settle, stubs external requests, and fails on any violation.
Standalone previews have no theme runtime, so the scan sets their `data-theme`.
A second pass on each page runs axe's page-structure rules from
`browser-tests/helpers/page-structure.js`, which are best practice rather than WCAG tags: `page-has-heading-one`, `heading-order`,
`landmark-one-main`, `landmark-no-duplicate-main` and `landmark-unique`, with no
exclusions. `tests/showcase-page-structure.test.js`
checks the same structure in the authored pages without a browser.
`browser-tests/site-root.test.js` runs both passes on the deployment's root and
404 pages, which `scripts/stage-pages.mjs` generates outside the showcase, and
`browser-tests/moved-notice.test.js` runs them on the notices that replaced the
[old address](#the-notice-at-the-old-address).
The scan runs at one width; code samples overflow at narrower widths too, so
`tests/showcase.test.js` also requires every authored `<pre>` to be a focusable,
named region. To exempt one element from one rule, link the issue that tracks
the barrier next to the exemption.

```powershell
$env:SHOWCASE_TEST_URL = "http://127.0.0.1:4174/showcase/"; npm run test:showcase-axe
```

Against the Vite dev server the scan takes several minutes, because the dev
server transforms each page on its first request; against the built site it
takes about two.

**Not checked automatically.** Screen reader output, keyboard use outside the
scripted paths, 200% zoom, Windows contrast themes and usability need a person.
So do the WCAG 2.2 criteria axe has no rule for, including focus not obscured
(2.4.11), dragging movements (2.5.7), consistent help (3.2.6), redundant entry
(3.3.7) and accessible authentication (3.3.8). Static lint can't see spread
props, caller-supplied labels, focus or contrast, and doesn't read HTML pages,
MDX or consumer code. Before a public release, check keyboard-only use, a screen
reader, 200% zoom and 320px reflow, reduced motion, and contrast in every theme.

**WCAG checks badge.** `npm run test:showcase-axe` also writes
`test-results/showcase-axe.json` through `scripts/showcase-axe-reporter.mjs`.
The full CI matrix on `main` and nightly writes a report for each React lane.
CI's "WCAG 2.2 AA checks badge" job reads both and writes the
[standard's endpoint badge](https://github.com/wintermuted/corpo/blob/main/accessibility/STANDARD.md#endpoint-badge)
with `scripts/showcase-axe-badge.mjs`. The job still runs when compatibility
fails: missing reports create and upload a failing "no scans ran" badge, and
the required CI check remains failed. The focused PR workflow runs the page and
palette scans but does not publish a badge; previews have none. Production
deploys publish the badge from the CI run for the site they build, whether its
scans passed or failed; see [Documentation deployments](#documentation-deployments).

**Known gaps.** What the checks don't cover is listed at the end of the
statement's [Automated checks](accessibility.md#automated-checks), and barriers
under its [Known limitations](accessibility.md#known-limitations). Two notes for
contributors:

- In the dark theme, an unstyled native `<button>` gets the browser's dark
  button background with inherited text color, about 4:1 contrast. Use
  `Button` or `.wm-btn` for actions; stories and examples should not use bare
  buttons.
- Static lint runs only on JSX. The showcase's HTML pages rely on the page scans.

## Static accessibility

The Lint workflow runs the theme's CSS Stylelint and the
[physical-CSS check](#static-internationalization) over every stylesheet,
then the isolated gate
regression and `npm run lint:a11y` on every PR and push to `main`. It also supports
manual dispatch for branch validation without opening a PR. The root pins
**Oxlint 1.94.0**; Nx targets cover `ui-react/src`, `ui-react-select/src`,
`showcase/src/examples`, and Storybook's complete `src` and `.storybook` trees.
These are JSX syntax checks (including TSX), not HTML/MDX, generated output,
CSS, consumer code, typechecking, or a replacement for runtime accessibility.
Nx cache inputs include `.oxlintrc.json`, every config it extends, the JSDoc scope
plugin and the root dependency lockfile.

`.oxlintrc.json` extends `.oxlintrc.a11y.json`, an unchanged copy of the
[wintermuted accessibility standard](https://github.com/wintermuted/corpo/blob/main/accessibility/STANDARD.md)'s
shared Oxlint config. That file enables only the native `jsx-a11y` plugin and
these **27 error rules**; to change them, copy the updated corpo file rather
than editing it. `.oxlintrc.json` keeps this repository's wrapper mappings and
`controlComponents`, and may configure a shared rule but not add or weaken one.
Oxlint's default correctness category is off so unrelated lint behavior does not
change:

| Area                  | Rules (all prefixed `jsx-a11y/`)                                                                                                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Names and semantics   | `alt-text`, `anchor-has-content`, `anchor-is-valid`, `control-has-associated-label`, `heading-has-content`, `html-has-lang`, `iframe-has-title`, `img-redundant-alt`, `label-has-associated-control`, `lang`, `scope` |
| ARIA                  | `aria-activedescendant-has-tabindex`, `aria-props`, `aria-proptypes`, `aria-role`, `aria-unsupported-elements`, `no-aria-hidden-on-focusable`, `role-has-required-aria-props`, `role-supports-aria-props`             |
| Interaction and media | `autocomplete-valid`, `click-events-have-key-events`, `interactive-supports-focus`, `media-has-caption`, `mouse-events-have-key-events`, `no-access-key`, `no-distracting-elements`, `tabindex-no-positive`           |

`.oxlintrc.json` also extends `.oxlintrc.jsdoc.json`, which applies the
[JSDoc standard](https://github.com/wintermuted/corpo/blob/main/jsdoc/STANDARD.md)'s
doc-comment rules to TypeScript sources only. The Lint workflow runs the combined
config over every package with `npm run lint:jsdoc`, including the
framework-neutral adapters that have no JSX target.

Mappings identify Button and native-forwarding primitives by their JSX names,
including Card slots, lists, Nav, Table and form controls. Literal `as` overrides
use the rendered element's semantics. The pinned release has no polymorphic
allowlist: `as` is a global semantic hint, not type validation; variable element
types and aliased imports are not resolved. Map new wrappers only after checking
their actual DOM contract. Compound Switch, FieldGroup and react-select are not
pretended to be single native inputs. The label rule explicitly recognizes
native-forwarding controls and MultiSelect for nested label associations.

Spreads, expression labels and forwarded `children` are accepted where supported
by the pinned rules, not proved accessible. The control-name rule intentionally
retains upstream defaults that exclude inputs/textareas: external labels and
FieldGroup's cloned ID/ARIA relationships require runtime checks. Options inside
Select are not evidence of its name. `autoFocus` is intentionally allowed for
native modal initial focus; the role-conversion/redundancy, noninteractive
container/tabindex and static-container heuristics are not selected, preserving
native summary, scrollable regions and delegated keyboard patterns. This is an
explicit adoption set, not a complete accessibility certification.

Switch has a one-line `role-has-required-aria-props` suppression: a native
`input[type=checkbox][role=switch]` exposes its checked state without redundant
`aria-checked`, as specified by the [WAI-ARIA switch pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/).
`tests/react/Switch.test.js` verifies names, keyboard toggling, controlled updates
and native form reset without stale ARIA. The existing Storybook/browser axe and
interaction checks remain complementary gates. Do not add static-only ARIA
values that break uncontrolled state or blanket-disable rules to silence
inference limitations. Narrow exceptions must explain their dynamic/native
contract and runtime evidence; unused disable directives are errors.

RadioGroup retains its documented group/option error forwarding. ARIA 1.2
[inherits but deprecates `aria-invalid` on radio](https://www.w3.org/TR/wai-aria-1.2/#radio);
the pinned role-support table rejects it. A second single-attribute
`role-supports-aria-props` suppression preserves this existing public contract,
with `tests/react/RadioGroup.test.js` checking group/option error state, cleared
validation, names and native behavior. Group-level invalid state and per-option
error descriptions remain the preferred validation semantics; compatibility
forwarding does not endorse new use of deprecated radio properties. Removing
that contract would require a separately reviewed migration, not a lint-only fix.

Leave repository lint to CI. The permitted focused configuration check runs
only temporary JSX fixtures, verifies the installed CLI version/rule metadata
and effective config, rejects a defect for every selected rule, tests wrapper/
polymorphic/dynamic patterns and stale suppressions, and cleans up its fixtures:

```powershell
node --test tests/lint-a11y.test.js tests/react/Switch.test.js tests/react/RadioGroup.test.js
```

Rule/config behavior was checked against the
[official Oxlint configuration reference](https://oxc.rs/docs/guide/usage/linter/config.html),
[native rule reference](https://oxc.rs/docs/guide/usage/linter/rules.html),
the installed release's schema/CLI metadata, and its
[release-tagged JSX settings](https://github.com/oxc-project/oxc/blob/oxlint_v1.94.0/crates/oxc_linter/src/config/settings/jsx_a11y.rs).
When upgrading the pin, run the fixture check and review CI diagnostics before
changing mappings, exceptions or the explicit rule set.

## Static internationalization

Three checks from the [wintermuted internationalization standard](https://github.com/wintermuted/corpo/blob/main/i18n/STANDARD.md)
run in CI, from unchanged copies of the shared files in corpo's `i18n/` folder:
`.oxlintrc.i18n.json`, `tools/i18n-plugin.mjs` and `.stylelintrc.i18n.json`. To
change a rule, copy the updated corpo files rather than editing them.

| Check                                                                                   | Flags                                                                                                                                                                                                                                                         | Runs on                                                                                        |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `react/jsx-no-literals`                                                                 | Text written in JSX, and string values of user-facing attributes such as `aria-label`, `title` and `placeholder`                                                                                                                                              | Every package, through `npm run lint:jsdoc` and the `lint:a11y` Nx targets                     |
| `wintermuted-i18n/active-locale`                                                        | `toLocaleString()`, `toLocaleDateString()`, `toLocaleTimeString()` and `Intl` formatters with no locale, `undefined` or `[]`, or a hard-coded `en-US` or `en`                                                                                                 | The same                                                                                       |
| Stylelint's `property-disallowed-list` and `declaration-property-value-disallowed-list` | Physical properties such as `margin-left` and `right`; `left` and `right` values of `float`, `text-align` and `justify-*`; `left` and `right` positions and gradients; and four-value shorthands and `border-radius` values whose left and right sides differ | Every stylesheet, through `npm run lint:logical-css`, and theme CSS through `npm run lint` too |

`.oxlintrc.json` extends `.oxlintrc.i18n.json` last, and that file loads the local
plugin from `tools/`. The `lint:a11y` cache inputs include both. Tests and stories
are exempt from both lint rules, as the shared file sets.

`.stylelintrc.json` extends `.stylelintrc.i18n.json` after `stylelint-config-standard`
and keeps only the theme's own rules, such as the `:dir()` ban from
[ADR 0020](adr/0020-follow-dir-in-theme-css.md), so the physical-CSS rules have a
single definition. The theme's `lint` target applies all of it, and its cache
inputs include both files. `npm run lint:logical-css` applies the shared file
alone to every stylesheet, which brings in those the theme's lint doesn't see:
the adapters' styles, Storybook's preview, the starters and the showcase.
`.stylelintignore` leaves out build output. Neither check sees a `style` prop or
styles set from script.

Component packages follow all three: built-in English defaults are default prop
values, decorative glyphs such as the Toast dismiss cross are named constants,
and `Pagination`, `NumberStepper` and `FacetFilter` format with a `locale` prop. So does the
[sortable table recipe](recipes.md#create-a-sortable-table) that apps copy. The private
showcase and Storybook are English documentation that doesn't ship, and the
browser tests cover pseudo-localized component text instead; see
[ADR 0019](adr/0019-library-neutral-internationalization-contract.md). Their
exceptions are tracked in [#168](https://github.com/wintermuted/wintermuted-ui/issues/168):

- `.oxlintrc.json` turns `react/jsx-no-literals` off for `packages/showcase/**`
  and `packages/storybook/**`.
- The showcase's sample-data page formats its US-dollar amounts with a one-line
  `active-locale` exception.
- `.stylelintignore` leaves out the three stylesheets that lay out the showcase's
  own pages: `showcase.css`, `home.css` and `docs-search.css`. None of their
  physical properties styles a right-to-left demo. The showcase's other
  stylesheets, including the examples and page templates that apps copy, are
  checked.

The theme's deliberate physical declarations, such as ColorPicker's explicitly
named `right` placement, carry one-line Stylelint exceptions that give the
reason. They link no issue because there's nothing to fix: the placement is
physical by contract, or a separate right-to-left rule mirrors the result. Any
new exception needs a reason, and a link to an issue labeled `i18n` unless the
standard's Exceptions section waives it.

```powershell
node --test tests/lint-i18n.test.js tests/lint-direction.test.js
```

## Local consumer linking

```sh
npm run link:local -- ../sub-killer ../cv
npm run unlink:local -- ../sub-killer ../cv
```

These Bash helpers resolve relative paths from the invoking directory and link the CSS-only theme workspace, not the private root. Internal npm workspaces are linked automatically during installation. For React consumer linking, see the migration guide.

## Documentation deployments

`deploy-showcase-pages.yml` ("Deploy Documentation") builds the documentation site and deploys `main`'s to the `wintermuted-ui` Cloudflare Worker at `https://wintermuted-ui.jnyeholt.io/` ([#308](https://github.com/wintermuted/wintermuted-ui/issues/308)), following corpo's [hosting runbook](https://github.com/wintermuted/corpo/blob/main/hosting/README.md) and [ADR 0021](adr/0021-host-the-documentation-on-cloudflare-workers.md). The links in this repository name it: [Showcase](https://wintermuted-ui.jnyeholt.io/showcase/) and [Storybook](https://wintermuted-ui.jnyeholt.io/storybook/). Nothing deploys to the old GitHub Pages address, `https://wintermuted.github.io/wintermuted-ui/`, any more. It shows [a notice](#the-notice-at-the-old-address) that the documentation has moved.

The site is one tree in `dist/site/`: the root page and the 404 page, `showcase/`, `storybook/`, `coverage/`, in production the [WCAG checks badge](#accessibility) at `badges/accessibility.json`, and `releases/`. Production builds and deploys it after CI finishes on each push to `main` and each nightly run, passed or failed, so the site ships with the badge from CI's scans of the same commit. It also deploys after Auto Release and when dispatched from `main`; a run dispatched from another ref builds nothing. Every build sets `SITE_URL` to the new address, previews included, so canonical and `og:url` tags name it.

The workflow has four jobs:

- `releases`, in production only, adds each newly sealed showcase GitHub release to the `release-docs` branch, which stores `releases/` outside `gh-pages`. It's the only job that can push. It uses only Node's built-in modules, pushes without force, and fails rather than change or remove a release the branch already holds.
- `site` builds and checks both sites and coverage, assembles the site with `scripts/stage-pages.mjs` and `scripts/stage-release-docs.mjs`, writes [`robots.txt` and the sitemap](#search-engines), and uploads it as the `site` artifact. Its token can only read.
- `cloudflare` deploys that artifact with the Wrangler version `package-lock.json` pins. It's the only job with the Cloudflare token, from the `cloudflare` environment, which only `main` can use, and it checks out only `wrangler.jsonc`, the lockfile and `.nvmrc`.
- `cloudflare-health` checks that the address serves each part of the site, `robots.txt` and the sitemap included.

A pull request that changes the documentation builds the same site, without the badge. `cloudflare-preview.yml` then publishes that run's `site` artifact as a Worker Preview at `pr-<number>-wintermuted-ui.wintermuted.workers.dev` and links it in a comment, and `cloudflare-preview-cleanup.yml` deletes the preview when the pull request closes. Both come from corpo's template, run from `main` and never check out the pull request's code. Nothing publishes pull request previews to GitHub Pages any more, and the [notice](#the-notice-at-the-old-address) leaves none on `gh-pages`.

A new push to a pull request cancels that pull request's older run. Every other run has a concurrency group of its own, so it's never cancelled, whether it's running or still waiting. The `releases` and `cloudflare` jobs each wait in a queue of their own, whose `queue: max` keeps pending runs from being replaced by newer ones (up to GitHub's 100-pending-run limit). Production always builds `main`'s current commit, not the commit that triggered the run. When its turn comes, it deploys only if that commit is still `main`'s head, the `release-docs` branch hasn't moved since the site read it, and the run is on its latest attempt; otherwise the run that moved them deploys instead. So runs that finish out of order can't publish older content or fewer releases. A deploy after CI skips itself when `main` has moved past the commit CI scanned, or when that CI run has a later attempt, because the newer run deploys instead. Release commits on top of the scanned commit don't count as moving past it, so CI's deploy still publishes a release that Auto Release pushed before CI finished. A release commit has Nx Release's `chore(release): publish` subject and one parent, and changes only `package.json`, `package-lock.json` and `CHANGELOG.md` files; a commit with that subject that changes anything else needs its own scan. Deploys after Auto Release or by hand publish the badge of the newest finished, uncancelled CI push run that scanned the commit they build or, for a release commit, which gets no CI run of its own, the commit it was released from. With no such run, for example while `main`'s CI is still running, the deploy skips with a notice and the published site and badge stay until `main`'s CI run deploys. A missing or malformed badge from the chosen run publishes as `failing · no scans ran`.

### Moving the documentation

`scripts/documentation-url.json` sets the documentation's root URL once. The generated `llms.txt` and the published-consumer check read it. `node --test scripts/documentation-url.test.mjs` fails when a tracked file links to another documentation root, including through a badge's endpoint URL. It doesn't check changelogs and ADRs, which keep their history, or tests, which also use example hosts.

Once the new root serves the whole tree, including `releases/`, point every link at it:

```sh
node scripts/documentation-url.mjs https://docs.example.test/
```

The script rewrites each link to the old root, as written and percent-encoded, in every tracked file except changelogs and ADRs, including tests that expect the production URL. Then it updates the setting and lists the files it changed. Commit them; the next releases publish READMEs, the skill and `llms.txt` with the new links. Set the new host's deploy settings separately. The [agent usage guide](agent-usage.md#if-the-documentation-moves) covers what stays at the old address and for how long.

### The notice at the old address

`publish-moved-notice.yml` ("Publish the moved notice") replaced the old GitHub Pages site with notices on 2026-12-29, in [run 52582617774](https://github.com/wintermuted/wintermuted-ui/actions/runs/52582617774), after the links had moved and nothing read files from the old address any more, as step 4 of corpo's [hosting runbook](https://github.com/wintermuted/corpo/blob/main/hosting/README.md) asks. It runs only by hand from `main`. The `github-pages` environment lets only `main` deploy and needs no reviewer, so the dispatch is the only action:

```sh
gh workflow run publish-moved-notice.yml --ref main
```

- `build` runs `scripts/build-moved-site.mjs` on a checkout of `gh-pages`, with the old address from the Pages settings and the new one from `scripts/documentation-url.json`. Each page outside `releases/` becomes a page that says the documentation has moved and links to the same page at the new address, which it also names as canonical. A short script adds the query and fragment the reader arrived with, such as a Storybook story or a search, to that link. Nothing navigates by itself: there's no redirect, meta refresh or timer. Each Markdown or text file, such as `showcase/llms.txt` and the agent docs, becomes a short Markdown notice that names its new address, for agents. Every other address, old previews included, gets the 404 notice. The job's token can only read, and it installs nothing.
- `replace`, the only job that can push, copies the notices over everything on `gh-pages` except `releases/`. It stops before pushing if `releases/` would change or a preview would remain, and it pushes without force, so the old site stays in the branch's history. It runs no repository script.
- `publish` deploys `gh-pages` to Pages, then checks that the old pages and text files show the notice, that other addresses show it with a 404 status, and that `releases/` is unchanged.

Running it again publishes the same notices. It's the only workflow that deploys to Pages or pushes to `gh-pages`. `releases/` stays at the old address, unchanged, for 12 months after the move. To undo the notice, revert its commit on `gh-pages` and deploy the branch to Pages again, for example with `cleanup-showcase-preview.yml` restored from history, which republished `gh-pages` as it was.

### Cloudflare Worker configuration

`wrangler.jsonc` configures the Worker, copied from corpo's [hosting template](https://github.com/wintermuted/corpo/tree/main/hosting). Its assets directory is `dist/site/`, the site the deploy assembles. It has no `main` or `build`, so the jobs that hold the Cloudflare token run only Wrangler on the site CI built.

`scripts/stage-pages.mjs` stages the root page, the 404 page, the showcase and Storybook in a fresh `dist/site/`. It copies `packages/showcase/site-root/` unchanged to the site's root, because Cloudflare reads `_headers` only there. `_headers` sets the security headers, lets other Storybooks read and frame this one's, and keeps `workers.dev` previews, Storybook and older releases out of [search results](#search-engines).

Unknown paths get `404.html` with a 404 status. `stage-pages.mjs` generates it beside the root `index.html`, and its links are root-absolute, so they work at any depth. `/showcase/` serves its `index.html`, and `/showcase/buttons.html` redirects to `/showcase/buttons`, which serves the same page.

To check it locally without a Cloudflare account, assemble the site the way the deploy does, then serve it at `http://localhost:8787`:

```sh
export SITE_URL=https://wintermuted-ui.jnyeholt.io/
npm run showcase:build
npm run storybook:build
node scripts/stage-pages.mjs
node scripts/stage-release-docs.mjs
node scripts/search-files.mjs dist/site
npx wrangler deploy --dry-run
npx wrangler dev
```

`stage-release-docs.mjs` copies `releases/` from the `release-docs` branch, as every deploy does. The deploy also copies `coverage/` from `npm run test:coverage` into the site and, in production, adds the badge; a local check can leave them out. Only the deploy's `releases` job runs `stage-release-docs.mjs --publish`, which adds new releases to the branch.

### Search engines

The site follows corpo's [search standard](https://github.com/wintermuted/corpo/blob/main/search/STANDARD.md) ([#319](https://github.com/wintermuted/wintermuted-ui/issues/319)). Once the `site` job has assembled the site, `releases/` included, `scripts/search-files.mjs` writes two files at its root for `SITE_URL`:

- `robots.txt`, as the standard gives it: every crawler may read every page, for search results and AI answers, and it names `https://wintermuted-ui.jnyeholt.io/sitemap.xml`. Previews have the same file. It has no `Disallow`, because a crawler that can't fetch a page can't see its `noindex`.
- `sitemap.xml`, which lists each indexable page at the address the Worker serves it from, such as `/showcase/buttons`, not `/showcase/buttons.html`, which redirects there. It has no `priority` or `changefreq`.

The script reads every HTML file in the site, so what each page says about itself decides whether it's listed:

| Pages                                                                                             | Listed | Why                                                                                     |
| ------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------- |
| The showcase's documentation pages, `/showcase/` included                                         | Yes    | They're the documentation.                                                              |
| The root page, `/`                                                                                | No     | Its canonical URL is `/showcase/`, as the standard says for wintermuted-ui.             |
| The 404 page                                                                                      | No     | `noindex`, as on every not-found page.                                                  |
| `/showcase/search`                                                                                | No     | `noindex`: without a query, it's an empty search form.                                  |
| The theme playground's preview frame, the three template previews and the three layout mock pages | No     | `noindex`: they're previews and mock pages that the documentation shows or opens.       |
| Storybook, `iframe.html` included                                                                 | No     | `X-Robots-Tag: noindex` from `/storybook/*` in `_headers`.                              |
| Older releases' documentation, `/releases/*`                                                      | No     | `X-Robots-Tag: noindex` from `/releases/*` in `_headers`. See below.                    |
| Every `workers.dev` address, such as a pull request's preview                                     | No     | `X-Robots-Tag: noindex` from `https://:version.:subdomain.workers.dev/*` in `_headers`. |

A showcase page gets `noindex` from `noindex: true` on its registration in `packages/showcase/src/site.config.mjs`, which can't be combined with a `description`, because a described page names its canonical URL. A page that names no canonical URL is listed only when it's a registered showcase page; any other page without one, or with a relative canonical URL, two of them or one that redirects, stops the build. So nothing is listed or left out by accident. The homepage is the only showcase page with a canonical URL so far; [#320](https://github.com/wintermuted/wintermuted-ui/issues/320) adds the rest, each equal to its sitemap address. Text and data files, such as `showcase/llms.txt`, the agent docs and the JSON files, aren't pages, so the sitemap doesn't list them.

**Older releases.** Each sealed release under `releases/` is an older copy of the showcase, with the same pages at other addresses. Indexed, they'd compete with the current pages in search results and send readers to outdated documentation, so only the current showcase is indexable. Readers who need a release reach it from the version menu or `releases/llms.txt`. A release's HTML never changes, so `_headers` sends `noindex` for it rather than its pages. It doesn't name the current page as canonical, because a page can be renamed or removed since that release.

**`lastmod`** is the date of the newest commit to the files the page's content comes from: its source in `packages/showcase/src/pages/`, plus the component catalog's sources (the React packages, the theme's styles, the stories and the reference examples) for the pages that show reference sections, and `packages/showcase/src/apps.json` for the pages that link to the other apps. Navigation and the shared layout aren't a page's own content, so they don't date it. Git needs the full history for this, so the `site` job checks out with `fetch-depth: 0`. A shallow clone gets no `lastmod`, never the build date.

The job's "Check robots.txt and the sitemap" step fails unless `robots.txt` names the sitemap and the sitemap lists `/showcase/` with `lastmod` dates. After a deploy, `cloudflare-health` checks that the address serves `robots.txt` as `text/plain`, naming the sitemap, and `sitemap.xml` as `application/xml`, listing `/showcase/`. `node --test scripts/search-files.test.mjs` covers the script and `_headers`, and `scripts/pages-workflows.test.mjs` the workflow's steps.

## Nx Release

See the [release runbook](releases.md) for the full workflow, authentication boundaries, first-publication checklist, and failure-stage recovery.

Nx Release manages independent versions, conventional-commit version selection,
project changelogs, and GitHub releases. The release runbook lists the public
packages and their publication requirements; the root, showcase and Storybook
remain private.

The private showcase starts at `0.1.0` and uses `showcase@X.Y.Z` tags. Its own releasable changes and updates to declared theme/React dependencies produce new showcase versions. Each showcase GitHub release includes `showcase-X.Y.Z.tar.gz`, containing `.nojekyll` and the built `showcase/` site directory. Nested page sources and shared templates live under its `src` directory, with stable public page URLs. See the [showcase package guide](../packages/showcase/README.md). External documentation-framework distribution is deferred.

```sh
npm run release -- --dry-run
```

`fix:` yields patch releases, `feat:` minor releases, and breaking changes major releases, including before version 1.0. A merge without releasable changes does not force a bump. Nx determines affected projects from changed files.

For migration, the wrapper temporarily maps the latest reachable legacy `vX.Y.Z` tag to `ui-theme@X.Y.Z`, preserving the existing version baseline and avoiding replay of historical commits. Before the first standalone React release, it also establishes a temporary React baseline from the commit that introduced its package manifest and that manifest's initial version. Temporary tags are removed even if Nx fails. New releases use `ui-theme@X.Y.Z` and `ui-react@X.Y.Z`; legacy tags are untouched.

The main workflow validates compatibility, prepares Nx version/changelog changes, stages React when public packages release, and builds/checks any released showcase before archiving it. It publishes only changed public projects with provenance using trusted publishing or the `NPM_TOKEN` fallback, then pushes the release commit/package tags, creates GitHub releases, and attaches the static-site archive. Showcase-only releases skip npm publication entirely. Each project's release notes use its own saved pre-release baseline. Theme releases call downstream dispatch explicitly, since releases created with `GITHUB_TOKEN` do not trigger another release-event workflow. React-only and showcase-only releases do not republish the unchanged theme or dispatch a theme bump.

The manual publish workflow is recovery-only and defaults to a dry run. It never bumps versions.

The 1.0 split is a breaking release for both packages. Preserve the breaking-change marker in the merge commit (`feat!: separate CSS theme from React integration`) so automatic version selection resolves 1.0.0 from the existing baselines. Configure trusted publishing for `@wintermuted/ui-react` on the Auto Release workflow, or ensure the `NPM_TOKEN` fallback can publish both packages. Do not migrate external React consumers until both 1.0.0 packages are available on npm.

The later react-select split removes `ui-react/select` and also requires a
breaking merge message. The adapter's first independent release is explicitly
0.1.0, with no fabricated historical release tag. Configure trusted publishing
for `@wintermuted/ui-react-select` separately, or authorize the token fallback.
