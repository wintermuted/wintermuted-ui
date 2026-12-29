# Architecture

Wintermuted UI is an Nx monorepo with npm workspaces. It publishes a framework-independent CSS theme and an optional React integration, and uses a private, independently versioned Vite documentation package for both.

This guide describes the current design. The
[architecture decision records](adr/README.md) explain significant choices,
their trade-offs, and the evidence behind the historical backfill. Follow that
workflow when changing an established architectural boundary.

## Package boundaries

```mermaid
flowchart LR
    Plain["HTML / non-React consumer"] -->|"loads CSS"| Theme["@wintermuted/ui-theme"]
    App["React consumer"] -->|"loads CSS explicitly"| Theme
    App -->|"imports components"| React["@wintermuted/ui-react"]
    React -->|"package dependency"| Theme
    React -->|"peer dependencies"| Peers["React + React DOM"]
    Select["ui-react-select"] -->|"required peer"| Adapter["react-select"]
    Select --> Theme
    React --- Select
    Showcase["Private showcase"] --> Theme
    Showcase --> React
```

An installed dependency is not the same as a runtime import. `ui-react` declares its dependency on the theme, but does not inject the theme's global CSS. The application chooses when and how to load styles.

| Location                       | Owns                                                                                                                            | Does not own                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `packages/ui-theme`            | Tokens, base styles, component CSS, stylesheet exports                                                                          | React code, theme preference JavaScript, or React peers                                               |
| `packages/ui-react/src`        | Core React components, declarations, theme runtime helpers                                                                      | react-select dependencies, a second CSS implementation, bundled React, or implicit global CSS loading |
| `packages/ui-react-select/src` | Typed MultiSelect adapter and declarations                                                                                      | Core component copies, bundled peers, or implicit global CSS loading                                  |
| `packages/showcase`            | Versioned static HTML documentation, internal shared site layouts, runnable React examples, documentation-specific presentation | A public npm package, external site framework, or an alternative component implementation             |
| `scripts`                      | Staging, consumer linking, release baselines, and output checks                                                                 | Hand-maintained copies of public component code                                                       |

The repository root is private. Consumers install a published workspace package, not the entire monorepo. See the [migration guide](migration-to-v1.md) for the removed 0.x exports.

For implementation detail, use the nested [theme architecture](../packages/ui-theme/docs/architecture.md) and [React architecture](../packages/ui-react/docs/architecture.md) guides. They cover each package's internal layers, extension rules, and validation boundaries without changing the dependency direction described here.

## CSS theme

### Optional third-party runtimes

`@wintermuted/ui-lucide`, `@wintermuted/ui-prism`, and
`@wintermuted/ui-mermaid` are framework-neutral adapters with direct theme
dependencies and vendor peers. They are not dependencies or re-exports of the
theme, core React, or each other. `ui-react-select` remains the separate React
adapter. Charts currently use plain SVG/DOM, not an installed charting runtime.

Each runtime adapter ships compiled ESM/declarations for npm and a self-contained
`standalone/global.js` classic script with bundled vendor notices. Scripts expose
`WintermutedLucide`, `WintermutedPrism`, and `WintermutedMermaid`, respectively.
Initialization and stylesheet loading are explicit. Prism grammars are local;
Mermaid defaults to strict security. See [ADR 0013](adr/0013-framework-neutral-runtime-adapters.md)
and the owning package READMEs for contracts.

React consumers can independently install `ui-react-lucide` (`LucideIcon`),
`ui-react-prism` (`PrismCodeBlock`), and `ui-react-mermaid` (`MermaidDiagram`).
Default ESM keeps vendor/adapter peers external; explicit `/bundled` ESM embeds
them and their notices while keeping React/JSX runtimes external. Optional peer
metadata permits vendor-free bundled installs, not missing peers on the default
entry. Public declarations have no vendor-type requirements. Core imports and
depends on none of these. See [ADR 0014](adr/0014-optional-react-runtime-transports.md).

`scripts/stage-runtime.mjs` stages these packages separately from the React
compiler: it bundles the browser transport, compiles ESM/declarations, and retains
vendor notices. Build/typecheck/lint remain CI-owned.

The theme root is deliberately small:

```text
index.js
  -> index.css
       -> styles/tokens.css
       -> styles/base.css
       -> styles/components.css
            -> styles/components/*.css
```

