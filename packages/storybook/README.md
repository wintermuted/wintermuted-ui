# Storybook

Private React component development and interactive documentation alongside the [showcase](../showcase/README.md). Stories consume the canonical workspace exports and theme CSS; they do not copy components or change published package contents.

CI also applies the pinned [static JSX accessibility gate](../../docs/repository-guide.md#static-accessibility)
to all TSX stories, recipes, CSS-only renderers, foundations, decorators and
preview configuration. This complements the rendered keyboard/axe and visual
checks; MDX and remote composed catalogs are outside the static gate. Leave
repository lint to CI; configuration regression fixtures can run independently
without a build.

The private Storybook workspace uses `*` ranges for `@wintermuted/ui-react`, `@wintermuted/ui-react-select`, and
`@wintermuted/ui-theme` so npm links the current workspace packages after every
release. Do not pin these dependencies to published versions: Storybook is excluded
from Nx Release, so those pins can become stale and install older nested copies.

## Development

Install dependencies from the repository root with `npm ci`, then run:

```sh
npm run storybook:serve
```

Open `http://127.0.0.1:6006`. The port is fixed and Storybook does not open a browser automatically. Stop the server before starting a second instance. The existing showcase continues independently on port 4174.

Use the theme toolbar to select light or dark. This applies the existing theme runtime to the preview document, including native dialogs and select menus, without reading or changing saved consumer theme preferences. It does not theme the Storybook manager. ThemeProvider and ThemeSelect examples use a story-specific `wintermuted:storybook:` storage key and mirror their selected appearance in the toolbar.

## Other project catalogs

Storybook composition adds independently hosted project catalogs to the sidebar:
Game of Life, Icon Builder and Overworld. `.storybook/main.ts` composes each app
in the showcase's `packages/showcase/src/apps.json` that lists a `storybook`
directory, from that directory under the app's URL. The showcase's project links
read the same file, so an app's URL changes in one place when it moves.

References use stable production URLs, not temporary PR previews. All three
production catalogs are published. Inventory is not included because its
production Pages site does not yet serve a Storybook catalog.

Remote stories remain owned, built, and styled by their source projects. The local
theme toolbar and decorators do not apply to them. An unavailable remote catalog
does not prevent local component development.

A composed catalog on another origin needs its host to allow the story index to be
fetched and the preview to be framed. GitHub Pages sends
`Access-Control-Allow-Origin: *` and no framing limits, so it needs no setup. Any
other host must send:

- `Access-Control-Allow-Origin: *`, or this Storybook's origin, on the catalog's
  `index.json`, `metadata.json` and, if it serves one, `stories.json`, and on any
  redirect from them. The build marks a reference as checked when its
  `iframe.html` returns 200, and the browser then fetches these files without
  credentials.
- If the build can't reach `iframe.html`, the browser fetches them with
  credentials, which needs `Access-Control-Allow-Origin` set to this Storybook's
  exact origin, `Access-Control-Allow-Credentials: true` and `Vary: Origin`.
- No `X-Frame-Options: DENY` or `SAMEORIGIN`, and no
  `Content-Security-Policy: frame-ancestors` that excludes this Storybook, on
  `iframe.html`.

## Foundations documentation

The **Foundations** sidebar group contains standalone Docs pages for Semantic
colors, Typography, Spacing, Density and Token usage. Stable links use
`?path=/docs/foundations-semantic-colors--docs`, `foundations-typography--docs`,
`foundations-spacing--docs`, `foundations-density--docs` and
`foundations-token-usage--docs` (with the same `?path=/docs/` prefix).
Existing component IDs, sidebar sections and composed catalogs are unchanged.

Pages under `src/foundations/*.mdx` use native addon-docs blocks. Token tables
read `tokens.css?raw` from the public theme export, including dark overrides and
real density declarations; typography/source blocks read canonical `base.css`.
They do not maintain a second value catalog. Colors show both source palettes
regardless of toolbar selection; fixed light/dark typography iframes isolate
native document rules from Docs styles. Inline density examples follow the
toolbar and reuse existing Table stories. Documentation-only typography stories
are hidden from the development sidebar with `!dev` and disable Autodocs;
they remain available to their Docs Canvases. These stories live under
`src/foundations`, outside the public-component catalog's `src/stories` scan.

The [showcase theme playground](../showcase/README.md#theme-playground) is linked,
not copied. Runtime links use `../showcase/theme-playground.html`, preserving
the matching production or PR-preview tree. Run the focused source checks with
`node --test tests/storybook-foundations.test.js`; browser rendering and MDX
integration are also checked by the existing CI Storybook build.

## Component coverage

**Integrations / Optional React runtimes** demonstrates separately installed
LucideIcon, PrismCodeBlock and MermaidDiagram, shared with the showcase.
Its keyboard/axe case covers edits, visible diagram errors and recovery in both
themes. The bundled ESM transport is exercised by isolated CI consumer checks;
workspace `/bundled` resolution deliberately uses the same canonical source.

All public React components are represented in the component groups below. Card's six primitives share one Docs page and named slot examples; ListGroup and ListItem are documented together. The ThemeProvider example also demonstrates the `useTheme` hook.

The sidebar organizes component pages into Actions, Forms, Layout, Navigation, Data display, Feedback, Overlays, and Theming. Components are alphabetical within each section. Explicit component IDs preserve existing story and Docs links when sidebar titles change.

| Component                                                   | Examples and interactions                                                                                                                               |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                                                      | Variants, small size, disabled state, and click actions                                                                                                 |
| RefreshAction                                               | Supplied idle/retry/loading content, loading precedence, and caller disabling                                                                           |
| LoadStatus                                                  | Idle, loading, warning, aggregate retry, recovery, and caller-positioned help                                                                           |
| ActionDisclosure                                            | Keyboard disclosure, retained field state, and separate text/icon actions                                                                               |
| Accordion                                                   | Native disclosure and initially expanded content                                                                                                        |
| Alert, Badge                                                | Semantic tones, status, warning, and error content                                                                                                      |
| Card, CardHeader, CardBody, CardTitle, CardText, CardFooter | Complete composition and individual slot examples                                                                                                       |
| CodePreview                                                 | Padded preview and flush source slots, interactive preview state and caller-owned code updates                                                          |
| ListGroup, ListItem                                         | Native and ordered lists, plus an item with status                                                                                                      |
| Nav                                                         | Active-section links without leaving Storybook                                                                                                          |
| Pagination                                                  | Controlled first/middle/last/one/zero/disabled/huge-count windows, RTL, compact/comfortable density and narrow Canvas                                   |
| Input                                                       | Labeled native input with synchronized value controls                                                                                                   |
| Textarea                                                    | Multiline editing, disabled and invalid states with FieldGroup                                                                                          |
| Checkbox                                                    | Controlled native checked state and uncontrolled form reset                                                                                             |
| RadioGroup                                                  | Native options, group-label associations, disabled and invalid states                                                                                   |
| Switch                                                      | Controlled native switch and FieldGroup validation                                                                                                      |
| Slider                                                      | Controlled range/readout, RTL progress fill and keys, forced-colors focus, and uncontrolled native reset                                                |
| Select                                                      | Controlled native selection, disabled control, and unavailable option                                                                                   |
| FieldGroup                                                  | Associated label, hint, validation error, and disabled input                                                                                            |
| Spinner, ProgressBar                                        | Accessible loading announcement, empty and completed progress                                                                                           |
| Skeleton                                                    | Explicit rectangle/circle sizing, decorative semantics, animated and static placeholders; reduced motion keeps the static footprint                     |
| Table, SortableTableHeader                                  | Semantic table, empty state, and working row sorting                                                                                                    |
| Tabs                                                        | Controlled selection, keyboard navigation, disabled item, inherited RTL and nested LTR override                                                         |
| Menu, Tooltip                                               | Keyboard navigation, dismissal, focus, and placement                                                                                                    |
| Popover                                                     | Contextual form, custom Button trigger, nested dismissal and native Dialog containment                                                                  |
| Dialog                                                      | Native modal with an opening trigger, nested modal reopening, close/Escape handling, and focus restoration                                              |
| Drawer                                                      | Native Dialog composition, logical start/end including RTL, long scrolling body, controlled reopening, nested modal dismissal and keyboard/axe coverage |
| MultiSelect                                                 | Labeled typed options, selection, disabled state, grouped options, and the no-match, no-options and loading menus via the standalone select package     |
| ToggleGroup                                                 | Segmented, outline, vertical, swatch, disabled states and inherited RTL                                                                                 |
| FacetFilter                                                 | Selection, reset, hidden/disabled options, and unavailable state                                                                                        |
| StatCard, RankedBarList                                     | Compact metrics, zero values, ranked sample data, and empty state                                                                                       |
| Toast                                                       | Dismissal, reopening, hidden state, and optional action                                                                                                 |
| ColorPicker                                                 | Presets, custom hex validation, placement, and disabled editing                                                                                         |
| NumberStepper                                               | Fractional stepping, disabled state, and range boundaries                                                                                               |
| LanguageSelector                                            | Native/dropup selection, empty options, and unavailable state                                                                                           |
| ThemeProvider, ThemeSelect                                  | Real context, appearance selection, and isolated persistence                                                                                            |

Use Canvas for isolated development, Docs for generated component documentation, Controls to edit props, and Actions to inspect callbacks. Dialog, Toast, and theme-context examples use iframes in Docs to isolate modal/fixed content and document-wide theme effects.

**Recipes / Composition** adds complete settings forms, searchable document
lists, paginated lists, sortable invoice tables, and destructive confirmations.
It imports shared showcase modules using public components, not copies.
Paginated lists demonstrate application-owned count resets and zero-result recovery. Empty-list/table and
save/delete-failure stories expose recovery states. Demo state is application-owned
and resets on remount; no network or persistent storage is used. See
[`docs/recipes.md`](../../docs/recipes.md) for complete sources and integration limits.
Recipe stories live in `src/recipes`, separate from `src/stories`' one-public-
component-per-file catalog contract. They use stable `recipes-*` IDs and are
registered explicitly in `.storybook/main.ts`; do not relax component coverage
guards to treat private compositions as public exports. Build/typecheck inputs
include the shared recipe modules.

**Templates / Page and app layouts** imports the showcase's seven additional
components directly: editorial, project, collection, dashboard, workbench,
map/results and documentation. These use the same application CSS as their
standalone HTML counterparts, including the shared page frame. The theme toolbar
applies to every layout; local controls run without services. They are recipes,
not new public components. Source/interaction coverage lives in
`browser-tests/template-collection.test.js`; complete copyable dependencies live
in the showcase gallery and generated page-template guide.

**Templates / Landing page** imports the showcase's `LandingPage.tsx` and shared
`landing.css`, rather than maintaining a second implementation. Stable Canvas
IDs start with `templates-landing-page`: **BottomAligned**, **StickyFooter**
(expanded notes), and **WithoutHeader**. Use fullscreen Canvas for viewport
behavior and the theme toolbar for appearance. The matching HTML source and
standalone HTML/React previews are documented in
[`docs/page-templates.md`](../../docs/page-templates.md). These are application
compositions, not new public components. Shared template modules participate in
the Storybook build/typecheck cache inputs alongside recipe modules.

The Accessibility panel supports manual inspection. The [automated checks](#automated-interaction-and-accessibility-checks) below gate representative local stories in CI; existing unit, native browser, packed-consumer, and [visual regression](#visual-regression-checks) tests remain complementary coverage. Paid visual regression services remain deferred.

## CSS-only examples

The separate **Integrations / Runtime adapters** stories demonstrate the public
framework-neutral Lucide, Prism, and Mermaid packages. These use explicit npm
initialization and production adapter CSS, not showcase globals or production
React wrappers. Examples live under `src/integrations`, outside the public React
component catalog. The caller observes toolbar theme changes and requests diagram
rerenders. The Diagrams story labels its edge, and the interaction checks scan it
with axe in both themes, because Mermaid draws edge labels as HTML paragraphs on
its own label background. Standalone script-tag usage is documented in each adapter README and
the matching showcase pages.

The **CSS-only** group documents existing theme surfaces without public React
counterparts: **Tags** (neutral/accent metadata and a native linked reference),
**Empty state** (first use and no-results recovery), and **Code block** (plain
code, language header, multiline content, and clipboard feedback). Stable Canvas
IDs begin with `css-tags`, `css-empty-state`, and `css-code-block`.
These complement the existing [tags](../showcase/src/pages/inputs/tags.html),
[feedback](../showcase/src/pages/feedback/feedback.html), and
[code block](../showcase/src/pages/data/code-block.html) showcase examples.

Typed CSF lives in `src/css-only`, explicitly registered in `.storybook/main.ts`.
Keep it outside `src/stories`' strict public React component inventory. JSX is
only Storybook's renderer for semantic HTML; do not add production wrappers,
copy React components, or change theme exports. The shared preview imports
`@wintermuted/ui-theme/index.css`, so examples use actual production selectors
and follow the light/dark toolbar without additional providers or palettes.
Existing sidebar groups, Foundations, IDs, and composed catalogs are unchanged.

CSS supplies presentation only. Native links navigate to the matching sibling
showcase (run showcase separately on port 4174 during local development).
The empty-state demo owns a local search/reset and result-count announcement;
the code example owns asynchronous clipboard handling, explicit failure/manual
copy guidance, and retry. CSS itself provides neither behavior, and these demos
do not load `showcase.js`, Prism, or saved consumer preferences.
During copying, the button keeps focus and exposes `aria-disabled`/`aria-busy`;
its accessible name changes from **Copy code** to **Copying code** to include
the visible label. The gate scans pending, copied, failed, retried and
clipboard-unavailable feedback, plus no-results and recovered-list states.

Run `node --test tests/storybook-css.test.js` for rendered semantic HTML,
canonical selectors/imports and dedicated-registration checks.
`packages/storybook/tests/css-only.test.mjs` checks resolved production CSS,
native keyboard recovery/link semantics, clipboard success/failure/retry and
automated accessibility in both themes. It runs with `npm run test:storybook`
against CI-built output or `STORYBOOK_TEST_URL`, never building locally.

Table's density stories demonstrate default, compact desktop, comfortable
touch-oriented spacing, and nested preset/reset scopes using canonical controls
and menus. They preserve typography, explicit small sizes, and focus indicators.

## Responsive scenarios

The viewport toolbar offers **Narrow (390 x 844)** and **Wide (1280 x 900)**,
matching the reviewed visual suite, plus **FilterPanel at 48rem (768 x 900)**
and **FilterPanel above 48rem (769 x 900)**. The last pair brackets the
inclusive `width <= 48rem` query at the default 16px browser font size.
Viewport emulation changes CSS dimensions, not touch input or device hardware.

FilterPanel has `Narrow`, `Wide`, `AtBreakpoint` and `AboveBreakpoint` stories;
PageHeader has `Narrow` and `Wide` stories with the same long title and action.
Open these in **Canvas**: story-level viewport globals pin the size and
orientation, while theme switching and component Controls remain available.
Hide the addon panel if it constrains the selected Canvas height.
Use Playground and the viewport toolbar for free resizing or rotation.
Existing Playground and Docs IDs are unchanged; inline Docs examples are not
the fixed-size responsive canvases.

`src/viewports.ts` owns the named presets. Reuse their keys in typed CSF
`globals: { viewport: { value: "narrow", isRotated: false } }`; do not constrain
the component's width with a wrapper to simulate a viewport media query.
`tests/responsive.test.mjs` checks the real manager-applied Canvas dimensions,
FilterPanel disclosure/inline behavior on both sides of the breakpoint,
retained values and focus on dismissal, and PageHeader overflow in both themes.
It runs with `npm run test:storybook` using the same CI output or
`STORYBOOK_TEST_URL` override as the interaction checks, without building.
The screenshot gate also covers the Narrow collapsed/open and Wide inline
FilterPanel states. The 768/769px breakpoint assertions remain behavioral
coverage, not extra screenshot projects. Changes to the screenshot matrix
require the explicit pinned-container baseline review described below.

## Loading continuity recipe

`Recipes/Loading continuity` has stable `recipes-loading-continuity--initial-load`
and `recipes-loading-continuity--background-refresh` IDs. Both render the same
private showcase example through canonical public components. Complete/fail demo
requests manually; refresh/retry keep the last successful snapshot and editable
note mounted. Skeleton is initial-load-only; LoadStatus is the sole request live
region, and RefreshAction owns retry. Requests, cancellation, race handling,
timers and snapshot policy remain application-owned. No whole-content busy region
or second announcement is added. Native checks run with
`node --test browser-tests/loading-continuity.test.js` without a local build.
The existing Storybook interaction gate also exercises both real recipe stories
and Skeleton's motion preference in light/dark themes, including keyboard retry
and retained draft values.

## Adding stories

**Recipes / Content stress** supplies long illustrative copy, a measured 200%
rem-based text enlargement fixture, and a bounded 200-record document library.
It reuses Composition / EmptyList. **Narrow container / long records and actions**,
**Dense layout / compact reconciliation**, and **Nested overlays / modal, note
and checklist** share the showcase's 12-record review workspace. They exercise
search/empty/reset, keyboard table scrolling and sorting, compact spacing without
text reduction, retained drafts, modal focus containment and nested Popover
dismissal/focus return. The combined overlay case runs at an actual 320px viewport;
the separate container case measures 320px inside a wide Canvas.
See the [content-stress guide](content-stress.md)
for exact 320px reflow conditions, browser assertions, count-contrast regression,
axe manual-review findings, and the distinction from real page/text-only zoom.
The checks run with `npm run test:storybook`; existing IDs and visual matrices
remain unchanged.

Add a typed `*.stories.tsx` file under `src/stories` with a `Components/<section>/<Component>` title and stable `components-<component>` ID. Reuse an existing sidebar section when it fits. Import components from `@wintermuted/ui-react`, MultiSelect from `@wintermuted/ui-react-select`, and theme helpers from `@wintermuted/ui-react/theme`.

Use typed CSF metadata (`satisfies Meta<...>`) and `StoryObj`, supply accessible labels, and add explicit controls for props that docgen cannot infer from primitive wrappers or generic components. Use `useArgs` from `storybook/preview-api` in rendered examples when interaction must update Controls, and `fn` from `storybook/test` for observable callbacks. Theme CSS and preview spacing are shared centrally; keep production styling in the theme package.

Modal overlays use the shared `withOpenState` decorator instead of calling `useArgs` for `open`. Their render functions read `[open, setOpen]` from `useOpenState()`, which changes React state at once and still records each change in the `open` arg, so Controls stay in sync. See [Replayable CSF interaction pilot](#replayable-csf-interaction-pilot) for why.

Use the shared `withThemeProvider` decorator only for context-dependent theme examples and keep those examples iframe-isolated in Docs. Other components remain provider-free and follow the toolbar directly.

Storybook tooling is pinned to 10.6.7; keep core, framework, and addons aligned. Do not initialize with an unpinned `latest` command, which may select a prerelease.

## CI and static output

The existing React package compatibility workflow builds and typechecks Storybook in its React 18/19 matrix through Nx. Only the React 19 lane uploads the `storybook-static` artifact. Download and extract that artifact, then serve the extracted directory with a static HTTP server; opening its HTML directly from disk is not supported.

Story/configuration source is checked in strict mode with TypeScript 7. Only this private tooling project's declaration-file checking is skipped: Storybook 10's transitive docgen declarations require the removed TypeScript compiler API, and its React/Vitest declarations also fail independent library checks. Docgen uses `react-docgen`, not the TypeScript compiler plugin. The published React library retains its existing full declaration checks.

CI uses the root convenience command or the equivalent Nx target:

```sh
npm run storybook:build
```

Output is written to `dist/packages/storybook`. Leave builds, lint, and typechecks to CI. Storybook is private, excluded from Nx Release, and is not published to npm or attached to package releases.

## Automated interaction and accessibility checks

The React compatibility workflow runs `npm run test:storybook` against its existing static Storybook output in both React 18 and 19 lanes. The command starts an ephemeral loopback static preview, launches headless Chromium using the repository's existing Playwright dependency, and closes both afterward. Missing output, missing stories, runtime errors, failed assertions, and axe violations fail the gate; it never builds or silently skips checks.

`tests/interactions.test.mjs` navigates directly to stable local Canvas IDs and reuses their real CSF renders, `useArgs` controlled state, canonical components, and production theme CSS. Each case runs in a fresh browser context in both light and dark themes. Every case and theme is its own test with a 25-second limit, and the suite has no overall deadline, so adding cases can't make later ones run out of time on a slower runner. Coverage includes Tabs selection and disabled-item skipping, Menu keyboard navigation and focus restoration, default/custom Dialog labeling and modal focus containment, Drawer Controls and reset changes winning over a pending open, FieldGroup label/hint/error associations, MultiSelect keyboard selection/removal with retained controlled values, and MultiSelect grouped, no-match, no-options and loading menus, where only a menu with options is a list box and the adapter's status announces the no-options and loading messages that react-select's live region skips. Open overlays and changed states are scanned as well as initial states.

The nested Dialog story is exercised through opening/reopening the child,
Tab/Shift+Tab containment, Escape returning to its inner opener, and a second
Escape returning to the outer opener. Its render reads the workspace's open
state from `withOpenState` and keeps the child's state in React `useState`.
A render that calls `useArgs` must use Storybook's `useState` instead: a React
state update re-renders it outside Storybook's render pass, where preview hooks
throw. This is story wiring, not a public Dialog change.

Recipe cases also cover settings validation/save/discard, mobile combined filters
and removable zero counts, numeric sorting, destructive cancellation/focus return,
surviving result focus, persistence failures, and empty states. Scans wait for finite
CSS transitions to settle so re-enabled controls are checked at their steady-state
opacity; infinite animations do not block the scanner.

RTL and nested LTR Tabs stories also run direction-aware controlled keyboard checks
in each theme, followed by forced-colors emulation assertions for selected underline
and focus. Emulation does not replace manual Windows contrast-theme checks.

### Every-story axe scan

`tests/every-story.test.mjs` is the Storybook layer of the
[accessibility standard](../../docs/repository-guide.md#accessibility). It reads
every `story` entry from the built `index.json`, opens each one in a fresh
browser context in light and dark themes, waits until Storybook reports the
render, play function and addon checks finished, and scans its rendered state
with the shared policy. A story that pins its own `theme` global is scanned in
that theme. A new story is covered without adding a case; a violation, render
error or missing index fails the gate. The a11y addon's `test` parameter is not
used for enforcement. The cases below add the keyboard-driven and changed states
that a rendered-state scan cannot reach.

### Expanded axe coverage

`tests/accessibility-cases.mjs` adds **24 canonical Canvas IDs (48 executions
across light/dark)** to the existing interaction matrix. It does not replace
any prior keyboard, recipe, CSF replay, responsive, cross-browser or visual check:

| Stable Canvas ID                                                                                                               | Additional scanned states                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `components-pagination--first`, `--last`, `--one-page`, `--disabled`, `--huge-count`, `--comfortable`, `--rtl`, `--playground` | Eight controlled states covering native boundaries, bounded windows, focused updates, narrow compact RTL and both appearances |
| `recipes-composition--paginated-document-list`                                                                                 | Last-page keyboard activation, empty results, filtering reset and surviving search focus                                      |
| `integrations-react-runtimes--editable`                                                                                        | Code edits, readable diagram errors and recovery                                                                              |
| `components-codepreview--highlighted`                                                                                          | Prism code that scrolls at a 320 px viewport, reached with Tab, outlined and scrolled with the arrow keys                     |
| `components-button--playground`                                                                                                | Focused primary button and settled pointer hover, with actual foreground/background diagnostics                               |
| `components-popover--contextual-form`                                                                                          | Closed trigger, open edited form, saved result, reopened saved value with Escape focus return                                 |
| `components-popover--nested`                                                                                                   | Outer open, both popovers open with edited note, surviving outer after inner Escape                                           |
| `components-popover--inside-dialog`                                                                                            | Native modal before opening its popover, edited popover inside modal, surviving modal after inner Escape                      |
| `components-tooltip--playground`                                                                                               | Keyboard-visible associated description, dismissed tooltip with focus retained                                                |
| `components-colorpicker--playground`                                                                                           | Open picker, invalid hex with associated error, committed custom color, selected preset                                       |
| `components-toast--with-action`                                                                                                | Visible notification with focused action, dismissed notification, reopened notification                                       |
| `components-actiondisclosure--with-icon-action`                                                                                | Collapsed sibling icon action, expanded edited field, collapsed draft, reopened retained draft                                |
| `components-numberstepper--at-maximum`                                                                                         | Disabled upper-bound action, stepped value with action re-enabled                                                             |
| `components-textarea--invalid`                                                                                                 | Focused read-only invalid field with hint/error associations                                                                  |
| `components-loadstatus--recovering`                                                                                            | Retained error and disabled retry, without a duplicate loading announcement                                                   |
| `components-loadstatus--with-help`                                                                                             | Warning/help action, keyboard-visible help tooltip                                                                            |

The reopened contextual form also verifies its saved value and native Escape
focus return. Native ColorPicker `summary` is selected by its accessible-label attribute
because not every browser accessibility tree exposes it as a button. Other
controls use accessible role/name waits and actual browser input, not synthesized
DOM events. Every selected ID must exist as a local story in `index.json`.

All five axe suites (`every-story`, `interactions`, `css-only`, `content-stress`, `composition-stress`) share
`tests/accessibility.mjs`. It installs **one independent axe instance per preview
document**, reuses it for settled-state scans, and restores the addon's instance
without modifying its manual settings. Scans target `#storybook-root`, including
the canonical overlays within it, never the manager or composed remote catalogs.
The pinned **axe-core 4.14.1** policy selects `wcag2a`, `wcag2aa`, `wcag21a`,
`wcag21aa`, and `wcag22aa`, retaining contrast. Installed metadata has no
`wcag22a` rules; adding that unsupported tag would not add A-level checks.
The actual additional WCAG 2.2 AA rule is **`target-size` (2.5.8)**, which checks
24px targets or qualifying spacing/exceptions. It is disabled by default in this
axe version and is **explicitly enabled**, not merely selected by tag.
Metadata checks fail if that rule/tag or existing contrast enforcement disappears.
No blanket disables or size/contrast tolerance changes are used.
The reopened Popover scan exposed a canonical dark primary-button hover defect:
fixed-white mixing produced `#7aa0e8` text on `#63697d` (2.08:1).
`button.css` now mixes toward `--wm-color-bg`, preserving default light hover
and both selector aliases. The direct Button case guards settled normal/hover
contrast in each theme. No screenshot baseline was regenerated or approved;
any hover-state visual differences still require the pinned-container review.

Violations and scanner/runtime errors fail the gate. Diagnostics include the
story URL/theme, state, rule ID, selectors, help URL and check messages/related
targets. Incompletes remain explicitly **manual review (not a pass)** in CI logs;
they do not become false violations or certification. For example, open mobile
filters can obstruct underlying list text and leave contrast incomplete, and
react-select can leave placeholder contrast incomplete. Those selectors need
manual review even when the automated violation count is zero.
`tests/storybook-accessibility.test.js` guards metadata, opt-in enforcement and
diagnostics; `tests/accessibility.test.mjs` proves real undersized adjacent
targets fail, corrected targets pass, the addon instance is preserved and scan
exceptions propagate. Neither probe disables rules in real stories.

This is bounded automated regression coverage, **not comprehensive WCAG 2.2
certification**. States of other stories reached only through interaction,
screen-reader speech, actual Windows contrast
themes, usability, zoom and criteria without applicable axe rules still require
manual review, including focus obscuration, dragging alternatives, redundant
entry and accessible authentication. Existing native focus/keyboard, RTL,
reflow, reduced-motion, cross-browser and screenshot gates remain complementary.

For permitted local behavioral verification, start the development server using the command above, then in a separate PowerShell terminal run:

```powershell
$env:STORYBOOK_TEST_URL = "http://127.0.0.1:6006/"; npm run test:storybook
```

The override must include the Storybook base path and trailing slash. Without it, the command requires CI-built output under `dist/packages/storybook`; do not build locally just to run these checks. Chromium must already be installed (otherwise run `npx playwright install chromium`). No browser window opens and no saved consumer preferences are touched.

To extend coverage, add a case to the existing `checks` array or its additive
`accessibilityChecks` module with an existing stable story ID, and update the
coverage table. Wait for an accessible role/name, enter through real keyboard
events, assert focus and observable controlled outcomes, and call the shared
`accessible` helper in relevant initial/open/changed states. Keep each case
independent and use the shared light/dark loop. Do not copy component examples
into test fixtures, substitute DOM event dispatch for native keyboard behavior,
blanket-disable axe rules, or rename IDs. Add a story only when the documented
scenario is genuinely missing. Recheck installed rule metadata and opt-in
defaults when upgrading axe; a selected tag alone does not prove enforcement.

Controlled `useArgs` updates settle asynchronously. Wait for the story's rendered
readout before asserting its input value and progress; a keypress completing does
not guarantee that the controlled render has committed.

### Replayable CSF interaction pilot

Two dedicated Canvas stories expose named `play` steps and awaited assertions in
the **Interactions** panel, which is built into Storybook 10.6.7:

| Story                                                                    | Replayable scenario                                                                                                                                     |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tabs / ControlledInteraction (`components-tabs--controlled-interaction`) | Select Settings, assert its panel and callback, skip disabled Billing with ArrowRight, and restore Overview and focus                                   |
| Dialog / OpenAndClose (`components-dialog--open-and-close`)              | Open the native modal, assert `:modal` and close-button focus, close through the controlled callback, verify trigger focus, then reopen and close again |

Open Interactions before using **Rerun**; avoid moving focus or changing Controls
while the play is running. Each story restores its initial controlled state.
The existing Playground and snapshot story IDs retain their manual behavior.
No addon, Vitest runner, component copy, or visual baseline change is needed.

These stories deliberately reuse their existing render functions: Tabs calls
`useArgs`, and Dialog reads its open state from `withOpenState`.
Ordinary plays allow arg-driven rerenders; do **not** destructure `mount` here:
Storybook remounts mount-driven plays when args change. Its default mock-restoring
loader also runs on arg rerenders, which erased callback history in the pilot's
initial compatibility check. Only these two stories set `test.restoreMocks: false`,
use dedicated `fn` callbacks, and clear those spies at each play start. This keeps
callback assertions meaningful on initial execution and replay without changing
other stories' mock policy or controlled-state contracts. Wait for observable DOM
updates rather than assuming the play context's `args` is a live value snapshot.

Tabs' render forwards every selection callback but updates Controls only when
the value changes. Clicking the already-selected Overview tab must not schedule
a no-op `useArgs` rerender: Storybook can queue the next Settings update behind
that render's accessibility `afterEach` hook. On Windows this caused the exact
Settings selection assertion to fail before its queued render committed.
The gate checks the changed-value sequence on initial play and replay, while
the play still asserts the unchanged Overview callback, selection, panel,
disabled-item skipping and focus. No timeout, retry or focus tolerance is added.

Dialog and Drawer plays open and close the same modal twice, so their later
changes can meet that queue: closing through `updateArgs` alone
left the modal open until the queued render committed, which could outlast the
play's one-second `waitFor` on a slower runner. The `withOpenState` decorator
keeps `open` in React state, so the modal opens and closes at once, and it still
calls `updateArgs` for every change, so Controls and the gate's arg sequence are
unchanged. It also applies every `open` update and reset from the story's channel
as Storybook receives it, so Controls and **Reset controls** win over a change the
story made while Storybook was still rendering: Storybook then renders only the
latest args. Until a render reads the latest change back, the decorator ignores
renders that read args from before it, so a queued render can't briefly reopen or
close the modal. The Drawer Playground interaction case checks both orderings
against Storybook's own queue, using the same pinned internals as the gate below.
Every render still runs its accessibility check; no timeout, retry or axe
exclusion is added.

The existing `test:storybook` gate runs both plays and a forced-remount replay in
light/dark, observes controlled arg updates, and scans their completed states.
It subscribes before render to Storybook's channel, requires the `played` phase
before accepting successful completion, and rejects caught play exceptions,
unhandled errors, and failed reporting. An intermediate `useArgs` render finishing
is **not** proof that the play completed. A bounded intentional failure probe
verifies caught errors fail this observer, restores the original play, and checks
successful replay afterward. These channel/runtime integration points are tied
to the pinned Storybook version and must be rechecked on upgrade.

Windows static-output verification has also intermittently failed FilterPanel's
retained-search assertion in dark inline layouts and PageHeader's immediate
action-focus assertion in dark responsive canvases. These failures reproduced
against the CI artifact for main revision
`05d072ff27ecb14222f757b7dfb6baba80647554`, but the same unchanged responsive
assertions passed on the source preview and a separate bounded static run.
Their cause remains unclassified; neither a component defect nor a platform
timing explanation has been established. Keep the exact assertions active and
retain failing evidence rather than treating a passing rerun as resolution.

Play's `userEvent` keyboard simulation does not trigger native dialog Escape
cancellation; this was checked against the real modal. The existing Playwright
cases still use browser-native Escape, Tab/Shift+Tab containment, disabled-item
navigation, and axe scans of open overlays. The pilot complements those checks,
not replaces them or duplicates the full keyboard suite.

## Visual regression checks

`npm run test:visual` compares **138 Chromium viewport screenshots** of canonical
local Canvas states in light/dark themes at 390 x 844 and 1280 x 900.
The original 32 screenshots remain unchanged:
Button Playground and Disabled, Table Playground, Tabs Playground, FieldGroup
ValidationError, Menu Playground opened with ArrowDown, Dialog Playground opened
with Enter, and MultiSelect Playground with its options open. This is bounded
representative coverage, not a snapshot of every component or composed catalog.
Whole-viewport capture includes portaled menus and the native dialog/backdrop.

The additional 54 screenshots use existing current-main stories and real
observable states, rather than a blanket catalog snapshot:

| Stable Canvas ID                                                                                          | Captured state                                                     | Viewports    | PNGs (both themes) |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------ | ------------------ |
| `components-table--default-density`, `--compact-density`, `--comfortable-density` (same component prefix) | Preset controls/table with nested comfortable/default reset scopes | Narrow, wide | 12                 |
| `components-textarea--invalid`                                                                            | Read-only invalid notes and visible error                          | Narrow, wide | 4                  |
| `components-checkbox--playground`                                                                         | Checked with Space; focused                                        | Narrow, wide | 4                  |
| `components-radio-group--playground`                                                                      | SMS selected with ArrowRight, skipping disabled Fax; focused       | Narrow, wide | 4                  |
| `components-switch--disabled`                                                                             | Checked, disabled switch                                           | Narrow, wide | 4                  |
| `components-slider--playground`                                                                           | 30% after ArrowRight; updated readout and focus                    | Narrow, wide | 4                  |
| `components-filterpanel--narrow`                                                                          | Collapsed search and expanded refinement fields/scrim              | Narrow only  | 4                  |
| `components-filterpanel--wide`                                                                            | Inline fields without toggle/scrim                                 | Wide only    | 2                  |
| `recipes-composition--settings`                                                                           | Pristine populated form, disabled save/discard                     | Narrow, wide | 4                  |
| `recipes-composition--searchable-list`                                                                    | Search for `reference`, two matching documents                     | Narrow, wide | 4                  |
| `recipes-composition--sortable-table`                                                                     | Numeric total descending, sorted rows and active header            | Narrow, wide | 4                  |
| `recipes-composition--destructive-confirmation-flow`                                                      | Native confirmation open, Keep list focused                        | Narrow, wide | 4                  |

Fixed responsive stories run only at their documented size (six other
project/case combinations are explicitly skipped). The free-size controls,
density presets and recipes run in all four projects. Recipe recovery/empty
states, FilterPanel breakpoint/dismissal behavior, axe, and replayable CSF plays
remain independent behavioral gates. Screenshots do not replace those checks.
SearchableList's wide captures include FacetFilter count badges. Main already
contains the count-contrast correction from #81; its implementation is preserved.
Any resulting wide-recipe differences require intentional image review rather
than blanket baseline regeneration.

Integrated review of source `115177c6a237a0dc9eeb81060cdd3e8ee8cebef9` used
[comparison run 46323052172](https://github.com/wintermuted/wintermuted-ui/actions/runs/46323052172).
It passed 133 comparisons and exposed only the light-wide SearchableList image:
96 changed pixels, all within count glyphs at `(1223, 93)` to `(1229, 170)`,
with one pixel exceeding the existing threshold. The expected, actual and diff
images and enlarged count crops were inspected against #81's canonical
muted-to-secondary foreground change. Only that actual pinned-container image
was adopted; no generation command, tolerance change or broad replacement was
used. The other 133 PNGs, including all original 32, remained byte-identical.
This records implementing-agent inspection, not independent human approval.

The subsequent main integration retained #83's individually reviewed wide
recipe baseline updates after the count-contrast correction merged in #81, from
individually reviewed and updated from
[candidate run 46329530663](https://github.com/wintermuted/wintermuted-ui/actions/runs/46329530663),
source `1a46513c2dc472127c31971a1e5d857e3257eb3b`. Pixel changes were confined
to the three count numerals in each theme; all other 84 PNGs were byte-identical.
The pinned-container generation and immediate comparison passed all 86 captures
and all three failure probes. Zero-pixel comparison tolerance remains unchanged.
The light-wide image matched the integration's reviewed image; the dark-wide
image adopted main's reviewed count-glyph update. No other baseline changed.

The 54 additions were individually image-reviewed on 2026-11-29 from
[candidate run 46319405748](https://github.com/wintermuted/wintermuted-ui/actions/runs/46319405748),
source `1e4d5b9960891c00d8d71e4b3c90888c47000848`. Review checked density/reset
spacing, selected/disabled/error/focus states, responsive fields/scrims, populated
and filtered recipes, numeric sort order, and native confirmation/backdrops in
each theme and viewport. All original 32 PNGs were byte-identical; only the 54
reviewed additions were copied. Candidate generation and immediate comparison
both passed 86 captures, with all three expected-negative failure probes passing.
The additive environment cases in `visual/environment-cases.mjs` contribute
**48 more screenshots** across those same four projects: canonical RTL Tabs,
Slider and ToggleGroup with selected keyboard focus, each repeated under Chromium
`forced-colors: active`; rectangular and circular Skeletons with reduced motion
and no animation; and the open, input-focused Popover contextual form in ordinary,
document RTL and forced-colors environments, plus its lower-edge placement story.
The edge case asserts native top-layer visibility, viewport containment and
flipping above the trigger. RTL cases assert computed direction; forced-colors
cases assert the media query is active. Emulation does not change OS accessibility
settings or replace a real Windows contrast-theme/manual assistive-technology review.
Both source themes are retained under forced colors even when system-color output
looks alike. These environment PNGs remain independent of expanded forms,
density, responsive FilterPanel and recipe coverage.

Storybook's CSS build targets Chromium 120, Firefox 120 and Safari 17.4 or newer.
It was raised to preserve native `:dir()`, which older targets lower to language
guesses that broke `dir="rtl"` with English content (notably Slider fill). The
theme no longer uses `:dir()` ([ADR 0020](../../docs/adr/0020-follow-dir-in-theme-css.md)),
so the setting is kept only to avoid changing the reviewed visual baselines. The pinned
visual browser supports these selectors; this is a documentation build setting,
not a change to the published theme's plain CSS.

The original core/environment slice contained **80 PNGs**; with the 54 expanded
states, the integrated matrix contains **134 PNGs**. The 48 environment
baselines were generated in [candidate run 46320749330](https://github.com/wintermuted/wintermuted-ui/actions/runs/46320749330)
at source `c99e732c90dc026bef5d6d3f0c8f30d2a01f40cf`, including the cross-browser
Popover resize fix. The implementing agent inspected every added PNG: all 44
non-Slider candidates were byte-identical to the first inspected set, and the
four ordinary RTL Slider images were reinspected after correcting the CSS target.
All 32 pre-existing baselines remained byte-identical. Candidate generation,
immediate comparison and the three failure probes passed. This implementing-agent
review is **not independent human approval**; normal comparison without the
update input remains the acceptance gate for committed PNGs.

The `components-tooltip--scrolling-edge` case adds **4 PNGs**, for **138** in all:
the keyboard-focused tooltip open in the top layer, past the edge of the column
that scrolls, in each theme and viewport. The case also asserts that the tooltip
is `:popover-open` and inside the viewport. Its baselines came from
[candidate run 51897945250](https://github.com/wintermuted/wintermuted-ui/actions/runs/51897945250)
at source `2366f24f6d7e3b80ca8b5fe0d1224e7dd626bf57`, whose base predates #252.
The implementing agent inspected the 4 added PNGs. Of the other 134 candidates,
124 were byte-identical to that base's baselines, and the other 10 (FieldGroup
and FilterPanel placeholders) were byte-identical to main's after #252. Only the
4 additions were copied; this is not independent human approval.

The separate `visual` job in the React compatibility workflow downloads the
React 19 lane's existing `storybook-static` output. Keyboard and axe gates still
run in both React lanes; visual snapshots do not replace their assertions.
Comparison and updates use the same pinned
`mcr.microsoft.com/playwright:v1.65.1-noble` Linux container, Chromium, fonts,
the Node line in `.nvmrc`, lockfile, CSS-pixel scale, locale, UTC timezone, and single worker.
Playwright is pinned in this workspace to match that image; update both together
and review all resulting baselines when upgrading. Contexts are fresh, reduced
motion is requested, animations are disabled at capture, carets are hidden, and
fonts/images and accessible open-state controls must be ready. No component
content is masked. A per-pixel threshold of 0.2 allows small anti-aliasing
differences; **zero pixels above that threshold** are allowed.

Reviewed PNGs live in `visual/baselines/<theme>-<viewport>/` and are committed
with the source. Missing PNGs never auto-create during comparison. Missing
output, absent story IDs, runtime/asset errors, unavailable browsers, unstable
screenshots, and visual differences fail explicitly. Failure artifacts include
expected/actual/diff images (when a baseline exists), an HTML report, and traces,
retained for 14 days as `storybook-visual-results`. No accounts or paid service
are required beyond the repository's existing GitHub CI.

After successful comparison, `visual/verify-gate.mjs` runs three isolated failure
probes through the real runner: removes one baseline, substitutes its dark-theme
counterpart to require a PNG diff, and removes the built iframe to require an
output error. It restores all files in `finally` blocks and retains probe logs
and mismatch artifacts alongside the normal report. A failed probe fails CI;
these expected-negative checks do not change the reviewed baseline set.

### Explicit baseline review and update

1. Dispatch **React package compatibility** on the intended branch with
   `update_visual_baselines=true`. CI builds the source, generates candidates in
   the pinned container, and immediately reruns comparison against them. This
   update run is **not** approval of the changed appearance.
2. Download `visual-baseline-candidates-<full-source-SHA>` and
   `storybook-visual-results` from that run. Inspect every new/changed image
   against the intended theme, responsive layout, overlay, and error state;
   compare changed candidates with the committed images. Keep the source SHA
   with the review so an artifact from another revision is not accepted.
3. Copy the artifact's theme/viewport directories into `visual/baselines`,
   commit the reviewed PNGs, and rerun normal CI without the update input.
   Never accept snapshots just to make the gate green. Reviewers should treat
   baseline-only changes as UI changes too.

For reproducible local comparison **without building locally**, extract CI's
`storybook-static` artifact to `dist/packages/storybook`, then run from the
repository root in PowerShell:

```powershell
docker run --rm --ipc=host -e WM_VISUAL_ENV=playwright-1.65.1-noble -v "${PWD}:/work" -w /work mcr.microsoft.com/playwright:v1.65.1-noble /bin/sh -c "npm ci --no-audit --no-fund && npm run test:visual"
```

Use a disposable checkout for this command: `npm ci` replaces its dependencies
with Linux packages. To explicitly generate candidates there, replace the final
command with `npm run test:visual:update && npm run test:visual`, then inspect
the images before committing them. Windows/macOS host-generated baselines are
rejected; do not remove the environment guard. `STORYBOOK_TEST_URL` can point to
an existing dev server accessible **from the container**, with its base path
and trailing slash; it never starts a build. Headless browsers never touch the
user's browser window or saved preferences.

Extend `visual/stories.spec.mjs` with existing stable Canvas IDs and observable
ready-state assertions, not copied components. Add interaction setup for the
exact open/selected/error state before taking the screenshot. Generate and review every new/changed theme/viewport baseline in the same
environment; copy only reviewed additions or intentional changes, leaving
unchanged committed PNGs intact. A genuinely missing documented state belongs
in a typed Storybook story, not a test fixture. Only add IDs that exist on the
candidate source revision; CSS-only and content-stress stories retain separate
behavioral checks and are not included in this screenshot matrix.

## GitHub Pages publishing

The documentation Pages workflow builds Storybook and the showcase together after CI finishes on each push to `main`, and on relevant pull requests. Production Storybook is served at `https://wintermuted.github.io/wintermuted-ui/storybook/`; each PR receives `/wintermuted-ui/previews/pr-<number>/storybook/`. Existing showcase paths are unchanged. Public hosting does not change the workspace's private npm/release boundary.

Storybook's Vite assets use a relative base so the same output works at either depth. Use query-based Storybook links, such as `?path=/docs/components-button--docs` or `?path=/story/components-button--playground`; direct canvas links use `iframe.html?id=components-button--playground&viewMode=story`. No SPA rewrite or custom Pages 404 is needed.

`scripts/stage-pages.mjs` verifies the manager, iframe assets, and story index before copying both sites into one Pages tree. Production publishing preserves `previews/`; PR publishing replaces only that PR's tree. Preview comments are created or updated only after Pages succeeds and include links to both sites. Closing the PR removes its whole preview tree and redeploys the cleaned Pages artifact, leaving production and other PRs intact. Cleanup retries also republish when the PR directory is already absent, so a failed upload or deployment can be retried after the branch deletion succeeded. The deployment job and the cleanup workflow use `queue: max` in the shared `pages` concurrency group to retain pending cleanup runs, subject to GitHub's 100-pending-run limit.

The Pages settings must use GitHub Actions as the publishing source. To refresh production manually, dispatch `.github/workflows/deploy-showcase-pages.yml` from `main`. A downloaded `storybook-static` artifact remains useful for offline review via a local HTTP server; its creation alone does not confirm that Pages was deployed.
