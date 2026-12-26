# Accessibility statement for Wintermuted UI

[![WCAG 2.2 AA checks](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted.github.io%2Fwintermuted-ui%2Fbadges%2Faccessibility.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/ci.yml?query=branch%3Amain)
[![Manual accessibility check: not yet](https://img.shields.io/badge/manual_check-not_yet-6e7781)](#manual-checks)

Wintermuted UI should be usable by everyone, including people who use a keyboard, a screen reader, zoom or reduced motion. This statement says what we check, what we know doesn't work yet and how to tell us about a barrier.

It covers the [showcase site](https://wintermuted.github.io/wintermuted-ui/showcase/) and [Storybook](https://wintermuted.github.io/wintermuted-ui/storybook/), and the published packages (`@wintermuted/ui-theme`, `@wintermuted/ui-react`, `@wintermuted/ui-react-select` and the runtime adapters) as the showcase and the stories render them. An app that uses the packages adds its own content, labels and states, so it still runs its own checks and keeps its own statement.

Last updated: December 26, 2026.

## Target

Wintermuted UI aims to meet the [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/) at Level AA, following the wintermuted accessibility standard. That means every Level A and Level AA success criterion, on every page and in every state you can reach, in the light and dark themes and in every palette the showcase's Theme menu offers.

## Conformance status

Wintermuted UI hasn't been evaluated against every WCAG 2.2 Level A and AA success criterion, so we don't claim that it conforms. Its checks are below. Passing them doesn't mean it conforms.

## Automated checks

These checks run on every pull request and every push to `main`, and any violation fails the run. The checks badge at the top shows whether the showcase page scans passed on `main`, and [the latest results](https://github.com/wintermuted/wintermuted-ui/actions/workflows/ci.yml?query=branch%3Amain) list each check. Every axe check uses the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`, and turns on `target-size`.

| Check         | What it covers                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Static lint   | The standard's 27 jsx-a11y rules, on the TSX in the core React package, the select adapter, the React runtime wrappers, the showcase's React examples and Storybook.                                                                                                                                                                                                                                   |
| Components    | Every Storybook story, checked with axe against WCAG 2.2 Level AA, in the light and dark themes, plus keyboard interactions and named axe checks for the stories and states in [Storybook's coverage tables](../packages/storybook/README.md#automated-interaction-and-accessibility-checks). Each React component also has source tests of its accessible names, keyboard behaviour and native state. |
| Pages         | Every page the showcase registers, 122 in all, checked with axe against WCAG 2.2 Level AA, in the light and dark themes at 1280 by 900 CSS pixels, in Chromium. The badge counts these scans. Browser tests also scan selected pages and open overlays at other widths and in Firefox and WebKit, and check focus, keyboard use and dialogs.                                                           |
| Built-in text | A fixture page of the components in the `en-XA` and `en-Arab` pseudo-locales, checked with axe and for clipped text, sideways scrolling, right-to-left layout and locale formatting, and in Arabic for code that must stay left to right.                                                                                                                                                              |
| Visual        | Reviewed screenshots of selected stories, so a change in how they look needs a person to approve it.                                                                                                                                                                                                                                                                                                   |

Automated checks find only some barriers. They don't check:

- keyboard-only use beyond the scripted paths, focus order and what a screen reader announces;
- 200% zoom, reflow at 320 CSS pixels wide, text spacing and reduced motion, except where a browser test covers a page;
- whether names, labels and text alternatives make sense, only that they exist;
- contrast in the showcase palettes other than the default, and hover and focus states;
- the WCAG 2.2 criteria axe has no rule for, such as focus not obscured (2.4.11), dragging movements (2.5.7), consistent help (3.2.6), redundant entry (3.3.7) and accessible authentication (3.3.8);
- states the page scans don't reach, such as open menus, dialogs and toasts on pages without a browser test;
- the showcase's HTML pages with static lint, which reads only JSX, and spread props, caller-supplied labels, focus or contrast, which static lint can't see.

## Manual checks

In December 2026, a session went through the manual checklist on all 122 showcase pages, in the light and dark themes and, for contrast, all 27 palettes, in Chromium 159, at 1280, 640 and 320 CSS pixels wide and with a Pixel 7 emulated. It's recorded in [wintermuted/corpo#264](https://github.com/wintermuted/corpo/issues/264#issuecomment-7989278044), with the issues it opened. It reviewed the browser's accessibility tree instead of using a screen reader, so it isn't a whole pass yet: someone still needs to try the main tasks with NVDA and VoiceOver and on a real phone.

## Known limitations

- **Dialog title bars read as a second page banner.** Screen reader users who move by landmarks hear each React dialog's title bar as the page's banner, a second one inside the dialog. It fails WCAG 1.3.1 Info and Relationships. [#233](https://github.com/wintermuted/wintermuted-ui/issues/233)
- **The disclosure example doesn't announce its count.** On the pages that use the React disclosure example, such as Accordion, a screen reader isn't told when the number of reviews changes. It fails WCAG 4.1.3 Status Messages. [#228](https://github.com/wintermuted/wintermuted-ui/issues/228)
- **The legacy Tab Bar sample isn't a working tab list.** On the Navigation page, the "Tab Bar (legacy aliases)" sample is announced as tabs, but clicking or the arrow keys don't move the selection, every tab is in the Tab order, and there are no panels. Its copyable sample has the same markup. It fails WCAG 4.1.2 Name, Role, Value. [#229](https://github.com/wintermuted/wintermuted-ui/issues/229)
- **Diagrams have no text alternative.** Screen reader users hear a showcase Mermaid diagram's box labels as separate paragraphs, without the arrows that connect them. It fails WCAG 1.1.1 Non-text Content. [#227](https://github.com/wintermuted/wintermuted-ui/issues/227)
- **Spinner and skeleton demos can't be paused.** On pages such as Loading actions, Toast and Spinner, these demos move forever beside other content with no pause control. They stop when your system asks for reduced motion. It fails WCAG 2.2.2 Pause, Stop, Hide. [#231](https://github.com/wintermuted/wintermuted-ui/issues/231)
- **Page structure is hard to move through.** Many showcase pages have no top-level heading, skip heading levels or have several landmarks with the same name, so screen reader users who move by heading or landmark can't tell where they are. It fails WCAG 1.3.1 Info and Relationships and 2.4.6 Headings and Labels. [#230](https://github.com/wintermuted/wintermuted-ui/issues/230)
- **Some showcase palettes have low contrast.** Palettes other than the default, chosen from the Theme menu, show code, syntax highlighting and status colours below the contrast WCAG asks for. Use the default palette instead. It fails WCAG 1.4.3 Contrast (Minimum) and 1.4.11 Non-text Contrast. [#225](https://github.com/wintermuted/wintermuted-ui/issues/225)

## Tested with

- **Browsers:** Chromium in the automated page and story scans; Firefox and WebKit in the overlay browser tests; Chromium in the manual checks.
- **Themes and modes:** light and dark; every showcase palette in the manual checks.
- **Viewports:** 1280 by 900 CSS pixels in the page scans; 320 CSS pixels wide in the browser tests and manual checks, and a Pixel 7 emulated.
- **Assistive technology:** none yet; the manual checks will use NVDA with Firefox and VoiceOver with Safari.

Wintermuted UI relies on HTML, CSS, JavaScript, WAI-ARIA and SVG to work with your browser and assistive technology.

## Report a barrier

If something in Wintermuted UI stops you from using it, please tell us:

- [Open an issue](https://github.com/wintermuted/wintermuted-ui/issues/new?labels=a11y&title=Accessibility%20barrier%3A%20). Say what you were trying to do, on which page or component, and which browser and assistive technology you use.

We'll add it to Known limitations and track the fix there.

## For contributors

- **Run the page scans** against a built or running showcase:

  ```powershell
  $env:SHOWCASE_TEST_URL = "http://127.0.0.1:4174/showcase/"; npm run test:showcase-axe
  ```

  The pages come from `packages/showcase/src/site.config.mjs`, so a new page is scanned once it's registered. The scan writes `test-results/showcase-axe.json`, which `scripts/showcase-axe-badge.mjs` turns into the badge.

- **Run the story scans** with `npm run test:storybook`, and the browser tests with `npm run test:browser`. The [repository guide](repository-guide.md#accessibility) describes each layer and its policy.
- **The badge.** CI's "WCAG 2.2 AA checks badge" job writes it from both React lanes' page scans, and fails when they fail or don't run. The Pages deploy after CI on `main` publishes it with the site those scans checked, at `https://wintermuted.github.io/wintermuted-ui/badges/accessibility.json`.
- **Exclusions.** To exempt one element from one rule, link the issue that tracks the barrier next to the exemption. There are none today.
- **Keep this statement current** in the pull request that changes what the checks cover, fixes a known limitation or records a manual check, and update "Last updated".