`index.js` imports only CSS. It has no React imports or JavaScript initialization effects. CSS is plain source: there is no Sass compilation or generated component bundle.

The public contract consists of `--wm-*` custom properties, scoped component classes, and the stylesheet paths declared in `package.json`. Consumers can load the complete theme or selected stylesheets:

```js
import "@wintermuted/ui-theme";
```

```js
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/base.css";
import "@wintermuted/ui-theme/styles/components/button.css";
```

When adding a component stylesheet, register it in both `styles/components.css` and the theme manifest's `exports`. Keep selectors scoped and derive values from shared tokens rather than introducing competing design constants.

Light/dark appearance is controlled by document theme attributes and CSS tokens. Applications that do not use React can select a theme themselves; no JavaScript helper is required to consume the CSS.

## React integration

React components are authored in TypeScript/TSX and published as JavaScript with generated `.d.ts` declarations:

| Entry point                    | Purpose                                                | Runtime boundary                                          |
| ------------------------------ | ------------------------------------------------------ | --------------------------------------------------------- |
| `@wintermuted/ui-react`        | Components, `ThemeProvider`, `useTheme`, `ThemeSelect` | Imports React; does not import react-select or inject CSS |
| `@wintermuted/ui-react-select` | `MultiSelect` adapter                                  | Requires react-select as a peer; independent of ui-react  |
| `@wintermuted/ui-react/theme`  | `initTheme`, `getThemeScript`, preference helpers      | Helper implementation has no React imports                |

Primitives map native props and refs onto semantic elements and shared CSS classes. Stateful components own their interaction behavior, not application routing, data fetching, or grid layout. The [React README](../packages/ui-react/README.md) is the contract for accessibility, controlled state, keyboard behavior, and supported props.

Keep select integration isolated in `ui-react-select` so ordinary component consumers do not need react-select. The former `ui-react/select` export is removed. React and React DOM remain consumer-supplied peers; they must not be bundled into either React package.

### Theme initialization and SSR

```mermaid
sequenceDiagram
    participant Page as Page / server
    participant Helper as ui-react/theme
    participant Document as Document root
    participant Provider as ThemeProvider
    Page->>Helper: initTheme(storageKey) or inline getThemeScript(storageKey)
    Helper->>Document: Set data-theme and color-scheme before rendering
    Page->>Provider: Mount with the same storageKey
    Provider->>Document: Apply preference changes
```

For client rendering, initialize the theme before mounting React. For SSR first paint, emit the synchronous script in the head before styles and preserve the application's CSP nonce. Use the same storage key for initialization and the provider.

Preferences are System, Light, or Dark. Overrides persist in local storage; System follows OS changes. The runtime changes document theme attributes and color scheme, not application data or map layers. The default key is `wintermuted:theme`; applications can namespace it.

## Source and package artifacts

`packages/ui-react/src` is the canonical TypeScript/TSX implementation. Its Nx `build` target runs `scripts/stage-react.mjs`, compiling ESM and declarations and copying README, license, and a manifest without Nx metadata to `dist/packages/ui-react`.

Compilation generates declarations without bundling peers. `nx pack ui-react` and its release publish target use the staged directory with JavaScript/declaration export paths. Consumer tests pack that same compiled output; do not pack the TypeScript source workspace directly.

The same staging script accepts `ui-react-select` and compiles its standalone
source into `dist/packages/ui-react-select`, deriving compiled export paths from
each package manifest. Both source workspaces reject direct packing.

The theme publishes its source styles directly. Theme 1.0 no longer copies React files during `prepack`; generated legacy React copies must not become a second source of truth.

There is one root lockfile. Declare dependencies in the workspace that uses them; do not rely on incidental hoisting or create nested lockfiles.

## Nx graph and caching

The dependency directions are `showcase -> ui-react -> ui-theme` and `showcase -> ui-react-select -> ui-theme`, with an additional direct `showcase -> ui-theme` dependency. Storybook follows the same workspace dependencies. The theme does not depend on either React package, and the adapter does not depend on ui-react.

Nx infers workspace relationships from package manifests. Shared inputs include root manifests, the root lockfile, `nx.json`, and the React staging script. Build/typecheck inputs include upstream inputs; build targets depend on upstream build targets where present.

