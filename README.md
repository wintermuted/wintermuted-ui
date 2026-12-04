# Wintermuted UI

[![Build and compatibility](https://github.com/wintermuted/wintermuted-ui/actions/workflows/react-package.yml/badge.svg?branch=main)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/react-package.yml?query=branch%3Amain)
[![CSS and JSX accessibility lint](https://github.com/wintermuted/wintermuted-ui/actions/workflows/lint.yml/badge.svg?branch=main)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/lint.yml?query=branch%3Amain)

[![React unit line coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted.github.io%2Fwintermuted-ui%2Fcoverage%2Flines.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/deploy-showcase-pages.yml?query=branch%3Amain)
[![React unit branch coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted.github.io%2Fwintermuted-ui%2Fcoverage%2Fbranches.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/deploy-showcase-pages.yml?query=branch%3Amain)
[![React unit function coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted.github.io%2Fwintermuted-ui%2Fcoverage%2Ffunctions.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/deploy-showcase-pages.yml?query=branch%3Amain)

Nx-powered design-system monorepo using npm workspaces and one root lockfile.

Coverage badges measure runtime-transformed React library code exercised by component and integration unit tests, excluding tests, tooling, and CSS. The badges above combine `ui-react` and `ui-react-select`; the package listing below separates their line coverage, weighted by measured line counts rather than averaging file percentages. The Pages workflow publishes coverage from successful `main` deployments (package badges become available after the first deployment with this reporter); PR previews cannot replace production coverage. Download the `react-unit-coverage` artifact from a workflow run for the per-file report.

[Package size budgets](docs/package-sizes.md) separately gate real packed CSS and
JavaScript import costs in CI, with explicit peer-exclusive and peer-inclusive
cases, compressed transfer sizes, and reviewed finite headroom.

## Packages

Package names link to npm; all use the `@wintermuted/` scope. Each Nx project
matches its workspace directory name under `packages/`.

Size badges show the latest npm release's **unpacked package size** in KB/MB,
not a minified browser bundle or its dependencies. Badges for packages that have
not yet been published are unavailable until their first npm release.
Dependency counts reflect the checked-in manifest's direct `dependencies` plus
separately listed `peerDependencies`, including optional peers; they exclude
development and transitive dependencies and can differ from the latest release.
**Not measured** means the current unit coverage command does not instrument
that package, not that it has no tests. CSS coverage is not measured.

| Package (npm) | Workspace / Nx project | Unpacked size | Unit line coverage | Dependencies | Purpose |
| --- | --- | --- | --- | --- | --- |
| [ui-theme](https://www.npmjs.com/package/@wintermuted/ui-theme) | `ui-theme` | ![ui-theme unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-theme?label=unpacked) | N/A (CSS) | 0 | Framework-independent CSS theme |
| [ui-react](https://www.npmjs.com/package/@wintermuted/ui-react) | `ui-react` | ![ui-react unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-react?label=unpacked) | [![ui-react unit line coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted.github.io%2Fwintermuted-ui%2Fcoverage%2Fui-react-lines.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/deploy-showcase-pages.yml?query=branch%3Amain) | 1 + 2 peers | Core React components and declarations |
| [ui-react-select](https://www.npmjs.com/package/@wintermuted/ui-react-select) | `ui-react-select` | ![ui-react-select unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-react-select?label=unpacked) | [![ui-react-select unit line coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted.github.io%2Fwintermuted-ui%2Fcoverage%2Fui-react-select-lines.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/deploy-showcase-pages.yml?query=branch%3Amain) | 1 + 3 peers | Independently published react-select adapter |
| [ui-lucide](https://www.npmjs.com/package/@wintermuted/ui-lucide) | `ui-lucide` | ![ui-lucide unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-lucide?label=unpacked) | Not measured | 1 + 1 peer | Framework-neutral icons, npm ESM and bundled classic scripts |
| [ui-prism](https://www.npmjs.com/package/@wintermuted/ui-prism) | `ui-prism` | ![ui-prism unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-prism?label=unpacked) | Not measured | 2 + 1 peer | Highlighting with local grammars and scoped syntax CSS |
| [ui-mermaid](https://www.npmjs.com/package/@wintermuted/ui-mermaid) | `ui-mermaid` | ![ui-mermaid unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-mermaid?label=unpacked) | Not measured | 2 + 1 peer | Explicit, strict diagram rendering |
| [ui-react-lucide](https://www.npmjs.com/package/@wintermuted/ui-react-lucide) | `ui-react-lucide` | ![ui-react-lucide unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-react-lucide?label=unpacked) | Not measured | 0 + 2 peers | React icons; external or bundled vendor ESM |
| [ui-react-prism](https://www.npmjs.com/package/@wintermuted/ui-react-prism) | `ui-react-prism` | ![ui-react-prism unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-react-prism?label=unpacked) | Not measured | 0 + 2 peers | React highlighting; external or bundled vendor ESM |
| [ui-react-mermaid](https://www.npmjs.com/package/@wintermuted/ui-react-mermaid) | `ui-react-mermaid` | ![ui-react-mermaid unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-react-mermaid?label=unpacked) | Not measured | 0 + 2 peers | React diagrams; external or bundled vendor ESM |

Private workspaces are not published to npm:

| Workspace | Nx project | Purpose |
| --- | --- | --- |
| `packages/showcase` | `showcase` | Private, versioned static documentation and React examples powered by Vite |
| `packages/storybook` | `storybook` | Private React component playground and interactive documentation; not released |

## Documentation

Contributors and coding agents should start with the portable [contributor guide](AGENTS.md) for source ownership, component/showcase/Storybook update expectations, and focused checks. Public package-local `AGENTS.md` files instead guide consumers integrating installed dependencies.

Start with the [documentation index](docs/README.md) for package selection and upgrade paths. The [architecture guide](docs/architecture.md) explains source ownership, dependency direction, styling, React boundaries, SSR, and showcase deployment. The [release runbook](docs/releases.md) covers version selection, publication prerequisites, the 1.0 launch, and recovery.

The [architecture decision records](docs/adr/README.md) preserve the rationale
behind major choices and define how contributors propose or supersede decisions.
Historical records distinguish implementation evidence from reconstructed rationale.

For agent chat, use the [agent usage guide](docs/agent-usage.md) and [task-oriented recipes](docs/recipes.md) for settings/validated forms, searchable lists, sortable tables, destructive confirmations, and dark mode with SSR. The [composition showcase](https://wintermuted.github.io/wintermuted-ui/showcase/recipes.html) and Storybook Recipes group run shared application-owned examples. Showcase deployments include an [agent-readable index](https://wintermuted.github.io/wintermuted-ui/showcase/llms.txt) linking to plain Markdown guides, focused recipes, and individual component contracts, generated from the existing documentation.

For supplied Figma context, screenshots, or written designs, use the repository's
[Wintermuted design-to-code skill](docs/agent-usage.md#design-to-code-skill).
It reuses the existing catalog and tokens without requiring Figma connectivity.

The [theme playground](https://wintermuted.github.io/wintermuted-ui/showcase/theme-playground.html)
supports portable light/dark JSON presets and share links. The showcase header
switches between source docs and sealed release snapshots, with independent
package versions and an explicit fallback when a page did not exist in a release.
See the [showcase guide](packages/showcase/README.md#documentation-version-navigation)
for availability and preset-format limits.

## Setup

Use Node.js 22.23.5 or newer and npm 10 or newer. Volta pins the development runtime.

```sh
npm ci
npm run showcase:serve
```

Open `http://localhost:4174/showcase/`. The HTML pages, React examples, and light/dark behavior are preserved. `npm run showcase:open` starts Vite and opens the site; the `:sample-data` and `:forms` variants open those pages.

Accept `.github/github-app.yml` when prompted in the Copilot app to enable automatic dependency installation and the manual showcase script. Automatic browser opening remains disabled. Stop an existing server before starting another: port 4174 is fixed.

For isolated React component development, run:

```sh
npm run storybook:serve
```

Open `http://127.0.0.1:6006`. [Storybook](packages/storybook/README.md) covers all exported React components with controls, generated docs, accessibility inspection, and light/dark switching. Compound Card and ListGroup primitives are documented together with dedicated slot examples. It complements the showcase without replacing its pages. The Pages workflow publishes Storybook alongside the showcase, and CI retains a downloadable `storybook-static` artifact. Storybook remains private and is not independently released or published to npm.

## Package usage

Check [supported platforms and integration requirements](docs/supported-platforms.md)
for package peers, native overlay features, tested environments, CSS/SSR setup
and failure recovery before choosing an integration.

### Choose the integration

Icons, highlighting and diagrams are optional. Neither the CSS theme nor core
`ui-react` installs or re-exports these integrations.

| Need | React-owned rendering and cleanup | Explicit DOM/JavaScript API, without React |
| --- | --- | --- |
| Icons | [`ui-react-lucide`: `LucideIcon`](packages/ui-react-lucide/README.md) | [`ui-lucide`: `enhanceIcons`](packages/ui-lucide/README.md) |
| Code highlighting | [`ui-react-prism`: `PrismCodeBlock`](packages/ui-react-prism/README.md) | [`ui-prism`: `initPrism`](packages/ui-prism/README.md) |
| Diagrams | [`ui-react-mermaid`: `MermaidDiagram`](packages/ui-react-mermaid/README.md) | [`ui-mermaid`: `createMermaidRenderer`](packages/ui-mermaid/README.md) |

All package names above use the `@wintermuted/` scope. Use the React components
inside React trees; they manage updates and cleanup. Use the framework-neutral
adapters for plain HTML, other frameworks, or application-managed rendering.
Do not let both APIs modify the same DOM subtree.

### Choose dependency ownership

For each optional React integration, choose one entry:

| Entry | Install | Prefer when |
| --- | --- | --- |
| Package root, such as `@wintermuted/ui-react-lucide` | The component plus its documented adapter/vendor peers | Sharing dependencies or tree-shaking selected Lucide icons. |
| `/bundled`, such as `@wintermuted/ui-react-lucide/bundled` | The component; no separate adapter/vendor install | You want a prebuilt vendor-inclusive module. Bundled Lucide includes the full catalog. |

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
[optional React runtime showcase](https://wintermuted.github.io/wintermuted-ui/showcase/react-runtimes.html).

### Framework-neutral delivery

The optional [Lucide](packages/ui-lucide/README.md),
[Prism](packages/ui-prism/README.md), and [Mermaid](packages/ui-mermaid/README.md)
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

For complete external application baselines, copy a [minimal consumer starter](starters/README.md)
for CSS-only, client React, or Node SSR. Each includes its own entry files and
manifest, with explicit installation and package-version guidance.

```sh
npm install @wintermuted/ui-theme
```

```js
import "@wintermuted/ui-theme";
```

All existing modular CSS exports remain available. See [theme usage](packages/ui-theme/README.md).

Core React implementation lives in `packages/ui-react`; MultiSelect lives in `packages/ui-react-select`. Within the workspace:

```js
import "@wintermuted/ui-theme/index.css";
import { Button, ThemeProvider } from "@wintermuted/ui-react";
import { MultiSelect } from "@wintermuted/ui-react-select";
import { initTheme } from "@wintermuted/ui-react/theme";
```

Starting with 1.0.0, `ui-theme` is CSS-only: it has no React dependencies, React exports, or compatibility copies. React consumers install `@wintermuted/ui-react`, which depends on `ui-theme` and declares the React peers. See the [1.0 migration guide](docs/migration-to-v1.md), [documentation index](docs/README.md), and [React package guidance](packages/ui-react/README.md).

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

CI owns lint, typecheck, and build validation. Behavioral and package checks are available locally:

```sh
npm test
npm run test:coverage
npm run test:pack
npm run test:browser
```

`test:pack` requires compiled output for both React packages from CI; it never builds locally. `test:consumers` additionally runs TypeScript 7 bundler/NodeNext, Vite 8, and Webpack 5 consumer checks in CI, including core React usage without react-select or the standalone adapter package. Node behavior tests transform TSX source directly, and Vite resolves workspace source during showcase development.

Native overlay checks run headlessly in Chromium, Firefox, and WebKit in both
React compatibility lanes, alongside the existing Chromium Storybook keyboard/axe
and pinned visual gates. Run the focused source checks without a local build:

```powershell
node --test browser-tests/popover.test.js browser-tests/overlays.test.js browser-tests/react.test.js
```

The tests print each engine's actual version. Missing browsers, native Popover
API/ResizeObserver support, runtime errors, and failed interactions fail the
check rather than skip coverage. If a run reports missing binaries, install the
lockfile's browsers with `npx playwright install chromium firefox webkit` (CI also
uses `--with-deps`). These Playwright engines are regression coverage, not
certification of every Firefox/Safari/Chrome release or OS accessibility mode.
Popover checks cover focus, controlled dismissal, nested overlays, scrolling,
viewport resizing, flipping/clamping, and light/dark responsive axe checks.
Dialog/menu checks cover native keyboard opening, focus containment/restoration,
disabled-item navigation, selection, outside dismissal, owner-vetoed cancellation,
programmatic closure, and unmount. They use public components through Vite source
resolution; no copied implementation or visual baseline is involved.

## Static accessibility

The Lint workflow runs existing CSS Stylelint unchanged, then the isolated gate
regression and `npm run lint:a11y` on every PR and push to `main`. It also supports
manual dispatch for branch validation without opening a PR. The root pins
**Oxlint 1.94.0**; Nx targets cover `ui-react/src`, `ui-react-select/src`,
`showcase/src/examples`, and Storybook's complete `src` and `.storybook` trees.
These are JSX syntax checks (including TSX), not HTML/MDX, generated output,
CSS, consumer code, typechecking, or a replacement for runtime accessibility.
Nx cache inputs include the config and root dependency lockfile.

`.oxlintrc.json` enables only the native `jsx-a11y` plugin and these **27 error
rules**; Oxlint's default correctness category is off so unrelated lint behavior
does not change:

| Area | Rules (all prefixed `jsx-a11y/`) |
| --- | --- |
| Names and semantics | `alt-text`, `anchor-has-content`, `anchor-is-valid`, `control-has-associated-label`, `heading-has-content`, `html-has-lang`, `iframe-has-title`, `img-redundant-alt`, `label-has-associated-control`, `lang`, `scope` |
| ARIA | `aria-activedescendant-has-tabindex`, `aria-props`, `aria-proptypes`, `aria-role`, `aria-unsupported-elements`, `no-aria-hidden-on-focusable`, `role-has-required-aria-props`, `role-supports-aria-props` |
| Interaction and media | `autocomplete-valid`, `click-events-have-key-events`, `interactive-supports-focus`, `media-has-caption`, `mouse-events-have-key-events`, `no-access-key`, `no-distracting-elements`, `tabindex-no-positive` |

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

## Local consumer linking

```sh
npm run link:local -- ../sub-killer ../cv
npm run unlink:local -- ../sub-killer ../cv
```

These Bash helpers resolve relative paths from the invoking directory and link the CSS-only theme workspace, not the private root. Internal npm workspaces are linked automatically during installation. For React consumer linking, see the migration guide.

## Pages deployments

Production documentation remains at [Showcase](https://wintermuted.github.io/wintermuted-ui/showcase/), with [Storybook](https://wintermuted.github.io/wintermuted-ui/storybook/) alongside it. Pushes to `main` publish both sites together. Pull requests publish `/previews/pr-<number>/showcase/` and `/previews/pr-<number>/storybook/`; the preview comment links to both after a successful Pages deployment. Closing a PR removes both preview directories and republishes the remaining site.

Deployments consume built output, not copied source. Production replacements preserve all PR previews, and a PR deployment replaces only its own preview. The shared `pages` concurrency group serializes deployment and cleanup workflows with `queue: max` so pending cleanup runs are not replaced by newer runs (up to GitHub's 100-pending-run limit). Cleanup republishes an existing Pages tree even if the PR directory is already absent, allowing a retry to reconcile a previous publication failure. The workflow can also be dispatched manually; dispatch from `main` to refresh production. Manual runs on other refs are skipped before staging or publishing documentation and coverage.

## Nx Release

See the [release runbook](docs/releases.md) for the full workflow, authentication boundaries, first-publication checklist, and failure-stage recovery.

Nx Release manages independent versions, conventional-commit version selection, project changelogs, and GitHub releases for `ui-theme`, `ui-react`, `ui-react-select`, and `showcase`. Only the three public packages are published to npm.

The private showcase starts at `0.1.0` and uses `showcase@X.Y.Z` tags. Its own releasable changes and updates to declared theme/React dependencies produce new showcase versions. Each showcase GitHub release includes `showcase-X.Y.Z.tar.gz`, containing `.nojekyll` and the built `showcase/` site directory. Nested page sources and shared templates live under its `src` directory, with stable public page URLs. See the [showcase package guide](packages/showcase/README.md). External documentation-framework distribution is deferred.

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
