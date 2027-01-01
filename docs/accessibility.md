# Accessibility statement for Wintermuted UI

[![WCAG 2.2 AA checks](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted-ui.jnyeholt.io%2Fbadges%2Faccessibility.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/ci.yml?query=branch%3Amain)
[![Manual accessibility check: not yet](https://img.shields.io/badge/manual_check-not_yet-6e7781)](#manual-checks)

Wintermuted UI should be usable by everyone, including people who use a keyboard, a screen reader, zoom or reduced motion. This statement says what we check, what we know doesn't work yet and how to tell us about a barrier.

It covers the [showcase site](https://wintermuted-ui.jnyeholt.io/showcase/) and [Storybook](https://wintermuted-ui.jnyeholt.io/storybook/), and the packages (`@wintermuted/ui-theme`, `@wintermuted/ui-react`, `@wintermuted/ui-react-select`, the proposed `@wintermuted/ui-app-switcher` and the runtime adapters) as the showcase, stories and browser fixtures render them. An app that uses the packages adds its own content, labels and states, so it still runs its own checks and keeps its own statement.

Last updated: December 31, 2026.

## Target

Wintermuted UI aims to meet the [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/) at Level AA, following the wintermuted accessibility standard. That means every Level A and Level AA success criterion, on every page and in every state you can reach, in the light and dark themes and in every palette the showcase's Theme menu offers.

## Conformance status

Wintermuted UI hasn't been evaluated against every WCAG 2.2 Level A and AA success criterion, so we don't claim that it conforms. Its checks are below. Passing them doesn't mean it conforms.

## Automated checks

These checks run on every pull request and every push to `main`, and any violation fails the run. The checks badge at the top shows whether the showcase page scans passed on `main`, and [the latest results](https://github.com/wintermuted/wintermuted-ui/actions/workflows/ci.yml?query=branch%3Amain) list each check. Every axe check uses the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`, and turns on `target-size`.

| Check         | What it covers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Static lint   | The standard's 27 jsx-a11y rules, on the TSX in the core React package, the select adapter, the React runtime wrappers, the showcase's React examples and Storybook.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Components    | Every Storybook story, checked with axe against WCAG 2.2 Level AA, in the light and dark themes, plus keyboard interactions and named axe checks for the stories and states in [Storybook's coverage tables](../packages/storybook/README.md#automated-interaction-and-accessibility-checks). The app switcher's open popup is scanned in both themes; a focused test checks its surface token and keyboard dismissal. A separate browser fixture checks the popup's keyboard and focus behavior, outside-click dismissal, placement above its button and scrolling at several viewport sizes, including right-to-left, with axe in Chromium, Firefox and WebKit. That fixture uses system-color fallbacks, not the theme's light and dark tokens. Each React component also has source tests of its accessible names, keyboard behaviour and native state. |
| Pages         | Every page the showcase registers, 122 in all, checked with axe against WCAG 2.2 Level AA, in the light and dark themes at 1280 by 900 CSS pixels, in Chromium, with a second pass for one top-level heading, heading order and distinct landmark names. The badge counts these scans. A browser test scans the site's root page and its 404 page, which sit outside the showcase, the same way, and another scans the notices that replaced the old GitHub Pages site when the documentation moved. Each palette other than the default is scanned the same way on five representative pages. Browser tests also scan selected pages and open overlays at other widths and in Firefox and WebKit, and check focus, keyboard use and dialogs.                                                                                                               |
| Built-in text | A fixture page of the components in the `en-XA` and `en-Arab` pseudo-locales, checked with axe and for clipped text, sideways scrolling, right-to-left layout and locale formatting, in `en-Arab` for values drawn out of their own order and content cut off, and in `en-Arab` and Arabic for code and numbers that must read left to right.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Visual        | Reviewed screenshots of selected stories, so a change in how they look needs a person to approve it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

Automated checks find only some barriers. They don't check:

- keyboard-only use beyond the scripted paths, focus order and what a screen reader announces;
- 200% zoom, reflow at 320 CSS pixels wide, text spacing and reduced motion, except where a browser test covers a page;
- whether names, labels and text alternatives make sense, only that they exist;
- contrast in the showcase palettes other than the default beyond those five pages, and hover and focus states;
- the WCAG 2.2 criteria axe has no rule for, such as focus not obscured (2.4.11), dragging movements (2.5.7), consistent help (3.2.6), redundant entry (3.3.7) and accessible authentication (3.3.8);
- states the page scans don't reach, such as open menus, dialogs and toasts on pages without a browser test;
- the showcase's HTML pages with static lint, which reads only JSX, and spread props, caller-supplied labels, focus or contrast, which static lint can't see.

For the app switcher's icon-only close button, axe reports its visible-label and accessible-name
comparison as needing manual review; this is not an automated pass.

## Manual checks

In December 2026, a session went through the manual checklist on all 122 showcase pages, in the light and dark themes and, for contrast, all 27 palettes, in Chromium 159, at 1280, 640 and 320 CSS pixels wide and with a Pixel 7 emulated. It's recorded in [wintermuted/corpo#264](https://github.com/wintermuted/corpo/issues/264#issuecomment-7989278044), with the issues it opened. It reviewed the browser's accessibility tree instead of using a screen reader, so it isn't a whole pass yet: someone still needs to try the main tasks with NVDA and VoiceOver and on a real phone.

## Known limitations

None known.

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
- **The badge.** Main-push and nightly CI runs write it from both React compatibility lanes' page scans. The badge job still runs when a lane fails or never reports, writes and uploads a failing badge, and keeps the required CI check failed. Pull requests retain focused Storybook, browser, page and palette accessibility checks but do not publish a badge. The documentation deploy publishes the main or nightly badge with the site those scans checked, at `https://wintermuted-ui.jnyeholt.io/badges/accessibility.json`.
- **Exclusions.** To exempt one element from one rule, link the issue that tracks the barrier next to the exemption. There are none today.
- **Keep this statement current** in the pull request that changes what the checks cover, fixes a known limitation or records a manual check, and update "Last updated".