The graph supports cache invalidation, task ordering, and independent release dependency updates. It does not mean the CSS theme needs a compilation step or that every component consumer must use React.

## Showcase and deployment

The showcase uses both workspaces locally. Categorized HTML sources live under `packages/showcase/src/pages`, shared layouts and the Vite plugin under `src/templates`, CSS under `src/styles`, and the React example entry under `src/examples`. `src/site.config.mjs` is the single page/navigation registry: each page maps a nested `source` to a stable public `file`. Vite derives build inputs from that registry and recursively validates that every HTML source is registered, rather than maintaining a separate entry list.

| Surface     | Location                                                                     |
| ----------- | ---------------------------------------------------------------------------- |
| Development | `http://localhost:4174/showcase/`                                            |
| Built HTML  | `dist/packages/showcase/showcase`                                            |
| Production  | `showcase/` at `https://wintermuted-ui.jnyeholt.io/`                         |
| PR preview  | `showcase/` at `https://pr-<number>-wintermuted-ui.wintermuted.workers.dev/` |

Development uses `/showcase/`; the site plugin maps flat public page requests to nested sources and preserves canonical hot-reload URLs. Production emits the same flat HTML filenames with relative asset URLs so the same output works at any depth. Source asset URLs resolve from Vite's `src` root, not each page's category folder. The shared classic script is `packages/showcase/public/showcase.js`. Preserve its runtime assets, including the logo, as well as page-local scripts and styles.

Neither build assumes a host or base path. Their relative links work at a domain root or under any path. The only absolute URLs that describe this site, the showcase homepage's canonical and `og:url` tags and the About page's badges, come from the `SITE_URL` deploy setting, the deployment root. The documentation deploy and Auto Release set it to the Worker's address, `https://wintermuted-ui.jnyeholt.io/`, for every build, previews included. The deploy sets it for the whole job, because the Storybook build rebuilds the showcase. Builds without it omit those tags. The other apps' URLs, for the showcase's project links and Storybook composition, are set once in `packages/showcase/src/apps.json`.

The private package is release-managed by Nx, starting at `0.1.0`, with independent changelogs and `showcase@X.Y.Z` tags. Its own releasable changes and declared dependency updates trigger releases. Each GitHub release includes a static archive containing `.nojekyll` and the `showcase/` directory, not an npm package. External framework distribution is deferred; internal templates share document metadata, assets, header, sidebar, and shell while preserving plain HTML content and presentation.

`scripts/check-showcase.mjs` checks that all source HTML pages exist in the build and that referenced local assets resolve without root-relative URLs.

The private `packages/storybook` workspace complements the showcase with interactive React documentation. It builds to `dist/packages/storybook` and uses relative Vite assets, including under query-based story/Docs deep links. Production and each PR preview serve it at `storybook/`, beside `showcase/`. Storybook is excluded from Nx Release and npm publishing.

