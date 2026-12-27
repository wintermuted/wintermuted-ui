# Content stress and text enlargement

**Recipes / Content stress** adds bounded, reproducible fixtures using canonical
public components and the existing shared document-filter recipe. Existing
responsive component, RTL/nested-LTR, forced-colors, native-focus and reviewed
visual checks remain separate and unchanged.

## Conditions and assertions

All automated cases run in headless Chromium in light and dark themes, against
the actual Storybook render and production CSS.

| Canvas ID                                   | Exact condition                                                                                           | Browser assertions                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `recipes-content-stress--long-copy`         | Illustrative German text with `lang="de"`; 1280 x 900 and 320 x 900 CSS viewports, default 16px root font | Document and text/control bounds fit horizontally; no overflowing label, hint, paragraph, title or action; associated label/hint; native Tab, Space and Enter; multiline draft and checkbox state retained after local submission; focused save action scrolls into view                                                                           |
| `recipes-content-stress--enlarged-rem-text` | Same copy at 1280 x 900; preview root font changed from 16px to 32px                                      | Computed header, label, input, hint and submit text each increase exactly 2x within 1% rounding tolerance; no horizontal overflow; the same keyboard/edit/save path works; switching back within the same preview document restores 16px                                                                                                           |
| `recipes-content-stress--large-library`     | 200 deterministic records, 100 guides and 100 references; long spaced titles; 320 x 900 viewport          | All 200 list items render; selecting Guides yields 100; searching for Document 200 with Guides selected yields zero; clearing restores 200; searching without that filter yields exactly the final record; live result status, empty message, disabled zero-count category, enabled reference category, keyboard filtering and Escape focus return |
| `recipes-composition--empty-list`           | Existing shared empty-data story, no duplicate fixture; 320 x 900 viewport                                | Zero list items, empty message and category explanation, initially disabled clear action, search/clear keyboard recovery without fabricated results                                                                                                                                                                                                |
| `recipes-content-stress--narrow-container`  | Shared reconciliation workspace in a measured 320px container within a 1280 x 900 viewport                | Long names/actions fit the container; only the named table region scrolls horizontally; keyboard scrolling, search/empty/reset and numeric sorting work                                                                                                                                                                                            |
| `recipes-content-stress--dense-layout`      | Same 12-record workspace at 1280 x 900 with canonical compact density                                     | Computed cell padding decreases versus default while input/button font sizes remain identical; search, sorting and modal review work                                                                                                                                                                                                               |
| `recipes-content-stress--nested-overlays`   | Same narrow/compact workspace at a real 320 x 900 viewport                                                | Dialog -> note Popover -> checklist Popover; all top-layer boxes fit the viewport; native Tab containment in the modal, non-trapping Tab out of the checklist, innermost-first Escape, focus return, retained workspace/note/checklist drafts and local save                                                                                       |

## Shared composition workspace

The three new scenarios import
[`StressWorkspace.tsx`](../showcase/src/examples/recipes/StressWorkspace.tsx),
also mounted in the showcase's existing `recipes.html#stress` section.
It composes public Button, FieldGroup, Input, Dialog, Popover, Textarea and
Checkbox with the shared InvoiceTable recipe. The application owns the 12
deterministic records, search, drafts, checklist flag and local save; there are
no new production components, APIs, network callbacks or persistence guarantees.

The private example's scoped CSS gives the invoice table a 36rem minimum width
to make the existing focusable responsive table region's horizontal scrolling
observable. All surrounding content wraps, without clipping overflow or reducing
text size. This is a deliberately constrained data-table composition, not a new
public table layout policy. Popovers remain outside the table scroller and use
the native top layer inside the modal. NarrowContainer tests container geometry
at a wide viewport; NestedOverlays separately tests the actual narrow viewport.
Neither substitutes a wrapper for a viewport-dependent media query.

The existing LongCopy, EnlargedRemText and LargeLibrary IDs and renders remain
unchanged. Together the group covers all five stress dimensions without copying
those fixtures or claiming that rem enlargement equals browser zoom.

The geometry checks allow 1 CSS pixel for rounding. They inspect document
`scrollWidth`, each visible text/control's bounding rectangle, and text elements'
own scroll width rather than treating a narrow wrapper as a viewport. Native
inputs and textareas may scroll their editable contents internally; their outer
boxes must still fit. Vertical document scrolling is allowed and tested through
keyboard focus. These fixtures do not claim table reflow or all-component coverage.
The enlarged-text keyboard path also runs with a controlled fractional layout
offset and Arial fallback to exercise native scroll rounding independently of
host font metrics. Focused-action bounds use the same 1px tolerance: browser
scroll offsets can be integral while bounding rectangles retain fractional edges.
No test scrolls the action manually or permits substantive clipping.

