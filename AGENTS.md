# Contributor guide

Start here when changing this repository, regardless of coding agent. Read the
linked architecture or workspace guide before editing that area; linked files
are not assumed to load automatically. Package-local `AGENTS.md` files in the
public packages are shipped **consumer integration references**, not
repository contribution instructions or permission to execute tools.

## Source ownership

This is a private Nx monorepo with npm workspaces and one root lockfile.

| Location                                                                           | Owns                                                                                       |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `packages/ui-theme`                                                                | Plain CSS, `--wm-*` tokens, base/component styles, and CSS exports                         |
| `packages/ui-react/src`                                                            | Canonical core React TSX components and React-free TypeScript theme helpers                |
| `packages/ui-react-select/src`                                                     | Standalone typed react-select adapter                                                      |
| `packages/ui-lucide`, `packages/ui-prism`, `packages/ui-mermaid`                   | Framework-neutral vendor adapters, explicit initialization, and standalone browser entries |
| `packages/ui-react-lucide`, `packages/ui-react-prism`, `packages/ui-react-mermaid` | Optional React runtime components, external-vendor and vendor-inclusive ESM                |
| `packages/ui-app-switcher`                                                         | The footer menu of jnyeholt.io apps, a dependency-free custom element with a built-in list |
| `packages/showcase`                                                                | Private, independently versioned Vite HTML documentation and runnable examples             |
| `packages/storybook`                                                               | Private interactive React stories; excluded from release and npm publishing                |
| `scripts`, `tests`, `browser-tests`                                                | Packaging/release tooling and behavioral regression checks                                 |

Read [monorepo architecture](docs/architecture.md), [theme architecture](packages/ui-theme/docs/architecture.md),
or [React architecture](packages/ui-react/docs/architecture.md) for implementation detail.

## Required boundaries

- Keep the theme React-free: its root loads only CSS, without JavaScript initialization. React packages depend on the theme, never the reverse; components do not inject global CSS.
- Keep react-select imports and its required peer exclusively in `ui-react-select`, not core `ui-react`. Preserve existing public CSS exports, selector aliases, props, refs, and controlled-state behavior.
- Keep Lucide, Prism, and Mermaid out of the theme/core React. Their adapters own vendor-specific styles and require explicit initialization and CSS loading; generic CSS stays in the theme.
- Optional React runtime wrappers live only in their own packages. Their `/bundled` entries include vendors, never React/React DOM/JSX runtimes; keep public declarations free of optional vendor types. Read [their transport decision](docs/adr/0014-optional-react-runtime-transports.md) before changing this boundary.
- Use scoped component styles and existing `--wm-*` tokens from `packages/ui-theme/styles/tokens.css`. Register new styles in both `styles/components.css` and the theme manifest's `exports`.
- After changing canonical tokens, run `npm run tokens:export` and commit the generated `packages/ui-theme/tokens/*.tokens.json` files. CSS remains authoritative; never hand-edit the design-tool exports.
- Put each main-entry React component in `src/components/*.tsx`, shared interfaces in `src/interfaces.ts`, and only re-exports in `src/index.tsx`. Internal modules import dependencies directly, not through the barrel.
- Publish compiled JavaScript and generated `.d.ts` declarations, never TypeScript sources or peers bundled into npm ESM. Runtime standalone bundles intentionally include vendors and license notices. Do not edit generated output or restore removed theme React exports; canonical implementations stay in their source packages.
- Declare dependencies in their owning workspace manifests. Install with `npm ci` at the root; do not create nested lockfiles. Never pack/publish React or runtime adapter source workspaces or bypass their prepack guard.
- After any `npm install` or dependency change, run `npm run lockfile:normalize` before committing. A private registry mirror can write its own URLs into `package-lock.json`, and CI's `npm run lockfile:check` rejects lockfiles that resolve from anywhere other than the public npm registry.

## Components and documentation

Update the public package README contract, showcase examples/navigation, and
relevant Storybook stories alongside component or behavior changes. CSS-only
components need showcase examples; React components need both surfaces, not
copied implementations.

- [Showcase guide](packages/showcase/README.md): HTML lives in `src/pages`, layouts in `src/templates`, styles in `src/styles`, and React examples in `src/examples`. Register every HTML source in `src/site.config.mjs`; preserve stable public filenames, nested preview URLs, assets, and `public/showcase.js`. Navigation tiles use `.component-index` and `.component-card`.
- [Storybook guide](packages/storybook/README.md): add typed `src/stories/*.stories.tsx` using public workspace imports, accessible labels, and stable component/story IDs. Keep production CSS in the theme; preserve theme-example isolation and workspace-linked dependencies. Storybook complements, not replaces, showcase pages.
- Give every React component a dedicated `tests/react/<Component>.test.js`, registered in `tests/react-components.test.js`. Reuse shared DOM setup and retain cross-component integration coverage.

