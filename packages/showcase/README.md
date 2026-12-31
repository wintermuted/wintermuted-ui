# Wintermuted showcase

`@wintermuted/showcase` is a private, independently versioned Nx package containing the static documentation and runnable React examples for Wintermuted UI. It is not published to npm.

Run `npm ci` from the repository root, then `npm run showcase:serve`. The site remains at `http://localhost:4174/showcase/`. Nx infers the serve, build, and preview targets from `vite.config.mjs`; every registered HTML page under `src/pages` is a build input.

CI builds the site into `dist/packages/showcase/showcase`. Relative asset URLs allow the same output to run under production `/showcase/` and nested PR previews without rebuilding.

The documentation sidebar starts with **Getting started**: Overview (`docs.html`),
Installation and Usage, followed by platform requirements. **Components** is a
separate top-level section with collapsible subsections for surfaces/content,
inputs/actions, navigation, layout, visual data and status/messaging.
Each component guide includes its React usage and API documentation.
Foundations and Utilities retain their supporting guides. Existing
page URLs stay stable; the first section and the current page's ancestors open
by default, and filtering includes subsection labels.

Runtime feature flags live on a persistent hidden HTML element, not on module
script tags that Vite replaces during production builds. CI runs
`browser-tests/runtime-integrations.test.js` with `WM_RUNTIME_BUILT_SITE=true`
against the existing compiled showcase to cover initialization and token styling.
It then runs `npm run test:showcase-axe`, which scans every registered page in
light and dark themes with axe and fails on any violation; see the
[showcase accessibility layer](../../docs/repository-guide.md#accessibility).
Give a new page's code samples `tabindex="0" role="region"` and an
`aria-label`, as existing samples do, so keyboard users can scroll them. The
build turns a label such as "HTML code sample" into "HTML sample: <section heading>",
numbered when a section repeats it, so each region's name is unique. Give each page
one `h1` for its title, don't skip heading levels, and keep demo documents'
headings below the section they sit in, or mark specimens `role="presentation"`.
Nested layout demos use `div`s, not a second `main`.

The shared showcase footer starts with `@wintermuted/ui-app-switcher`, registered
through its public module and given the English label "Apps". The switcher uses its
built-in list until its first interaction refreshes the list from jnyeholt.io;
standalone template previews do not include the showcase footer.

## Web page / App Templates

`templates.html` is the documentation section for ready-to-use whole-page
compositions, distinct from component primitives and React workflow recipes.
`template-page-shell.html` starts it with one landing page in HTML and React.
The overview names each template by its use case and displays a light/dark
screenshot. Like a template gallery, each entry groups its name, intended use,
visual preview, and separate HTML/React source and live-preview links. Entries
stack at the full content width, with their name outside the card, an
edge-to-edge screenshot at its top, and intended use and HTML/React links in
the padded card body below. Both
formats open standalone pages in a new tab or window.
Names are plain headings marked with `data-page-heading` for the shared
on-page outline; navigation to the source stays in each card's explicit links.
The checked-in `public/templates/landing-light.png` and `landing-dark.png` images
are actual 1280x800 Chromium captures of the default standalone preview with
`theme=light` and `theme=dark`, not visual-test baselines. Refresh these documentation
images when the template changes; retain the complete page and use the same viewport.
`template-preview-landing.html` mounts the shared `src/examples/page-templates/landing.html`
and `template-preview-landing-react.html` renders the shared `LandingPage.tsx`.
Both use the same `landing.css` at real viewport size; use `footer=sticky`, `content=long`, `header=off`,
and `theme=light|dark` query parameters to compare variants. The embedded preview
tracks the documentation theme. These query controls belong to the showcase,
not the copied application layout.

`docs/page-templates.md` owns the integration guide. Its source markers expand
the same HTML/CSS into `agent-docs/page-templates.md`, so no-JavaScript readers
can copy the full HTML, React TSX, and CSS sources. `LandingPage` lives in the application
examples, not a package export. It uses native anchors and disclosure; no extra
React component package is necessary. Storybook's **Templates / Landing page**
imports that same React module and CSS with default, sticky-footer, and headerless
stories. Keep future templates in this section with matching HTML/React
implementations, registered standalone previews, shared copyable source, and focused browser
checks. No new public CSS utility or React component is involved.
Run `node --test browser-tests/page-templates.test.js` for intrinsic height,
natural scrolling, footer variants, keyboard access, source copying, HTML/React
semantic parity, gallery screenshots, and theme propagation.

The gallery also includes **Editorial article**, **Project showcase**,
**Searchable collection**, **Overview dashboard**, **Interactive workbench**,
**Map and results explorer**, and **Documentation portal**. Their metadata lives
in `src/examples/page-templates/catalog.mjs`; each owns an HTML snippet, React
component, and scoped CSS. `template-base.css` and `TemplateFrame.tsx` supply the
shared application frame. Optional vanilla behavior modules export
`initialize(root)` and are explicitly initialized after mounting; they work
without React. React implementations own their own local state.

`template-example.html?template=<id>` exposes every required source and import.
`template-preview.html?template=<id>&format=html|react&theme=light|dark` opens a
standalone page. The default format is HTML; invalid IDs/formats produce visible
errors rather than silently showing another template. Existing landing routes
remain stable. The original SVG map is illustrative, and the workbench is a
local pattern editor, not a map service or simulation engine.

Refresh the seven templates' documentation screenshots from an existing showcase
server with `node scripts/capture-page-templates.mjs`. Set
`WM_TEMPLATE_PREVIEW_URL` to its trailing-slash showcase URL if not port 4174.
This intentionally writes 1280x800 light/dark documentation images, never
Storybook visual baselines. It also downscales each capture to a 640x400
`*-thumb.png`; `gallery.html` shows these thumbnails in its demo tiles and opens
the full-size captures in its lightbox demos. Pass `--thumbnails-only` to
regenerate the thumbnails from the checked-in captures without a server.
Run `node --test browser-tests/template-collection.test.js`
for both formats' navigation, source dependencies, local actions, responsive
layout and accessibility.

## Agent-readable documentation

`drawer.html` demonstrates native HTML activation and the controlled React
Drawer composition. Its generated unified contract and discovery entry share
the canonical Drawer example and stylesheet import graph. Drawer reuses Dialog
for native modality and focus, unlike FilterPanel and persistent sidebars.
The viewport-bounded body scrolls independently; document scroll locking is
not supplied. Source checks cover Drawer/Dialog, package exports and catalog
registration; `node --test browser-tests/drawer.test.js` covers isolated native
focus, nesting, RTL, long content and StrictMode cleanup in three engines.

`/showcase/llms.txt` links to plain Markdown installation, CSS, React, MultiSelect, migration, theming, and component guides under `agent-docs/`. `src/templates/agent-docs.mjs` generates these assets from the existing guides and React README contracts, checking that every core component export has a contract. The Vite plugin serves the same content during development and emits it into static builds and release archives. Relative index links preserve PR preview isolation; no client-side JavaScript or additional service is required.

Update the canonical Markdown guides and component contract table, not generated files. Supporting relative links in copied guides point back to their original repository locations at the recorded commit, not moving `main`. `agent-docs/documentation.json` records the source revision, dirty-checkout flag, and independent theme/core/adapter/showcase manifest versions. Production, development, and PR previews are explicitly `source` documentation, not evidence of npm publication. Showcase build caching is disabled so another commit's generated identity cannot be restored from Nx cache.

`customization.html` and `agent-docs/customization.md` help consumers choose
aggregate/modular CSS, semantic tokens, instance styles, application classes,
component states, density and document appearance without contributor guides.
`docs/customization.md` owns the prose; its source markers expand the runnable
HTML, CSS and React files in `src/examples/customization/`. The page imports those
same sources for live specimens and copy slots. Guide-to-guide and runnable-page
links in this generated guide stay within the current documentation copy;
implementation and Storybook foundation sources remain revision-pinned.
The installation page, playground and Foundations navigation link to the guide.
No new public API or styling engine is involved. Browser checks use an ephemeral
Vite server and headless Chromium: `node --test browser-tests/customization.test.js`.

`supported-platforms.html` is a Getting started entry point to the canonical
`docs/supported-platforms.md`, emitted as `agent-docs/supported-platforms.md`.
Keep requirements and evidence in that guide, not a second HTML compatibility
matrix. Relative asset links retain this copy under nested previews and releases.

`recipes.html` runs settings, searchable-list, paginated-list, sortable-table, and destructive
confirmation workflows from `src/examples/recipes`. Storybook's Recipes group
imports the same modules. `docs/recipes.md` remains the recipe index and prose
source; its settings/confirmation source markers expand to full TSX modules in
generated Markdown. PaginatedList's source marker also expands its complete
public-import module; its application event resets page and query together,
and empty results hide navigation. `pagination.html` combines static HTML
anatomy and the generated controlled React reference. Update those modules, not emitted code. Focused source
checks verify table/list snippet parity and application-owned behavior; Storybook
checks cover keyboard interactions and accessibility in both themes.
The settings save button applies the theme's neutral modifier through `className`;
CSS-only modifiers are not additional React `Button` variant values.

`recipes.html#stress` mounts the same private `StressWorkspace` used by
Storybook's Content stress narrow-container, dense-layout and nested-overlay
scenarios. It combines 12 long-name invoices, compact search/sort actions and
a native review Dialog with nested note/checklist Popovers. The 320px container
wraps non-table content; the table's focusable responsive region intentionally
scrolls horizontally. Drafts and local saves reset on remount. Long translations
and isolated rem enlargement remain in the existing Storybook stories, not a
document-wide font override in the showcase. See the
[stress conditions and limits](../storybook/content-stress.md).

The production [release index](https://wintermuted-ui.jnyeholt.io/releases/llms.txt) and structured `releases/index.json` list sealed snapshots at `releases/showcase-X.Y.Z/showcase/llms.txt`. Match the complete installed Wintermuted package combination. An adapter-only consumer can match its adapter/theme versions without requiring core; a consumer using all three must match all three. A missing match is not permission to treat latest source docs as release guidance.

`agent-docs/component-catalog.md` and `agent-docs/component-catalog.json` add selection intent, package/import paths, required library props, peers, aggregate/modular CSS, accessibility obligations, alternatives, and actual Storybook examples for every core React component and the standalone MultiSelect adapter. Package exports, TypeScript signatures/interfaces, README contracts, and Storybook metadata are parsed from canonical sources; only intent, accessibility guidance, stylesheet ownership, alternatives, and optional showcase destinations live in `src/templates/component-catalog-data.mjs`. Generation fails on missing or stale coverage, unsupported signatures/inheritance, missing explicit story IDs, and unexported styles. Native/polymorphic props and react-select's delegated props are explicitly distinguished from required library props, not guessed. Storybook is a sibling deployment; standalone archives contain its links but not its files.

### Intent-based component discovery

`components.html`, linked as **Find a Component** in Components and the
introduction, searches the same generated `agent-docs/component-catalog.json`.
There is no second component list or search service. Name, purpose, and
accessibility guidance supply the search text; every query word must match,
with exact component names and purpose matches ranked first. Search ignores case,
punctuation, and repeated words; it is keyword matching, not semantic AI search.
Use short intents such as **searchable selection**, **destructive confirmation**,
or **loading recovery**, or follow a suggested alternative by name.

Results show generated component/CSS imports, package versions, peers,
accessibility obligations, alternatives, contracts, and runnable showcase links.
Optional curated showcase destinations live alongside existing intent guidance
in `component-catalog-data.mjs`; React contracts link to their section in the
corresponding HTML/CSS guide.
Storybook links come from parsed story exports. Sealed catalogs instead offer
pinned Storybook source, never pretend that live stories are archived.
Searchable selection keeps MultiSelect in its standalone adapter and explains
the required react-select peer; native Select is an alternative, not a
searchable substitute. No public component API changes are involved.

The native labeled search form supports keyboard operation, polite result
announcements, explicit no-match and fetch-error states, retry focus recovery,
and shareable `?q=` links. URLs stay relative to this documentation copy across
production, nested previews and standalone/released archives. JavaScript and
HTTP serving are required for search; the Markdown catalog and existing category
links remain usable without it. Clearing the search restores the browsing state
rather than returning unrelated recommendations.

Source checks: `node --test tests/component-discovery.test.js tests/showcase.test.js scripts/component-catalog.test.mjs scripts/agent-docs.test.mjs`.
Browser checks: `node --test browser-tests/component-discovery.test.js`; these
use an ephemeral Vite server and isolated headless Chromium without a local build.

`agent-docs/css-imports.md`, catalog entries, and individual component guides
include copyable modular CSS snippets generated by `src/templates/css-imports.mjs`.
The additive JSON `css.importPlan` records explicit imports, complete transitive
closure, and a snippet; top-level `css.stylesheets` exposes the validated graph
for combining component selections. Tokens are included for styled components;
global base styles are opt-in. Imports follow canonical theme order and avoid
explicitly reloading sheets already imported by another selected sheet. Compound
examples reuse catalog ownership rather than another CSS dependency list.
The complete `@wintermuted/ui-theme/index.css` remains the simpler safe option.
Generation rejects missing exports/files, stale aggregate registration, cycles,
and unsupported import syntax rather than silently omitting dependencies.

## Unified component references

The existing HTML/CSS component guides include server-rendered **React components**
sections, covering every core component export and the standalone MultiSelect
adapter, including semantic slots. Context-only ThemeProvider and ThemeSelect
remain in the React Integration guide because their composition requires React context.
Existing category filenames, component Markdown and catalog JSON/Markdown
endpoints remain stable. Discovery, generated links and document search lead to
the combined guides, not a separate References navigation group.
Old `reference-*.html` URLs remain available for existing bookmarks and link
back to the integrated documentation; they are excluded from document search.
`component-reference.mjs` builds one section model for HTML and Markdown:
selection intent, imports/CSS, runnable HTML/React examples, API, styling
hooks/states, keyboard/accessibility, limitations, alternatives and Storybook.
The existing Vite site transform uses that model in both dev and production;
the reference works without client rendering except for the live React example.
Each export has namespaced headings and prop tables. Related exports share one
runnable composition and complete source per guide, with local links from the
other exports. The entry loads only the example modules needed on that page.
The integrated theme example uses a React portal inside the React guide's
existing ThemeProvider, so both appearance selectors share one preference and
document owner. Its standalone compatibility page owns a provider instead;
the displayed source includes that standalone wrapper.

The catalog's existing Babel parser now exposes `props.explicit` in addition
to its unchanged `props.required` projection. It retains all explicit library
properties, requiredness, types/callbacks and type-source `@default` annotations.
A missing annotation renders **Unknown (not documented)**; optional does not
mean false, undefined or a Storybook arg. Inherited native attributes and the
MultiSelect vendor alias are linked, not flattened. MultiSelect has no explicit
wrapper-defined properties; its documented adapter defaults remain in its README.
Unsupported members, computed names, signatures, inheritance or changed vendor
delegation fail generation rather than emitting plausible partial APIs.

README `reference: ComponentName` markers own supported styling hooks,
keyboard obligations and limitations; the normal contract row/section still
owns behavior. Generated IDs, unlisted selectors and vendor internals are not
public hooks. Complete `src/examples/reference/*Example.tsx` files import public
packages and supply both running examples and displayed source. HTML links lead
to existing category examples; CSS overlay anatomy is explicitly not native
Dialog behavior, and no searchable HTML-only MultiSelect is claimed.

### Extend the template

1. Add the component's three marked README sections using the established headings,
   and document verified defaults with `@default` on its canonical prop members.
   Related exports may select shared notes via `notes`; shared notes must name
   the applicable controls and their distinctions. Behavioral contracts remain
   in the original README contract table/sections.
2. Add a public-import `ComponentExample.tsx` module and a `referenceGuidance`
   record in `component-catalog-data.mjs` selecting its filename/example/HTML link.
   Do not add a prop or default table to that record.
3. Select the corresponding visual guide through `referenceGuidance.html` or
   `guide`, and add a `component-reference-links` marker there if needed.
   The transform adds local jump links, the complete React documentation after
   the vanilla examples, and the shared example entry/styles automatically.
   Retain existing reference shells for stable bookmarks. The renderer needs no
   component-specific branch. Do not copy visual examples or delete stable anchors.
4. Extend focused parser/source checks and the isolated headless reference
   browser checks. Inspect before/after evidence without regenerating baselines.

Identity and package versions come from the same documentation catalog. Relative
links preserve production/preview prefixes; all generated source URLs use the
recorded revision. Sealed releases replace live Storybook with pinned source.
Release sealing replaces the marked reference articles in both combined guides
and compatibility pages, preserving shared-example links, heading IDs, compiled
assets and the surrounding site shell. Built heading markup is retained by ID
when sealing articles, including permalinks and fragment-clearance attributes
for readers without JavaScript.
[ADR 0016](../../docs/adr/0016-integrated-component-documentation.md)
records the integrated destination strategy; the canonical section model from
[ADR 0015](../../docs/adr/0015-unified-component-reference-pilots.md) is unchanged.
Coverage derives from actual TypeScript barrel exports: missing guidance,
contracts, README sections, examples or stories fail generation. Tests check
registered shells, guide backlinks and example imports/JSX against those exports.
New value-export syntax and unclassified non-component exports fail explicitly;
useTheme is the existing hook, documented in theming.md, not a visual component.
Context-only ThemeProvider renders neither a landmark nor its own CSS.
References mounting `ThemeExample` use the existing React theme owner so the
shared header does not install a competing classic toggle. ThemeSelect in the
example owns the saved showcase preference and system appearance updates.
Related slots/controls share complete runnable compositions so native parents
and provider requirements remain visible in both the example and its source.
CSS-only patterns keep guidance on their existing pages; no React wrapper is
invented for tags, separators, empty states, charts or layout utilities.

Source checks: `node --test scripts/component-catalog.test.mjs scripts/agent-docs.test.mjs tests/showcase.test.js scripts/api-report.test.mjs`.
Browser checks: `node --test browser-tests/component-reference.test.js`.

## Optional runtime integrations

`react-runtimes.html` demonstrates the public `ui-react-lucide`, `ui-react-prism`,
and `ui-react-mermaid` components with editable source and appearance updates.
`src/examples/react-runtime-examples.tsx` is shared with Storybook, not copied.
Their default entries use external peers; `/bundled` embeds vendors, never
React. External means external to the published package, not necessarily to
the application's final bundle. The page pairs complete external and bundled
installs/imports for each component, distinguishes React ownership from explicit
DOM adapters, and explains CSS, accessible names and diagram appearance.
Its live examples use the default external-peer entries; the package READMEs
remain the complete API contracts. Source installation commands are explicitly
marked as unavailable until these six new packages are published.

Icons, syntax highlighting, and diagrams consume `@wintermuted/ui-lucide`,
`@wintermuted/ui-prism`, and `@wintermuted/ui-mermaid`. Their upstream runtime
peers are declared directly here rather than supplied by CDN scripts or root
hoisting. `src/examples/runtime-integrations.ts` owns page composition, theme
rerender requests, and visible initialization errors; `public/showcase.js` remains
the shared classic site runtime. It emits `wm-showcase-content` after dynamic
content changes. Clipboard and gallery/lightbox behavior remain site-owned.

The corresponding pages document npm and self-contained classic scripts.
Prism-specific CSS belongs to its adapter; generic code-block/gallery CSS stays
in the theme. Mermaid examples now use strict rendering rather than loose mode.
Fonts/images remain application-owned external resources, not adapter dependencies.

`browser-tests/runtime-integrations.test.js` runs the real workspace adapters
without vendor CDN access. CI's packed-runtime suite additionally exercises
classic scripts under nested hosting and records adapter/standalone transfer
sizes. Build, lint and typecheck remain CI responsibilities.

## Releases

The first release is `0.1.0`. Nx manages subsequent independent versions, `CHANGELOG.md`, and `showcase@X.Y.Z` Git tags. Direct releasable changes and version updates to the declared theme/React dependencies trigger showcase releases.

The patch release accompanying the typed React source migration rebuilds the static archive against the newly released theme and React packages; showcase remains private and is not published to npm.

Each GitHub release includes `showcase-X.Y.Z.tar.gz`. Extract it into a static web root; the archive contains `.nojekyll` and the `showcase/` directory, including all built pages, assets, classic scripts, and runtime images. Serve `/showcase/` using any static HTTP server.

New archives are sealed only after every public package artifact in the combination matches verified downloadable npm content, including unchanged versions. Identity includes registry SHA-1/SHA-512 evidence and the actual prepared commit identified by the showcase tag. Uploads verify bytes and never clobber an existing archive. Pages imports these original archives, validates their recorded revision against the release tag, preserves snapshots on production replacement, and refuses changed snapshot content. Successful Auto Release runs trigger index refresh through `workflow_run`; ordinary main deployment and manual Pages dispatch also reconcile archives. PR previews do not import or modify the release index.

Historical archives without sealed identity are omitted, never regenerated from newer source. Storybook is not included in the archives; release component catalogs link to pinned Storybook source rather than mismatched live stories. Standalone HTML archives retain their existing sibling Storybook navigation but do not provide that sibling site.

## Shared site layouts

The shared header's **npm** action opens the main
[`@wintermuted/ui-theme` publication](https://www.npmjs.com/package/@wintermuted/ui-theme)
in a new tab, alongside the GitHub repository link.

The homepage's **Built with Wintermuted UI** logo section reuses the five
existing project-gallery assets and live destinations. Keep names, logos and
links aligned with `projects.html`; the responsive, keyboard-accessible links
work without JavaScript.

### Global documentation search

**Search docs** in every shared header searches all registered documentation,
example, blog, and About articles by title, headings, and full article text. It ranks
title matches first, supports prefixes and common typos (including transposed
letters), and requires every query word to match. The sidebar filter still only
filters navigation labels.
Results reuse their owning sidebar section's icon, including the nested Layout
group, with the section name available on hover. Matching words in titles and
content excerpts are highlighted using the same accent-insensitive, prefix, and
typo matching as ranking. Excerpts start near a content hit when available;
highlights preserve the original text and never interpret it as HTML.

The same loader, ranking and safe-text renderer also power `search.html`.
The header offers a normal search-page link without JavaScript or native popover
support; enhanced browsers retain the existing popover and its **Open search
page** link with the current `?q=` query. The dedicated page restores and updates
query URLs, offers **Clear search**, and retains browsable component, guide,
recipe and token references without JavaScript. Intent-based discovery and its
detailed imports/alternatives remain at `components.html`.

Exact canonical component names outrank title/content matches. Exact token names,
derived from the canonical theme record rather than a second token registry,
prioritize that theme reference. Results label components, guides, recipes,
articles and matching token references. Keyword ranking remains deterministic,
not semantic AI search. Each surface initially renders at most 20 matches;
**Show more results** adds 20 and focuses the first newly exposed link. The
polite count reports total and visible matches; every match remains accessible.
Fetches time out after 15 seconds with visible retry, retaining the query.

The search index is generated from the registered HTML sources by
`src/templates/docs-search.mjs`, served on demand during development and emitted
as `search-index.json` in static builds. Home and standalone demo/preview pages
are excluded. No search service or separately maintained article list is needed;
relative index and result URLs stay within the current preview or release.

#### Static search data contract

The existing `search-index.json` endpoint remains a compact JSON array; no
search UI or ranking change is required. Each record has nonempty `id`, `kind`,
`source`, `url`, `title`, `section`, `icon`, `headings` and `text` strings.
`kind` is `page`, `component`, `recipe` or `guide`. Component records additionally
carry `component: { name, package, importPath }` directly from the catalog,
and stable `component:Name` IDs. Other IDs use their kind and destination file.
`source` identifies the registered repository HTML source or generated Markdown
document. Text is plain reference data, not HTML or executable instructions.
Consumers must treat it as untrusted text.
The theme guide additionally exposes `tokenNames`, deduplicated and sorted from
the same canonical CSS declarations already included in its text. This additive
field lets exact token-name ranking avoid mistaking prose placeholders for tokens.
The loader rejects unsupported or non-string `kind` values before caching records,
so a malformed index remains retryable. Legacy records without `kind` remain
supported as ordinary article results.

Inclusion is deliberately bounded, not a crawler:

- Registered consumer HTML pages supply `.docs-main` content, after the same
  canonical reference expansion used by site rendering. Home and standalone
  preview/mock pages are omitted. Scripts, styles, templates, noscript content,
  navigation and `.component-source` chrome are removed.
- Every catalog component has exactly one record from its embedded article,
  linking to its section in the combined guide. Imports and identity are reused,
  never maintained in a second component list. Those article bodies are not
  duplicated in the owning page record. Compatibility reference pages, component
  Markdown twins and catalog/aggregate copies are not indexed again.
- Leaf recipe Markdown destinations come from generated `llms.txt` recipe links;
  the aggregate `agent-docs/recipes.md` is omitted. The generated theme and
  customization guides add complete token/import guidance beyond their runnable
  HTML specimens. Token names are deduplicated and sorted from declarations in
  canonical `ui-theme/styles/tokens.css`, without copying values or a token list.
- No repository-wide Markdown scan, contributor runbooks, ADRs, external links,
  Storybook crawl or historical archive scan contributes records. Shared prose
  appearing in different genuine articles is not globally removed.

Records sort by URL in locale-independent code-point order. Fields have fixed
insertion order; there are no timestamps or machine paths. Identical source and
documentation identity produce identical JSON bytes, regardless of registry or
generated-file iteration order. Required fields, known icons, component coverage,
unique IDs/URLs, required generated guides/recipes and local destinations are
validated; malformed content fails generation. URLs must start with `./` and
name an included HTML/Markdown destination; optional HTML fragments must exist
in the expanded article. Parent/root/remote paths and query strings are rejected.
URLs resolve from the root of **this** documentation copy, including nested
previews and standalone release archives.

`search-index.meta.json` is the additive, versioned sidecar:
`{ schemaVersion: 1, documentation, index: { url, sha256, records, sizes, budgets } }`.
`documentation` is exactly the existing `agent-docs/documentation.json` identity,
including independent package versions, source revision/dirty flag and, after
sealing, release tag and verified npm checksums. `index.sha256` hashes the exact
UTF-8 array payload. `sizes` and `budgets` contain `raw` and `gzip` byte counts
(KB in this guide means 1024 bytes). The sidecar is metadata for consumers;
the existing search UI continues to fetch only the array.

The initial 114-record source corpus measured **482.86 KB raw / 102.64 KB gzip**.
Enforced ceilings are **640 KB raw / 128 KB gzip**, providing approximately
33% / 25% growth room without accepting an unbounded full-site payload.
Both generation paths enforce these ceilings before serving/emitting any asset.
Review corpus duplication and payload growth before proposing a budget change;
do not truncate required records silently.

Development serves both assets through the same generator used by Vite static
emission, with no-cache responses and change/add/unlink invalidation. The
development watcher explicitly includes repository `docs/` and `packages/`
sources outside Vite's `packages/showcase/src` root, including Markdown guides,
package manifests/contracts, component declarations/examples and canonical tokens.
Only the bounded inputs described above are indexed; watching a directory does
not include its other documents in search. The built
output checker rejects stale payloads or metadata. Newly prepared release copies
regenerate these assets using the verified release identity during sealing,
before archive attachment. An already sealed copy is rejected; archive import
and immutable historical releases are not rewritten or retrofitted.
The existing loader's URL allowlist additionally accepts only these generated
Markdown recipe/theme/customization paths, not arbitrary Markdown or remote
destinations. Their results open the existing plain Markdown documents; no new
search interface, interaction or ranking policy is introduced.

Search opens a non-modal native popover with a labeled input, result summaries,
polite loading/count/empty/error states, and retry. Tab or arrow keys navigate
results; Enter follows a link; Escape or an outside click dismisses the popover.
Without JavaScript or native popover support, the header links to the dedicated
page's browsable references; ordinary
documentation navigation remains available.

Source checks: `node --test tests/docs-search.test.js tests/showcase.test.js`.
Data/sealing checks: `node --test tests/docs-search.test.js scripts/agent-docs.test.mjs scripts/check-showcase.test.mjs scripts/release-documentation.test.mjs scripts/stage-release-docs.test.mjs`.
Browser checks: `node --test browser-tests/docs-search.test.js`.

### System appearance

The homepage and classic showcase pages follow `prefers-color-scheme` by default,
including live system changes. A valid saved `light` or `dark` choice under
`wm-showcase-theme` takes precedence. The **Theme** chooser offers **Auto**,
**Light**, and **Dark** and displays the saved preference, not the resolved color.
Choosing Light or Dark saves that override; choosing Auto removes it and resumes
live system appearance. The header chooser controls the homepage workbench as
well as the surrounding page. JavaScript enhances theme choosers with an icon menu: a monitor for
Auto, sun for Light, and moon for Dark appear in the trigger and every option.
The enhanced trigger retains its associated visible label in its accessible
name. Browsers without native Popover support retain enabled native selects,
including preference persistence, synchronization and system appearance.
The menu exposes its checked preference, supports arrow/Home/End navigation,
letter navigation, Enter/Space selection, Escape dismissal and focus return,
and uses the native popover top layer to avoid clipping in the header.
Missing, invalid, or `system` preferences follow the system. Cross-tab changes
and removal of the stored override update the current page. Storage failures
warn without disabling in-memory theme changes. The document's `color-scheme`
matches its appearance so native controls use the same theme.
The React component demonstration retains its existing ThemeProvider and
independent preference key.

### Site areas and homepage

The brand links to `index.html`, a full-width component workbench homepage.
The shared header and homepage hero reuse `public/wintermuted-ui.svg`, the
unchanged Wintermuted UI project mark from the blog portfolio:
[`wm-ui-theme-mark.svg` at `deb0b910`](https://github.com/wintermuted/blog/blob/deb0b91050ac5ff88aac2cbeb22b076d7a62ec98/assets/img/projects/wintermuted-ui-theme/wm-ui-theme-mark.svg).
Keep this artwork shared between both locations rather than redrawing it or
substituting the blog's own logo. The existing PNG favicon remains unchanged.
The top navigation exposes **Docs**, **Examples**, **Blog**, and **About** on every shared
page, including narrow screens. The former index documentation is preserved at
`docs.html`; the homepage has no documentation sidebar or page outline.

The homepage pairs installation with Data, Controls and Navigation examples,
then explains the CSS-first foundation, opt-in dependencies and handcrafted /
AI-assisted building. Its composition styles and progressive interactions live
in `src/styles/home.css` and `src/examples/home.js`; production component styles
remain in the theme. The workbench uses native HTML and canonical theme classes,
without a React bootstrap or additional dependency.
On wide screens, the hero places this interactive workbench inside a responsive
component collage with native card, badge, alert, accordion and button specimens,
plus checked toggle/checkbox and range controls alongside a captioned gallery
image using the existing Game of Life artwork.
The image links to the gallery. Live preview, grid visibility and zoom controls
update that image locally; pausing live preview defers changes until **Apply**.
**Reset** restores the initial controls and image, with polite status feedback.
The accordion uses native disclosure behavior. These examples remain available
in a single column on narrow screens, and the stage grows instead of clipping
keyboard targets. Only the decorative step strip is hidden from assistive
technology. Without JavaScript, the controls retain native behavior, Apply stays
disabled with an explanation, and all workbench panels remain visible.
Tabs support arrows (including RTL), Home/End and retained form values. The form
updates local feedback only, never application records or server state. Copy
reports success or a visible manual-copy fallback. Without JavaScript, all three
examples and their documentation links remain visible; unavailable actions stay
hidden or disabled. Focused browser coverage:
`node --test browser-tests/home.test.js`.

The homepage's theming section pairs an editable native card with its CSS.
Two pressed-state buttons switch between inherited Wintermuted defaults and
the existing Herb starter preset from `theme-playground-presets.js`. Overrides
are applied only to the preview container, never the document or saved settings.
The shared appearance event selects the preset's corresponding light/dark
values and refreshes the complete scoped CSS example. The full playground owns
freeform editing and export. Without JavaScript, the default card and CSS stay
visible and the unavailable preset controls remain hidden.

The component-library section demonstrates Buttons, Fields, Tables, Alerts and
native Accordions with the theme's existing classes. Its two-column choices use
the portable `.wm-tabs-grid` wrapper from `tab-bar.css`, not homepage grid rules.
The section heading and preview share a top edge in the side-by-side layout;
switching specimens does not vertically recenter the heading.
The horizontal tablist supports Left/Right (including RTL), Home/End and retained field/disclosure state; Tab reaches the selected
panel. The HTML sample is read from the selected specimen, not maintained as a
second code example. Documentation links work normally. Without JavaScript,
all five specimens remain visible and the enhancement-only tab/source UI stays
hidden. The original workbench and this grid explorer share
the same page-local tab controller.

Both homepage source blocks use the shared local Prism adapter and its
theme-aware syntax stylesheet, with explicit HTML/CSS language classes.
Both preview/source cards use public `.wm-code-preview` composition styles.
The source pane fills the card's lower section edge to edge, without commentary
or a second inset card border. The same layout is available as React
`CodePreview`, with native HTML documentation at `code-block.html#code-preview`,
a runnable example in `react.html`, and its own Storybook stories. Core React
accepts a rendered code node rather than depending on Prism.
They reuse the theme's code-sample language header and copy-button styling.
Page-local gutters number the current source, remain hidden from assistive
technology and copied text, and refresh after every example or preset change.
Copy reads the current code only, with live success or manual-copy failure
feedback. Buttons remain hidden without JavaScript; plain source stays readable.
Updating a component example or preset emits the existing
`wm-showcase-content` event so the current source is highlighted again,
including after appearance changes. No CDN script or second Prism instance
is introduced; source text remains readable without JavaScript.

`examples.html`, `projects.html`, and `recipes.html` share a focused Examples
sidebar, reusing the existing gallery and runnable recipes rather than copying
them. The documentation sidebar remains the complete component reference.
`blog.html` has its own article navigation and an explicit empty state; no
articles are fabricated. Register future article sources in `src/site.config.mjs`
with the Blog section and its shared navigation.

`about.html` introduces the library and design philosophy, with a link to the
dedicated `architecture.html` page in the same About navigation.
Architecture explains package boundaries and theme initialization with Mermaid
dependency and sequence diagrams. Diagrams follow appearance changes; their
source and prose remain available without JavaScript or if rendering fails.
It reuses the shared, locally bundled runtime adapter rather than a Mermaid CDN script.
It uses its own focused About sidebar, the shared page outline and appearance
controls, and the generated article search index. Keep its package-boundary
explanations consistent with `docs/architecture.md`; it does not replace the
contributor guides or version-matched API documentation.

All links remain relative to this source preview or release archive. Existing
sealed archives retain their original index and navigation. The sidebar's
position follows the actual header height so the mobile navigation row does not
cover the drawer or selected item.

### Sidebar navigation

Nested articles include a breadcrumb trail above their content, using the
existing `.wm-nav.wm-breadcrumbs` contract. The trail is rendered from the active
area and sidebar hierarchy, with links to area roots, introduction section
anchors, and a nested group's explicitly labeled Overview page. The current
page's parent sections and groups display their matching sidebar icons beside
the text; Docs uses the shared book icon. These decorative inline SVGs use the
same registry and renderer as the sidebar and introduction headings. The current
page is non-linked and marked `aria-current="page"`; area roots, Home, and
standalone demos omit the trail. Links stay relative to previews and releases,
and breadcrumbs work without JavaScript.
Article anchor targets land below the measured sticky header, through the root's
`scroll-padding-top`, which also keeps a control focused with Shift+Tab from
landing under the header. In viewports 600px tall or less, such as at 400% zoom,
the header scrolls with the page and targets land 1rem from the top. After a page load,
the runtime realigns the current fragment once fonts and initial layout settle;
same-page fragment changes use the same offset without changing history or focus.

The introduction's section headings reuse the corresponding sidebar icons via
`<!-- site:section-icon:Section label -->` slots. The shared renderer resolves
them from the navigation registry as decorative inline SVGs, including without
JavaScript; keep labels aligned with `src/site.config.mjs`.
Other content can use `<!-- site:icon:registry-key -->` with the same shared
icon registry and renderer. Unknown keys fail rendering rather than producing
an empty icon or requiring a client-side icon dependency.

Every sidebar section, including Resources and the nested Layout group, uses a
native keyboard-accessible disclosure. Getting started starts expanded; the current
page's section and nested group also open automatically. On page load and when
opening the mobile menu, only the sidebar scrolls to reveal the selected link.
With JavaScript, the left-gutter Menu button also collapses and restores the entire
left sidebar on desktop, reclaiming its article space without changing the right
outline. Desktop starts expanded and retains its toggle state across viewport
changes within the page; phones start with the existing closed slide-out.
When collapsed, a fixed left-edge Menu tab sits below the header, mirroring
the right-edge outline tab without occupying the header. When expanded, the same
control moves to the left of Filter pages inside the sticky sidebar header as an icon
button. The sidebar filter and icon button share a compact 2rem height in both densities.
Focus follows the control when it moves. The article reserves gutter
space while collapsed; expanded navigation has no rail button.
In compact layouts, only headings reserve the right tab's gutter, keeping
ordinary content wide enough to reflow at 320px and enlarged text.
Hidden navigation is inert, and closing it restores any focus inside to Menu.
Without JavaScript, the navigation remains visible and Menu stays hidden.
Section headings use distinct, content-specific outline icons, including Layout,
Resources, Examples, and Blog. These decorative inline SVGs inherit the heading
color, remain separate from disclosure chevrons, and work without JavaScript or
an external icon service, including on React-profile pages.
Child link text aligns with its section heading text, leaving the icon in a
separate gutter. Nested Layout links repeat that indentation beneath their own
heading.

The search uses **Filter pages** as its placeholder and accessible name, without
a separate visible label. It matches all query words against page,
section, and nested group labels, ignoring case. Matching sections/groups open
and nonmatching links disappear, with a polite result count or no-match message.
Clearing the filter restores the disclosure states from before filtering.
Filtering is local to the page; without JavaScript, disclosures and links remain
usable and the unavailable filter is hidden.

### In-page navigation

Documentation layouts emit an **On this page** navigation landmark and heading
permalinks in the HTML, including Installation and React's static sections.
Fragments work without JavaScript. The same `src/examples/page-outline.js`
enhancer runs in the template and browser; `wm-showcase-content` refreshes the
outline after dynamic sections mount (including the React showcase).
Outline links are indented by heading ancestry: each deeper heading adds one
step, skipped heading levels do not create empty steps, and peer headings return
to the same indentation. Dynamic updates refresh indentation while retaining
existing links and keyboard focus.

Authored IDs and existing classic slug spellings are preserved. Missing IDs are
generated against every ID in the document, with numeric collision suffixes;
existing headings keep their IDs across refreshes. The outline includes page
titles without adding the permalink label to their accessible name; authored
`aria-label` and `aria-labelledby` overrides remain authoritative. Refreshes
retain focus on surviving outline links even when earlier sections are removed,
without scrolling to restore focus. The outline includes page
titles, direct main headings, and direct section headings in `.docs-section`
and `.react-doc-section`, not headings inside component demos or dialogs.
Use `data-page-heading` to explicitly include another documentation heading.
Do not use it on demo controls or hidden content.

The theme's `.wm-heading` / `.wm-heading-anchor` styles provide the permalink
primitive. Showcase documentation headings place the marker in the inline-start
gutter without indenting heading text, revealing it on heading hover or keyboard
focus within. The current fragment's marker stays visible and has no underline.
Selecting a heading briefly flashes its background instead of leaving an outline;
reduced-motion preferences disable the flash. This override does not change standalone theme examples. Showcase
CSS also owns the outline rail, wrapping, fragment clearance and responsive
layout. On desktop the outline and sidebar share the same top padding and
header-aware sticky offset, keeping them aligned before and after scrolling.
At 1200px and below, the outline becomes a fixed right-edge disclosure tab with
a bounded, scrollable side panel instead of an inline block above the article.
It automatically collapses on entering this compact layout and expands on
returning to desktop; manual toggles persist within the same layout breakpoint
and across dynamic heading updates. Escape closes the compact panel and restores
focus to its tab; choosing a link closes an unpinned panel. Pointer hover opens the compact
panel and keeps it available while hovering its links; leaving closes an
unpinned panel unless keyboard focus is inside it. Clicking the tab keeps the
disclosure open, while keyboard and touch retain native toggling. From 1001px to
1200px, a labeled pin icon button docks the outline as a real right-hand sidebar,
reserving a separate grid column instead of holding the floating panel open.
Its pressed state reflects docking; selecting a section keeps the sidebar shown.
In the docked sidebar, the pin sits to the right of the On this page header.
Unpinning returns to the collapsed side tab. At 1000px and below, the pin control
is hidden and the outline stays a slide-out so the article is not squeezed.
Crossing these layout breakpoints resets pinning.
Desktop outline scrolling clears the global footer. Fonts consumes its own
Escape key; native dialogs and popovers retain their dismissal behavior without
closing or unpinning the background outline.
The native disclosure and
fragments still work without JavaScript. Links use native fragment navigation:
no scrollspy, scripted scrolling or focus trap is installed.
Historical release archives retain their original navigation.

Source checks: `node --test tests/page-outline.test.js tests/showcase.test.js`.
Browser checks: `node --test browser-tests/page-outline.test.js` (ephemeral
Vite server and isolated headless Chromium; no build required).

### Documentation version navigation

The header selects documentation, not GitHub release pages. It reads this copy's
`agent-docs/documentation.json` and the deployment's `releases/index.json`.
**Source docs (not a release)** and **Released docs** remain distinct; open the
**Documentation version details** control beside the selector to inspect
independent theme/core/adapter/showcase versions in its compact panel.
The panel opens only on user request and closes on Escape or an outside click.
Warnings (no sealed snapshots or a missing destination page) color the details
icon yellow; version-loading or other destination errors color it red.
The icon's tooltip and accessible description expose the status without relying
on color alone. Full messages, retry and destination-home recovery remain in
the manually opened panel. Status changes preserve the user's open/closed state,
and successful loading clears any warning/error color.
Source previews retain their own selection and offer production source plus
sealed release combinations. Releases sort newest first by showcase version,
not by an assumed shared public-package version.

The runtime resolves production, `previews/pr-N/`, and
`releases/showcase-X.Y.Z/` beneath the same deployment prefix. Selection checks
the current HTML filename in the destination and navigates in the same tab,
retaining ordinary fragments. When the host redirects that page, as the Worker
redirects `cards.html` to `cards` and `index.html` to its directory, selection
opens the final address only if it stays on the same origin within the
destination version. A missing page, or any other redirect, offers an explicit
destination-home link rather than silently opening a different version or page.
Query parameters and playground preset fragments are not transferred across
versions.
Network/index/identity errors are visible with a retry; an empty index does not
invent historical releases. Normal navigation remains usable without JavaScript.

The local Vite server and standalone extracted archives do not include the
deployment-wide release index: an unavailable-index message there is expected.
Existing sealed archives are immutable and are never retrofitted with this UI;
an older destination retains the controls shipped in that archive. The selector
does not validate arbitrary package combinations or archive Storybook.
Source checks: `node --test tests/docs-versions.test.js tests/showcase.test.js`.
Browser checks: `node --test browser-tests/docs-versions.test.js`.

### Theme playground

`theme-playground.html` is a private runnable documentation tool, linked from
Foundations, the introduction and installation examples. Its unlisted companion
`theme-playground-preview.html` is a same-origin iframe with the complete public
theme CSS and real HTML card, input/select and button markup. It has no shared
showcase runtime, storage access, React provider or new package dependency.
Current light/dark originals are read from that iframe's computed token values,
not a second palette. Each appearance retains independent in-memory drafts.

The curated editor supports opaque 3/6-digit hex colors and nonnegative px/rem
spacing/radii up to 64px/4rem. Invalid drafts remain visible with associated
errors; the preview retains the last valid value and CSS export is blocked.
Lengths normalize as plain decimals, including tiny fractions, so CSS, preset
JSON and share links retain values accepted by the same importer.
Reset affects only the selected appearance. Copy errors are reported, with a
selectable read-only CSS field for manual copying.

Exports contain only changed curated tokens in a stable order for the selected
appearance. Scoped exports target `.CLASS[data-theme="light"]` or
`.CLASS[data-theme="dark"]`; document exports target `:root[data-theme="..."]`.
Load them after theme CSS and set the attribute on the same scope element.
The playground never applies exported document selectors to its host or writes
saved consumer theme preferences. Nested themes, dark-ancestor selectors and
portals still require consumer verification; scoped inheritance alone is not
complete isolation.

Contrast guidance names actual preview foreground/background token pairs,
uses the WCAG sRGB transfer function and compares unrounded ratios against AA
normal text (4.5:1), large text (3:1) and meaningful input boundaries (3:1).
The preview card deliberately uses the solid surface token rather than the
default translucent card surface. Hover, disabled opacity, other components,
focus-ring geometry and comprehensive accessibility certification are excluded.

**Portable presets** download or import versioned JSON, or share both appearances
in a `#preset=` URL fragment without an upload service. Export includes every
curated token's validated value in canonical order, not invalid/unfinished drafts.
Import validates the complete document before replacing either appearance;
unknown/missing tokens, extra fields, unsupported versions and unsafe/out-of-range
values fail without changing existing drafts. Reset still uses the receiving
page's computed originals, and contrast guidance is recalculated from imported
values. CSS export includes changed tokens for the selected appearance, plus an
explicit heading stack when needed to preserve the preview after a body-font change.

The **Starter preset** selector offers Wintermuted defaults plus Inventory-inspired
**Herb**, **Citrus**, **Tomato**, and **Oat** palettes. Selection describes the palette;
**Apply starter preset** explicitly replaces both appearances, including unfinished
drafts. Each application starts from this page's original values, not the previous
preset or edits. Spacing retains those originals, and so do success/danger colors
unless the palette adjusts them for contrast, as described below.
The **Press** preset takes ink/ivory surfaces, monochrome accents and square
control/card edges from [Stripe Press](https://stripe.press/cart). Its dark
appearance follows the reference's black and ivory surface variables; light
is a companion interpretation. Its typography follows the reference's roles:
Georgia-based serif headings, Helvetica/Arial body text, and a system monospace
stack for navigation labels and code. It does not load Stripe's fonts, assets
or content, and is not a reproduction of its cart.
The **Press** section in both the Theme menu and playground contains the base
Press preset and a preset for each of the 21 Stripe Press books inspected on
2026-12-04. These use the book-detail **Noon** surface/foreground pairs listed
below, not sampled cover-image colors. The lighter source color becomes the
light background and the darker one the dark background; their roles reverse
between appearances. Both source hues remain exact in the background/accent
border roles. Body text and control borders receive minimal tonal adjustments
where required for contrast, with derived card surfaces. All book presets retain
Press typography and square edges; spacing remains the receiving page's default.
Every palette except Wintermuted defaults checks its text, accent, success,
warning, danger and slider-value colors, including those it would otherwise
inherit from the theme, against its four surfaces and each color's tinted
background. Any color below 4.5:1 moves toward black or white until it passes, so
code, syntax highlighting and status messages stay readable.
`tests/showcase-palette-contrast.test.js` checks every pair, and CI scans each
palette on representative built pages with axe through
`npm run test:showcase-palettes`. They are companion interpretations, not
copies of Stripe Press's Morning/Night modes. Theme selectors use the short names
below; descriptions retain the book titles, and unchanged palette IDs preserve
saved selections.
The enhanced footer Theme menu previews each preset's own page background,
readable primary text color and heading/display font in the current appearance, independently
of the selected palette or custom font overrides. Hover and keyboard focus use
the item's foreground outline; the selected item retains its marker. Appearance
controls and native-select fallbacks keep their existing treatment. Keyboard
navigation scrolls only the menu, not the article.
Presets without a dedicated heading font use their own body-font fallback.

| Book reference                                                                                                 | Theme name           | Source background | Source foreground |
| -------------------------------------------------------------------------------------------------------------- | -------------------- | ----------------- | ----------------- |
| [Nomad Letters](https://stripe.press/book/nomad-letters)                                                       | Nomad                | `#e2e9f0`         | `#1c1b19`         |
| [Built to Grow](https://stripe.press/book/built-to-grow)                                                       | Grow                 | `#292432`         | `#dbc895`         |
| [Maintenance](https://stripe.press/book/maintenance-part-one)                                                  | Maintenance          | `#6e665b`         | `#dfc78e`         |
| [The Art of Doing Science and Engineering](https://stripe.press/book/the-art-of-doing-science-and-engineering) | Science              | `#303328`         | `#f9c350`         |
| [The Origins of Efficiency](https://stripe.press/book/origins-of-efficiency)                                   | Efficiency           | `#0d121f`         | `#d0d1d4`         |
| [Poor Charlie's Almanack](https://stripe.press/book/poor-charlies-almanack)                                    | Almanack             | `#18185e`         | `#c1b676`         |
| [The Making of Prince of Persia](https://stripe.press/book/the-making-of-prince-of-persia)                     | Persia               | `#2328a0`         | `#ef9e40`         |
| [The Scaling Era](https://stripe.press/book/scaling)                                                           | Scaling Era          | `#e2e2e2`         | `#504f4f`         |
| [Boom](https://stripe.press/book/boom)                                                                         | Boom                 | `#4d1a28`         | `#ebadcb`         |
| [Scaling People](https://stripe.press/book/scaling-people)                                                     | Scaling People       | `#143199`         | `#dee6ff`         |
| [Where Is My Flying Car?](https://stripe.press/book/where-is-my-flying-car)                                    | Flying Car           | `#96dced`         | `#3d3d3d`         |
| [The Big Score](https://stripe.press/book/the-big-score)                                                       | Big Score            | `#442c25`         | `#e48244`         |
| [Pieces of the Action](https://stripe.press/book/pieces-of-the-action)                                         | Action               | `#93935f`         | `#333032`         |
| [Working in Public](https://stripe.press/book/working-in-public)                                               | Public               | `#ffb55e`         | `#0b1743`         |
| [Scientific Freedom](https://stripe.press/book/scientific-freedom)                                             | Scientific Freedom   | `#222222`         | `#ff4445`         |
| [Get Together](https://stripe.press/book/get-together)                                                         | Get Together         | `#ff9e5a`         | `#452121`         |
| [An Elegant Puzzle](https://stripe.press/book/an-elegant-puzzle)                                               | Elegant Puzzle       | `#2f2f2f`         | `#dbdbdb`         |
| [The Revolt of the Public](https://stripe.press/book/the-revolt-of-the-public)                                 | Revolt               | `#201e8e`         | `#f366ff`         |
| [Stubborn Attachments](https://stripe.press/book/stubborn-attachments)                                         | Stubborn Attachments | `#ffa6a6`         | `#222222`         |
| [The Dream Machine](https://stripe.press/book/the-dream-machine)                                               | Dream Machine        | `#e2e9f0`         | `#222222`         |
| [High Growth Handbook](https://stripe.press/book/high-growth-handbook)                                         | High Growth          | `#353f54`         | `#0aeb9a`         |

Inventory-inspired presets retain the original radii; Press explicitly sets
the editable control and card radii to zero in both appearances.
Control-boundary colors are adapted for the playground's named 3:1 contrast pairs;
all named text/boundary checks are covered for both appearances of each alternative.
This limited check is not full accessibility certification or a pixel-identical
Inventory theme. The preview remains isolated, Reset keeps its original meaning,
and every starter can be edited, exported, imported and shared in the same format.
These are private showcase examples, not new public package themes or token modes.

Every shared showcase page (Home, Docs, Examples, Blog, About and React references)
also has a sticky **Theme** footer with an **Appearance** control for Auto/Light/Dark.
React-owned pages portal their control from the existing provider into the same
footer; the header no longer contains an appearance toggle. Routine palette
status text is omitted, while storage failures remain visible.
Classic and React pages share `wm-showcase-theme` for appearance. The synchronous
head bootstrap resolves that preference and `color-scheme` before CSS so saved
palettes match on first paint. React's Appearance section and fragment remain
available as guidance pointing to the footer.
The footer's **Density** control switches between **Comfortable** (the initial
choice) and **Compact**, applying the theme's existing `data-density` tokens.
It restores before CSS, persists independently under
`wm-showcase-theme:palette:density`, and synchronizes across tabs. Choosing
Comfortable clears the saved override. Local density scopes and standalone
previews remain independent; storage failures are reported visibly.
Theme and Density use the same compact pill trigger and keyboard-accessible popover menu as
the classic Appearance control, with a native select fallback in older browsers.
Shared footer styles and initialization
use versioned asset URLs so navigation does not retain pre-footer cached assets. Choose
Wintermuted defaults, Press, any named book, Herb, Citrus, Tomato or Oat to apply that palette
to the document without changing the existing Auto/Light/Dark preference.
The palette uses a separate `wm-showcase-theme:palette` storage key, restores
before styles load, and synchronizes between tabs. Selecting defaults removes
the override. Storage failures are reported in the footer and console.
Root-scoped palette rules are generated from the same starter presets; there
is no second palette catalog. Standalone previews remain isolated, and
explicitly themed examples keep their local overrides. The footer stays at the
viewport bottom while scrolling and retains its space in document flow, so it
does not cover the end of the document. On screens 640px wide or less, where its
controls wrap into a tall block, and in viewports 600px tall or less, the footer
ends the page instead. In those short viewports the header, the Menu tab and the
collapsed outline tab scroll with the page too, so nothing pinned can cover the
page or a focused control. Below 1200px the content column leaves room for the
outline tab on its inline-end edge, as it does for the Menu tab.

The footer's **Fonts** disclosure offers built-in stack suggestions and custom
body, heading and code stacks. Changes commit on blur/change, apply across pages,
and persist separately under `wm-showcase-theme:palette:fonts`; explicit font
choices override the selected palette. **Use palette fonts** clears those
choices. Invalid drafts keep the last valid stack and show an error. The Theme
Playground exposes the same three roles in its isolated preview, CSS export
and portable presets. Neither surface downloads fonts: custom faces must already
be installed or loaded by the application. Names are limited to 512 characters
per stack; functions, escapes and arbitrary CSS declarations are rejected.

The version 2 format is
`{ "schemaVersion": 2, "format": "wintermuted-theme-preset", "themes": { "light": { ... }, "dark": { ... } } }`,
with exactly the curated CSS-property names in each appearance. JSON text is
limited to 16,384 characters; uploaded JSON files are additionally limited to
16 KB. Values use the same hex/length restrictions as the editor, never arbitrary
CSS. Paste JSON as a manual alternative to file import; downloaded JSON and
generated share links remain selectable when clipboard access fails.
Version 1 color/shape presets and links remain importable with their original
exact token set; the three font roles use the receiving page's original defaults.
New exports use version 2 and include all font roles.
CSS exports also pin the preview's heading stack when a body-font change would
otherwise change the theme's inherited heading fallback.

Shared fragments load after the preview initializes, and changing a preset
fragment imports it again. Opening a share link replaces both in-memory drafts;
it does not write storage or apply styles to the host. A preset reproduces only
the curated values, not the complete theme, fonts, density, component CSS or
package versions. The originating URL identifies the documentation copy:
immutable release URLs are preferable for stable sharing. Source URLs can
change; files imported into another version use that page's remaining defaults.
These editor presets are not the public package's DTCG token exports or native
Figma variables.

Source checks: `node --test tests/theme-playground.test.js tests/showcase.test.js`.
Browser checks: `node --test browser-tests/theme-playground.test.js`; these start
an ephemeral Vite server and headless Chromium, never build locally.

The showcase uses lightweight build-time layouts within this package; it is not a published site framework. Page content stays plain HTML, and Vite expands explicit comment slots before processing assets in both development and production. The generated site already contains its header, sidebar links, active-page state, and expanded active navigation group without JavaScript. Mobile navigation also remains visible when JavaScript is disabled.

`src/site.config.mjs` owns branding, repository/release settings, page titles, asset profiles, and the sidebar tree. Every HTML source under `src/pages` must have exactly one page registration. A page's `source` is relative to `src/pages`; its `file` is the stable public filename. Navigation references public filenames; registration alone does not add a sidebar link. Standalone layout mocks remain unlisted.

The build doesn't assume a host. Its links are relative, so the same output works at a domain root, under a path, in PR previews and in release snapshots, with no base path to configure. The site URL comes only from the `SITE_URL` deploy setting, which names the deployment root: the showcase is its `showcase/` directory, and the homepage's canonical and `og:url` tags and the About page's badges use it. The Pages workflow sets it to the URL Pages reports, and Auto Release reads the same URL from the Pages API. Without it, which is the default for local and CI builds, pages omit those two tags and the badges say "not published". `src/templates/hosting.mjs` validates the setting: an `https` URL without credentials, query or fragment.

`src/apps.json` sets the URL of each other app the showcase links to, once, and the Storybook workspace composes the catalogs of the apps that list a `storybook` directory. Link to an app with `href="app:<id>"`. Show a badge for JSON this site publishes with `src="site-badge:<path>"`, where `<path>` is relative to the showcase and `alt` directly follows `src`. Rendering resolves both and fails on an unknown app or an unresolved marker.

`src/templates/layout.mjs` renders shared markup and validates the contract. `src/templates/vite-plugin.mjs` connects it to Vite. Keep page-specific styles, module entries, demo markup, and inline scripts in their HTML files. `public/showcase.js` enhances the rendered controls and provides the existing theme, outline, code-copy, and demo behavior; it does not construct site navigation.

Pages with breadcrumbs omit the redundant direct `.page-header > .page-kicker`
category label during rendering. Pages without breadcrumbs and labels inside
examples retain their authored content.

The shared sidebar links to the interactive Storybook catalog under Resources;
the React page also introduces its docs, controls, and examples, and the
homepage links to it beside the theme playground. These links use
`../storybook/` so production and PR previews open the sibling catalog from the
same deployment. Standalone showcase archives do not include Storybook. During
local development, run `npm run storybook:serve` and open its separate port 6006.
The showcase output checker permits this exact sibling navigation path, including
Storybook's query/hash navigation, without
requiring Storybook inside the showcase archive; Pages staging independently
validates the Storybook artifact before publishing both sites together.

```text
src/
  apps.json
  site.config.mjs
  pages/
    foundations/
    inputs/
    navigation/
    layouts/docs/
    layouts/examples/
    data/
    feedback/
    utilities/
  templates/
  styles/
  examples/
public/
site-root/
vite.config.mjs
```

Vite uses `src` as its source root and the package's existing `public` folder for copied assets. Development requests such as `/showcase/cards.html` map to their registered nested source, and requests to the source URL redirect to the canonical public URL. Production HTML is emitted with the same flat public filenames and relative asset URLs as before; moving a source folder does not change navigation or release URLs.

`site-root/` holds files for the root of the deployed site, outside `showcase/`: the Cloudflare Worker's `_headers`. The build doesn't copy them, so release archives keep only `showcase/`. `scripts/stage-pages.mjs` copies them when it stages the site, as the [repository guide](../../docs/repository-guide.md#cloudflare-worker-configuration) describes.

### Adding a page

The public project gallery is `projects.html`, authored in `src/pages/foundations/projects.html`.
Keep it separate from `gallery.html`, which documents the gallery component. To add or
refresh a listing, verify the repository is public and contains a theme dependency or
import, check the live site, and include a description, site link, source link, and
dependency/import evidence link. Set the site link's URL in `src/apps.json` and link to
it with `href="app:<id>"`. Update the last-checked date when reviewing the list.
Do not publish private repository details. The gallery is static and needs no runtime
GitHub API access; additional consumers can be suggested through the linked issue form.

Project icons are local snapshots in `public/projects`, displayed without cropping or
recoloring. Prefer the app's published icon; otherwise use an existing project mark.
Keep their source attribution below when refreshing assets. The JSON Resume mark
comes from its public project listing; Overworld uses its approved map-and-transit
SVG, pinned to the adoption commit below.

| Asset              | Original source                                                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `game-of-life.svg` | [Game of Life app icon](https://github.com/wintermuted/game-of-life/blob/HEAD/packages/app/public/gol-mark.svg)                                                  |
| `icon-builder.svg` | [Icon Builder's preview favicon](https://github.com/wintermuted/icon-builder/blob/HEAD/assets/svg/wintermuted-brand/wm-wintermuted-mark.svg)                     |
| `blog.png`         | [Blog logo](https://github.com/wintermuted/blog/blob/HEAD/logo.png)                                                                                              |
| `jsonresume.svg`   | [JSON Resume project mark](https://github.com/wintermuted/blog/blob/HEAD/assets/img/projects/jsonresume-theme-wintermuted/jsonresume-theme-wintermuted-mark.svg) |
| `overworld.svg`    | [Overworld app icon](https://github.com/wintermuted/overworld/blob/c7ea00c1c44a5a75410c2dae651ad4dfefdc7309/public/overworld-icon.svg)                           |

Create an HTML file in the appropriate category, such as `src/pages/foundations/example.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <!-- site:head -->
    <!-- Optional page-specific styles go here. -->
  </head>
  <body>
    <!-- site:docs-open -->
    <main class="docs-main">
      <header class="page-header wm-card card">
        <h2 class="page-title">Example</h2>
        <p class="page-lead">Describe the documented feature.</p>
      </header>
      <h3>Usage</h3>
      <p>Write content and runnable examples as ordinary HTML.</p>
    </main>
    <!-- site:docs-close -->
    <!-- site:vendors -->
    <!-- Optional vendor scripts go here, before the shared runtime. -->
    <!-- site:scripts -->
    <!-- Optional page-specific scripts go here. -->
  </body>
</html>
```

Add `{ file: "example.html", source: "foundations/example.html", label: "Example" }` to `site.pages`, then add `"example.html"` to the appropriate `site.navigation` section if it should appear in the sidebar. Titles default to `label | site.title`; use `title` to override. A `description` adds the meta description, a canonical URL and Open Graph and Twitter card tags. Their URL comes from `site.url`, the published showcase address, so PR previews and release snapshots point at production. Only the homepage has one: it carries the product's link-preview copy. Navigation disclosures use `{ label: "Group", items: ["example.html"] }`; a link can override its label with `{ page: "example.html", label: "Overview" }`. Vite creates build inputs from the registry and recursively checks that every page source is registered. Restart the server after adding, moving, or removing page files.

### Layouts, assets, and slots

| Setting                                             | Behavior                                                                                                   |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `layout: "docs"` (default)                          | Shared header/sidebar/shell; keep `<main class="docs-main">` and its attributes in the page.               |
| `layout: "standalone"`                              | No docs chrome; omit `docs-open`/`docs-close` slots and author the full body.                              |
| `profile: "docs"` (docs-layout default)             | Inter, theme/showcase CSS, favicons, Prism, Lucide, and shared runtime.                                    |
| `profile: "icons"`                                  | Same document styling, Lucide and runtime, without Prism JavaScript.                                       |
| `profile: "react"`                                  | Theme/showcase CSS and shared runtime; reference `/styles/react.css` and `/examples/react.js` in the page. |
| `profile: "standalone"` (standalone-layout default) | Theme/showcase CSS and favicons; no shared runtime or vendor scripts.                                      |
| `themeOwner: "react"`                               | Leave theme state to the React examples; omit the classic theme toggle.                                    |

Each page requires exactly one `site:head`, `site:vendors`, and `site:scripts` slot. Docs pages additionally require one `site:docs-open` and `site:docs-close`, surrounding the main element. Empty asset slots are valid for profiles that do not use them. Unknown, missing, or duplicate slots fail with a filename-specific error instead of emitting a partial site.

Page links use relative public filenames, such as `./cards.html`, not source-folder paths. Source asset references use Vite-root URLs such as `/styles/theme.css` and `/examples/react.js`, so they resolve independently of page-source depth. Vite renders built HTML asset URLs relative to the published site root while the plugin flattens HTML filenames; CSS and JavaScript asset URLs retain Vite's normal handling. The output works under production and nested preview paths.

Markdown authoring, search, external starters, content APIs, and npm distribution remain deferred. This internal layout contract preserves the current design, component examples, and package boundaries.