The copy is deliberately illustrative, not a product translation, locale support
promise or exhaustive language sample. The 200-record list renders every record;
it is not pagination, virtualization, a latency budget or a performance benchmark.
All edits are local mounted state, with no network or production data.

## Enlargement is not browser zoom

The enlarged story changes the **document's rem basis**, not its viewport or
transform. The test measures actual computed text sizes: header 28px to 56px,
label/input 16px to 32px, hint 14px to 28px, and button 13.12px to 26.24px.
Rem-based padding, gaps and control dimensions also enlarge. It therefore tests
this explicit CSS sizing condition, **not browser text-only zoom**, OS text-size
settings, browser page zoom or WCAG certification. Docs uses an isolated iframe;
effect cleanup restores the previous font declaration and priority on unmount.

The 320px case separately tests **viewport reflow at the default font size**.
It is not an automated 400% browser-zoom test. No CSS transform, device scale factor
or narrow viewport is reported as evidence of real zoom.

For manual browser checks, use LongCopy (not EnlargedRemText) in standalone
Canvas so the manager does not consume the available space:

1. At normal page zoom, record the browser, window dimensions and actual Canvas
   CSS viewport. Increase native browser page zoom to 200%, then 400%; record the
   resulting viewport rather than assuming it equals 320px. Check wrapping,
   horizontal scrolling, labels/hints and the full keyboard save path.
2. In a browser supporting text-only zoom, enable that native mode and increase
   text to 200%. Repeat the same checks; fixed and rem spacing need not behave
   like the automated root-font fixture.
3. Restore zoom settings afterward. Screen-reader reading order, OS text-size
   preferences, other browsers and manual Windows contrast themes remain manual
   review responsibilities.

Those real-browser zoom and text-only checks were not automated or performed for
this change; no equivalence or universal accessibility guarantee is implied.

## Accessibility regression and the exposed count defect

The checks run the pinned axe scanner independently of the Accessibility addon's
scanner, targeting `#storybook-root` with WCAG 2/2.1 A/AA tags. They inspect saved
form, open filter, hover, filtered and empty states without disabling rules.
The expanded large-library filter exposed a real light-theme count contrast
failure: muted foreground on a translucent black badge over the facet surface.
Canonical `checkbox-filter.css` now uses the existing secondary text token for
both legacy and prefixed count selectors; background, sizing, aliases, native
checkbox behavior and muted unavailable-option labels remain unchanged.
Enabled count and hover scans pass in both themes.

Open non-modal mobile filters overlap underlying results. axe reports incomplete
contrast findings for covered list items, clear actions or the empty paragraph.
These are printed for manual review, not silently treated as proven contrast
passes. Closed/filtered states are scanned separately. Passing assertions and no
reported violations do not certify screen-reader usability or comprehensive
accessibility.

## Run without building locally

With the development server running at its documented fixed port:

```powershell
$env:STORYBOOK_TEST_URL = "http://127.0.0.1:6006/"; node --test packages\storybook\tests\content-stress.test.mjs
```

The existing `npm run test:storybook` glob also includes this file in both
React CI lanes. Without the override it requires CI-built Storybook output and
fails explicitly if output or story IDs are missing; it never builds or skips.
Reviewed visual baselines are not added or regenerated by this change.

Run the new composition matrix independently with
`node --test packages\storybook\tests\composition-stress.test.mjs` using the same
`STORYBOOK_TEST_URL` override. The existing test glob automatically includes it
in CI. `node --test browser-tests\recipes.test.js tests\showcase.test.js` covers
the shared showcase mount, retained note dismissal and page registration.

The composition matrix uses the shared WCAG 2/2.1 A/AA and 2.2 AA axe policy,
including opt-in target-size and contrast, in both themes. Filtered, empty,
sorted, modal, doubly-open, dismissed and saved states are scanned. Its observed
incompletes include `label-content-name-mismatch` on decorative sort direction
controls and `color-contrast` on content obscured by overlays or horizontally
scrolled out of view. These remain explicit manual review, not passes; no rule,
target-size threshold or contrast requirement is disabled. No concrete public
component defect was established by this matrix.

Manual browser zoom/text-only zoom, screen-reader output, Windows contrast themes,
other engines, exhaustive combinations and reviewed visual snapshots remain
outside these focused Chromium checks.