The documentation deploy workflow builds both sites and runs `scripts/stage-pages.mjs` to check Storybook entry-point assets and assemble one tree in a fresh `dist/site/`. `scripts/stage-release-docs.mjs` adds the immutable `releases/` from the `release-docs` branch. Staging also writes the deployment root's `index.html`. It links visitors to `showcase/` without redirecting them, since an instant meta refresh is a pattern phishing pages use, and has the showcase homepage's title, description, canonical URL and link-preview tags, so a shared root link previews like the homepage. It is generated during staging, not in the showcase build, so release archives keep only `.nojekyll` and `showcase/`. The `cloudflare` job deploys `main`'s site to the Worker, and `cloudflare-preview.yml` publishes a pull request's as a Worker Preview; see [Documentation deployments](repository-guide.md#documentation-deployments). The deployment workflow's own group cancels only a pull request's older runs.

Agent documentation records independent package versions and the actual source commit. Production and PR previews remain source documentation. Release sealing verifies all three prepared public artifacts against downloadable npm content before adding release identity/checksums to the existing showcase archive. Production deploys import sealed archives into the `release-docs` branch, which every site copies to `releases/showcase-X.Y.Z/showcase/`, with a discoverable Markdown/JSON combination index. Imports verify the tag's commit and reject mutations; unsealed historical archives are omitted. A successful Auto Release `workflow_run` refreshes the deployed site even though release commits skip CI and workflow-token release events do not trigger workflows. No historical documentation is synthesized, and Storybook itself is not archived.

`cloudflare-preview-cleanup.yml` deletes a closed PR's Worker Preview. It runs on
`pull_request_target`, which a repository Actions policy allows for that file only,
and checks out only `wrangler.jsonc`, the lockfile and `.nvmrc` from the default branch.

GitHub Pages previews published before the move stay on `gh-pages` until a cleanup
removes them, and the old address keeps the rest of its last Pages deploy until
`publish-moved-notice.yml` replaces everything but `releases/` with notice pages; see
[the notice at the old address](repository-guide.md#the-notice-at-the-old-address).
Closed PRs targeting `main` start the unprivileged `Pull Request Closed` relay
(`pull_request`, no permissions, no checkout). Its completion triggers cleanup
through `workflow_run` in the trusted default-branch context. GitHub has blocked
`pull_request_target` by default in public repositories since December 2, 2026,
so cleanup no longer listens for it directly and needs no event-policy exception.
Cleanup explicitly checks out the default branch
and never builds, checks out, or executes PR contents, so Pages publication uses
the allowed context without changing `github-pages` environment protections.
Cleanup rejects other branch contexts and fork relays and reads nothing from the
relay. Each run lists the open PRs through the repository API and removes every
`previews/pr-<number>/` whose PR isn't open, so reopened PRs keep their previews
and one run removes any preview an earlier closure left behind. Some closures
produce no completed relay run: GitHub doesn't run `pull_request` workflows for a
PR with merge conflicts, and a run that needs approval, such as one for a
Copilot-authored PR, doesn't complete until someone approves it. A daily
scheduled run removes those previews.
The branch-update job has only `contents: write` and `pull-requests: read`.
Pages configuration and publication run in a separate job with only `pages: write`
and `id-token: write`; the cleanup steps do not receive Pages/OIDC privileges.

Markdown architecture/release documentation stays in `docs` on GitHub; it is not an HTML build input.

## Validation responsibilities

| Check                                | Protects                                                                                                                                             |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                           | Component behavior, CSS exports, local linking, release selection, and baseline cleanup                                                              |
| `npm run test:pack`                  | Real packed installation, no React in CSS-only consumers, and standalone React imports                                                               |
| `npm run test:browser`               | Native browser interactions                                                                                                                          |
| `npm run test:showcase-axe`          | WCAG 2.2 AA axe scan of every built showcase page in light and dark themes                                                                           |
| CI consumer checks                   | TypeScript declarations, React 18 compatibility, Vite and Webpack integration                                                                        |
| [Public API reports](api-reports.md) | Reviewable declaration, CSS export and token differences from published release contracts; not a compatibility proof                                 |
| Published consumer mode              | Exact checksum-pinned npm packages in an isolated rendered app, installed origins, release-documentation matching; CI adds declarations and bundlers |
| CI showcase output checks            | All HTML pages and nested deployment asset paths                                                                                                     |
| CI lint/typecheck/build              | CSS quality, static JSX accessibility, declaration correctness, and distributable application output                                                 |

Leave lint, typecheck, and builds to CI. For implementation work, run the smallest existing behavioral or packaging check that covers the change. Pure documentation changes do not require a local build.

The design-to-code directory skill is exported by `scripts/export-design-skill.mjs`
to `dist/skills/wintermuted-design-to-code` and uploaded by the existing
compatibility workflow. Relative source links become revision-pinned HTTPS links;
the artifact does not copy the catalog or claim that source docs match npm.
Installed consumers use the sealed combination index and their actual package
contracts. See [agent usage](agent-usage.md#install-in-a-consuming-repository)
for installation, evidence and explicit transport limits.

## Contribution checklist

Start with the portable [contributor guide](../AGENTS.md) and choose the owning package before editing. Add CSS, registration, exports, and showcase examples together for styling changes. Add JavaScript, generated declarations, focused behavior tests, public contracts, showcase examples, and relevant [Storybook stories](../packages/storybook/README.md#adding-stories) together for React API changes. Keep imports framework-independent on the theme side and isolate optional adapters.

Breaking public paths or contracts require a migration guide and a conventional-commit breaking marker. Package versions, release tags, and publication follow the [release runbook](releases.md).