<!-- Begin ADR instruction snippet -->

## Architecture Decision Records

This repository records significant architecture decisions as ADRs in `docs/adr/`, following the [wintermuted ADR standard](https://github.com/wintermuted/corpo/blob/main/adr/STANDARD.md).

- Before making an architectural change, read `docs/adr/README.md` and the relevant ADRs. Follow decisions with status `Accepted`. If a change would contradict an accepted ADR, say so and propose a superseding ADR instead of silently diverging.
- Propose a new ADR, in the same pull request as the change, when the change:
  - introduces a new runtime, infrastructure or hosting choice;
  - changes the data ownership or persistence model;
  - changes authentication, authorization or trust boundaries;
  - changes package or module boundaries;
  - adopts or removes a significant dependency or framework;
  - is otherwise expensive to reverse.
- Routine refactors, bug fixes, dependency version bumps and per-feature plans do not need an ADR.
- To write an ADR, copy `docs/adr/template.md` if this repository has one, otherwise the [corpo ADR template](https://github.com/wintermuted/corpo/blob/main/adr/template.md), to `docs/adr/NNNN-kebab-case-title.md` using the next unused four-digit number, and add it to the index in `docs/adr/README.md`. Set `Status: Proposed` unless the repository owner has already made the decision, in which case use `Accepted`. Proposed ADRs are not in force.
- Use the four statuses only (`Proposed`, `Accepted`, `Superseded`, `Deprecated`); put extra detail such as partial implementation in an optional `Status note:` bullet. `Status note` and repository-specific metadata bullets may be updated on accepted ADRs without changing `Date`.
- Link to ADR files or headings, not line anchors such as `#L13`.
- Do not rewrite accepted ADRs. To change direction, add a new ADR that supersedes the old one, and update the old ADR's `Status`, `Date` and `Superseded by` metadata and the index.
- Exception: when conforming existing ADRs to the standard during adoption, you may change their location, file name, title format, metadata and section order, but never the decision text, and keep their original `Date`. See [Conforming existing ADRs](https://github.com/wintermuted/corpo/blob/main/adr/STANDARD.md#conforming-existing-adrs).

<!-- End ADR instruction snippet -->

<!-- Begin JSDoc instruction snippet -->

## Doc comments

This repository documents its TypeScript code with JSDoc comments, following the [wintermuted JSDoc standard](https://github.com/wintermuted/corpo/blob/main/jsdoc/STANDARD.md). When you add or change TypeScript code, write or update the doc comments for the declarations you add or change, in the same change.

- Document every module-level function, class, interface, type alias and enum, exported or not; every exported constant; and every non-private member of those classes, interfaces and object types. Functions include arrow functions assigned to constants.
- Comments are not required for tests, stories, config files, `.d.ts` files, generated code, private class members, nested functions, inline callbacks and inline object types. JavaScript files are out of scope.
- Use `/** */` comments with no `{type}` annotations. TypeScript already has the types.
- Start with a one-sentence summary that ends with a period. Use a verb phrase for functions, methods, hooks and components ("Returns ...", "Creates ...", "Shows ..."), and a noun phrase for classes, types, constants and properties ("The ..."). Start booleans with "Whether" and callbacks with "Called when". Don't start with the name, "This function" or "Helper".
- Say what the declaration is for and what the signature doesn't show: units, valid ranges, special values such as `undefined`, side effects and errors. Don't repeat the name or the type, describe the implementation, or mention tickets or history. When the summary says everything, stop there.
- Tags, in this order:
  - `@param name - Description.` when a parameter has something its name and type don't show. If you write one, write one for every parameter, in order. Don't write one for a destructured parameter.
  - `@returns Description.` when the summary doesn't say what is returned or misses cases. Never for `void` or React components.
  - ``@throws `ErrorClass` if condition.`` for each error the function throws itself.
  - `@default value` only on a React component prop whose default the repository's documentation tooling reads, in addition to "Defaults to ..." in the description.
  - `@example` only when the way to call it isn't obvious.
  - `@deprecated Use {@link Replacement} instead.` on anything callers should stop using.
  - Don't use `@type`, `@typedef`, `@property`, `@template` or other tags that repeat what TypeScript knows. Write defaults as "Defaults to ..." in the description.
- Overloads: comment each overload signature, not the implementation.
- React: comment the component with what the user sees or can do, and document every prop on its props type. Don't write `@param props` or `@returns` on a component.
- Existing comments: keep accurate ones, fix wrong or out-of-date ones, and remove `{type}` annotations.
- When the task is to add doc comments to existing code, change comments only: no code changes, renames or formatting changes. Mention any bugs you find in the pull request description instead of fixing them.
- Check the files you changed with `npx oxlint -c .oxlintrc.jsdoc.json -A all <path>`, or `npx eslint -c eslint.jsdoc.config.js <path>` in repositories that lint with ESLint, and add any missing comments it reports.

<!-- End JSDoc instruction snippet -->

<!-- Begin accessibility instruction snippet -->

## Accessibility

This repo follows the wintermuted accessibility standard: WCAG 2.2 Level AA, described in `accessibility/STANDARD.md` in wintermuted/corpo.

- Keep the shared accessibility lint config (`.oxlintrc.a11y.json`, or `eslint.a11y.config.js` in ESLint repos) identical to the corpo copy. Put repo-specific component mappings and rule options in this repo's own lint config.
- Don't turn off a jsx-a11y rule, a Storybook a11y test or an axe rule to make CI pass. Fix the barrier, or scope the exclusion as narrowly as possible with a reason and a link to an issue labeled `a11y`.
- Give every new page a Playwright axe check. Where this repo has Storybook, give every new component a story so the a11y addon tests it.
- Passing the automated checks doesn't prove a page is accessible. Before a public release, still check keyboard-only use, a screen reader, 200% zoom and 320px reflow, reduced motion, and contrast in every theme.
- Keep the accessibility statement, `docs/accessibility.md`, current: update it in the pull request that changes what the checks cover, fixes a known limitation or records a manual check, and list each open barrier issue, an `a11y` issue that describes something that doesn't work for someone, under Known limitations. Other `a11y` issues, such as badge, statement or check-coverage Tasks, don't go there. Don't call this app "WCAG compliant" or "conformant", and don't add a conformance claim or the W3C conformance logo, unless the owner asks and the standard's rule for conformance claims is met.

<!-- End accessibility instruction snippet -->

The [accessibility coverage](docs/repository-guide.md#accessibility) lists what CI checks here, what it doesn't, and the known gaps.

<!-- Begin internationalization instruction snippet -->

## Internationalization

This repo follows the wintermuted internationalization standard, described in `i18n/STANDARD.md` in wintermuted/corpo. Its Adoption notes list problems other repos ran into, each with its fix. The app is ready to translate: English is the source locale, and every language is a catalog.

- Put all user-facing text in the i18next catalog and render it with `t()` or `<Trans>`. That includes text in JSX, the `alt`, `aria-*`, `label`, `placeholder` and `title` attributes, the page title, toasts and error messages. Use interpolation (`"Signed in as {{name}}"`), never concatenation, and plural keys (`_one`, `_other`) with `count`.
- Add every new key to the English catalog. Give every other language the same keys and the plural forms `Intl.PluralRules` lists for it.
- Format dates, times, numbers, currency, units, lists and relative times with `Intl` and the active locale. Never call `toLocale*String()` without a locale or hard-code `en-US`, and label a place's time with its time zone. The pseudo-locales show `20.12.2026`, and `en-XA` shows `1’234.5`, so `12/20/2026` or `1,234.5` there means the active locale wasn't used. Use locale-independent formats, such as `toISOString()`, for CSV, URLs, APIs and logs.
- Use CSS logical properties (`margin-inline-start`, `inset-inline-end`) instead of `left` and `right`, and mirror icons that point in a direction with a `[dir="rtl"]` selector, not `:dir()`, which CSS minifiers can rewrite so it misses `en-Arab`. Don't give text containers fixed widths.
- Isolate an interpolated value whose direction can differ from the message's, such as a name, a code like `#C084FC`, a file name or a number with a unit: put it in `<bdi>`, with `translate="no"` for user data, or wrap it with `isolate()`, which puts it between U+2068 and U+2069, in a plain string such as a native `title`. Don't isolate values with an i18next hook. A value that moves with `?lng=en-Arab`, such as `C084FC#`, isn't isolated, and the pseudo-locale page check fails it.
- APIs return error codes, and the UI turns each one into a message.
- Keep the copied files unchanged: `.oxlintrc.i18n.json` (or `eslint.i18n.config.js`), `tools/i18n-plugin.mjs`, `.stylelintrc.i18n.json`, `pseudo-locale.ts`, `catalog-check.ts` and `pseudo-locale-page.ts`. Don't turn off a lint or Stylelint rule, skip a pseudo-locale page check, or add text to the helper's `allow` list to make CI pass. Fix the code, or add the narrowest exception, with a reason and a link to an issue labeled `i18n`. Mark text that's never translated, such as a product name or user input, with `translate="no"`.
- Detect the language from `?lng=`, then the reader's saved pick, then the browser's language. Save a language only from the app's language picker; keep the detector's `caches: []`. Keep `<html lang>` and `dir` in step with the language the app shows.
- Give every new page a Playwright check in both pseudo-locales, `en-XA` and `en-Arab`. Look at new UI with `?lng=en-XA` and `?lng=en-Arab` for clipped text and layouts that don't mirror. Make sure each checked route reaches the real page, not an error page or a fallback: give the test server what the page needs, and wait in `ready` for something only that page shows.
- For a name or other user data inside an accessible label, use visually hidden `<Trans>` text with the name in a `translate="no"` span. Where the label has to be an attribute, such as `alt` or `title`, interpolate the name with `t()`, which the page check skips. Don't add the name to `allow`.

<!-- End internationalization instruction snippet -->

In this repository the components have no catalog: their text and locale come in
as props from the app, as [ADR 0019](docs/adr/0019-library-neutral-internationalization-contract.md)
and the [React internationalization contract](packages/ui-react/README.md#internationalization)
describe. English defaults are default prop values. The private showcase and
Storybook are English documentation, exempt from `react/jsx-no-literals`, and one
showcase formatter and three showcase layout stylesheets are exempt from the
`active-locale` and physical-CSS checks, as the
[static internationalization guide](docs/repository-guide.md#static-internationalization)
records. `.stylelintrc.json` extends the shared Stylelint config rather than
redefining its rules. With no catalog there's no `catalog-check.ts`, and with no
values interpolated into plain strings there's no `isolate.ts`. The copied
`pseudo-locale.ts` and `pseudo-locale-page.ts` live in `browser-tests/helpers/`:
`browser-tests/i18n.test.js` runs the shared page check against a component
fixture whose text the generator pseudo-localizes, and the fixture calls
`installPseudoFormats()` so a component that formats for `en-US` fails it. The
fixture passes values to the components in `<bdi translate="no">`, as `<Trans>`
would, so the page check's `en-Arab` order check compares the values the
components draw; with `?bare` they aren't isolated, and the test expects the
check to fail them.

<!-- Begin search instruction snippet -->

## Search engines

This repo's site follows the wintermuted search standard, described in `search/STANDARD.md` in wintermuted/corpo.

- When you add, rename or remove a page, decide whether search engines may index it. Landing, feature and help pages and the accessibility statement are indexable. Views of a person's own data, share links that carry state, the not-found view and Storybook aren't.
- Give every indexable page, in the HTML the server sends, its own title (15–60 characters) and description (70–160), a `rel=canonical` equal to its sitemap URL, Open Graph and X card tags with an absolute 1200×630 image and alt text, and `<html lang>`. Don't leave any of these to a script.
- Mark every other page `<meta name="robots" content="noindex">`, or give it the canonical URL of the clean page. Don't use `Disallow` in `robots.txt` to keep a page out of search results.
- The build generates `sitemap.xml` from the site's pages. Don't edit it by hand, and don't use the build date as `lastmod`.
- Take the site's title and description from the messaging kit, `docs/product/messaging.md` in wintermuted/corpo. If you change one here, change the kit too. Don't add ratings, reviews, user counts or download counts to the structured data.
- Keep `robots.txt`'s `Content-Signal` line as the standard gives it, and don't block a crawler, unless the owner changes the policy.
- Keep the `workers.dev` rule in `_headers`, which keeps previews out of search results.

<!-- End search instruction snippet -->

In this repository the deploy writes `robots.txt` and `sitemap.xml` into the
assembled site with `scripts/search-files.mjs`. It reads every page the site
serves and lists it, or leaves it out for `noindex`, another page's canonical URL
or an `X-Robots-Tag` rule in `packages/showcase/site-root/_headers`; a page it
can't place stops the build. Mark a showcase page that isn't documentation, such
as a preview or mock page, with `noindex: true` in `packages/showcase/src/site.config.mjs`.
[Search engines](docs/repository-guide.md#search-engines) in the repository guide
has the rest, including why older releases aren't indexed.

## Focused validation

Leave lint, typecheck, and builds to CI. Run the smallest existing behavioral
check covering the change; source tests do not require a package build.

CI's Lint workflow preserves the theme's Stylelint, runs the shared physical-CSS
rules over every stylesheet through `npm run lint:logical-css`, and separately runs the pinned native
Oxlint `jsx-a11y` gate through `npm run lint:a11y`. `.oxlintrc.json` also extends
`.oxlintrc.jsdoc.json`, and `npm run lint:jsdoc` applies that combined config to
every package, so CI fails when a declaration covered by [Doc comments](#doc-comments)
has no comment. Keep the explicit error rule
set from the shared `.oxlintrc.a11y.json` and the semantic wrapper mappings in `.oxlintrc.json`; do not enable unrelated
default categories, add ESLint, or map compound controls to fictitious DOM
elements. Core React, the select adapter, showcase React examples, and Storybook
TSX (including preview/decorators) are covered by cache-aware Nx targets.
Static inference cannot prove spread props, caller-supplied labels, FieldGroup
associations, dynamic `as`, native checked state, focus, or contrast. Preserve
behavioral/browser/axe/visual checks and public contracts. Any suppression must
be one rule at the smallest location, explain the limitation and reference its
runtime coverage; unused suppressions fail CI. See the
[static accessibility guide](docs/repository-guide.md#static-accessibility).

| Change                                                              | Targeted check from repository root                                                                                                                                                                                             |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One React component                                                 | `node --test tests/react/<Component>.test.js`                                                                                                                                                                                   |
| Cross-component or theme synchronization                            | `node --test tests/react.test.js`                                                                                                                                                                                               |
| CSS exports, ownership, package files, linking                      | `node --test tests/package.test.js`                                                                                                                                                                                             |
| Showcase page registration/navigation                               | `node --test tests/showcase.test.js`                                                                                                                                                                                            |
| Generated agent documentation                                       | `node --test scripts/agent-docs.test.mjs`                                                                                                                                                                                       |
| Oxlint configuration or mappings                                    | `node --test tests/lint-a11y.test.js tests/lint-i18n.test.js` (isolated fixtures and component sources, not repository lint)                                                                                                    |
| Stylelint configuration or the physical-CSS check                   | `node --test tests/lint-direction.test.js` (fixtures in a temporary workspace, not repository lint)                                                                                                                             |
| JSDoc lint configuration or local plugin                            | `node --test tools/jsdoc-lint.test.mjs` (fixtures only; check source paths with the command in Doc comments)                                                                                                                    |
| Native focus, keyboard, or dialog behavior                          | Run the relevant `browser-tests/*.test.js` with `node --test`; requires Playwright/browser setup                                                                                                                                |
| Built-in text, long text, right-to-left layout or locale formatting | `node --test browser-tests/i18n.test.js` (pseudo-localized fixture); requires Playwright/browser setup                                                                                                                          |
| Documented Storybook interactions and accessibility                 | `npm run test:storybook` against CI-built output, or an existing dev server via `STORYBOOK_TEST_URL`; see the [Storybook guide](packages/storybook/README.md#automated-interaction-and-accessibility-checks)                    |
| Showcase page accessibility (every registered page, light and dark) | `npm run test:showcase-axe` against CI-built output, or a running showcase via `SHOWCASE_TEST_URL`; see the [showcase accessibility layer](docs/repository-guide.md#accessibility)                                              |
| Storybook visual appearance                                         | `npm run test:visual` in the pinned Linux Playwright container against CI-built output; see the [visual baseline review procedure](packages/storybook/README.md#visual-regression-checks). Never silently regenerate baselines. |

Use `npm test` for broader behavior coverage and `npm run test:browser` for the
native browser suite. `npm run test:pack` requires compiled React artifacts from
CI and never builds locally; full consumer compatibility and static showcase/
Storybook output checks belong to CI. For documentation-only edits, run applicable
existing source checks or verify local links and consistency directly; no local
build is required.

Start ephemeral Vite test servers with `listenTestServer` from
`scripts/vite-test-server.mjs`. It retries only Vite's port-probe collision for
`port: 0`, at most twice, with a warning; fixed-port conflicts and other startup
errors still fail immediately. Do not retry whole browser tests or assertions.

## Workflow and further reading

Follow [Architecture Decision Records](#architecture-decision-records) for
decisions. In this repository, significant changes also include distribution
contracts, sources of truth, release/deployment trust, and validation/documentation
strategy; see the [ADR index](docs/adr/README.md) for local criteria.

Use conventional commits. Nx Release owns versions, changelogs, and tags; do not
manually bump versions. Breaking contracts need migration guidance and a breaking
commit marker. Read the [release runbook](docs/releases.md) for publication and
recovery, not as a routine component-development checklist.

If a branch or PR has already merged, start fresh from current `main` unless
explicitly asked otherwise. Keep changes scoped and preserve unrelated work.
The [repository guide](docs/repository-guide.md) covers setup and local consumer linking; the
[documentation index](docs/README.md) distinguishes architecture, operational,
and consumer guides.
