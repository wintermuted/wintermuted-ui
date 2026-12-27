# Web page / App Templates

Copy complete page compositions in HTML or React built on the existing CSS theme. These are
application examples, not additional package exports or a new framework.
The [template section](../packages/showcase/src/pages/templates/templates.html)
starts with one reusable page shell and landing page; additional page/app
templates can use the same preview and source structure.

## Page shell and landing page

Open the [runnable guide](../packages/showcase/src/pages/templates/page-shell.html)
or the full-page [HTML preview](../packages/showcase/src/pages/templates/landing-preview.html)
and [React preview](../packages/showcase/src/pages/templates/landing-react-preview.html).
The guide links to normal-flow, sticky-footer, and headerless variants.
Its **Open HTML template (new window)** and **Open React template (new window)** links open the complete standalone page
without documentation navigation or an embedded frame. Browsers may use a new tab.
The overview's **Landing page** card includes light/dark screenshots and identifies
its intended uses: personal sites, product introductions, and small app homepages.
Expand the preview's native page notes to exercise long content.
Each overview entry offers separate HTML and React live previews and source links.
The sources below are the same HTML, React TSX, and shared CSS used by those previews.

Install `@wintermuted/ui-theme` and load CSS through your application bundler:

```js
import "@wintermuted/ui-theme/index.css";
import "./landing.css";
```

Place the HTML inside the body or a normal-flow application root. In plain HTML,
link your application-served theme CSS and `landing.css`; npm package specifiers
are not browser URLs. Serve the theme's relative CSS imports too. Include a
doctype, document language, charset, title, and responsive viewport:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Your project</title>
    <link rel="stylesheet" href="./theme/index.css" />
    <link rel="stylesheet" href="./landing.css" />
  </head>
  <body>
    <!-- Insert the landing HTML below. -->
  </body>
</html>
```

Here `./theme/index.css` means a locally served copy of the theme package's
`index.css`, with its `styles` directory alongside it. Use your actual asset URL.
The aggregate theme supplies the border-box reset and zero body margin.
Replace sample text and documentation links with your own routes.
The header and page notes are optional; remove them without replacing the shell.
Keep one main landmark and unique IDs.

### HTML

[Shared HTML source](../packages/showcase/src/examples/page-templates/landing.html)

<!-- page-template-source: html -->

### React: LandingPage.tsx

Install React, React DOM, and `@wintermuted/ui-theme` in a bundler-based React app.
Copy `LandingPage.tsx` and `landing.css` alongside your app entry.
No core React component package is required: this composition uses semantic
native elements and theme CSS, including a real anchor for the primary action.

Use the document metadata above and `<div id="root"></div>` in the body.
Then mount the component:

```tsx
import { createRoot } from "react-dom/client";
import "@wintermuted/ui-theme/index.css";
import "./landing.css";
import { LandingPage } from "./LandingPage";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element.");
createRoot(root).render(<LandingPage />);
```

[Shared React source](../packages/showcase/src/examples/page-templates/LandingPage.tsx)

<!-- page-template-source: react -->

`showHeader` defaults to `true`; `stickyFooter` and `longContent` default to
`false`. They are application-owned example props, not a new library API.
`longContent` sets the initial disclosure state; users can still toggle the
native details. For instance, `<LandingPage stickyFooter longContent />` uses
the scroll-sticky footer and starts with expanded page notes. The HTML version
uses the corresponding class, optional header, and native `open` attribute.
Keep routing and theme state in your application.

### Application CSS: landing.css

[Shared application CSS source](../packages/showcase/src/examples/page-templates/landing.css)

<!-- page-template-source: css -->

## Layout contract

Only the outer `.landing-page` owns a viewport minimum: `100svh`, with a `100vh`
fallback. Header and footer keep their content height. The flex main grows into
the remainder, then its flex/grid hero fills and centers content in that region.
Intrinsic content can grow the whole page. There is no fixed height or hidden
overflow to crop large text or long content.

Do not also set `100vh`/`100svh` on the main, hero, or inner shell. A full-height
hero plus a normal-flow footer demands more than one viewport, even with short
content. Keep external banners, margins, and padding inside the shell's height
budget. A framework mount wrapper can remain in normal flow; do not constrain it
with a fixed height or scroll lock.

`svh` uses the small viewport for stable mobile browser chrome. It may leave
space after the chrome retracts. If your application needs dynamic viewport
tracking, choose `dvh` on the outer shell and verify that device behavior.

`wm-app-shell` supplies the centered width and padding, `wm-app-nav` wraps
navigation, and `wm-btn` styles the native link. The `landing-page*` classes
are local application CSS, not new public utilities.

## Footer variants

**Bottom aligned, normal flow (default):** the footer sits at the viewport bottom
on short pages and follows the content on long pages. It does not stay visible
while scrolling. This is the preferred default for reading pages.

**Scroll-sticky (opt-in):** add the existing `wm-sticky-bottom` class:

```html
<footer class="landing-page__footer wm-sticky-bottom">
  <!-- Keep the same footer contents. -->
</footer>
```

The utility sets `position: sticky; bottom: 0`. It reserves normal-flow space
and keeps the footer visible at the bottom of its scroll container; it is not
`position: fixed` and does not correct a separate full-height hero.
The sample has an opaque token background so passing content does not show
through. Keep sticky footers compact. Content and keyboard focus can pass
underneath them during scrolling; use normal flow for tall or interactive
footers and check zoom/focus before adopting sticky behavior. Ancestor
`overflow: auto/hidden` can change the sticky scroll container.

## Appearance and accessibility

The embedded preview follows the documentation toolbar's light/dark choice.
Full-page previews accept `?theme=light` or `?theme=dark`; combine this with
other preview options using `&`. The demo query handling is not required by
the copied layout. The application owns pre-CSS initialization, OS preference,
persistence, SSR and CSP; follow the [theme guide](../packages/ui-react/README.md#theme-preferences-and-ssr)
when using the optional helpers. Do not add React merely to use this CSS.

Preserve semantic landmarks, heading order, native details, the skip link and
visible focus. Verify both themes, narrow mobile widths, short viewports, long
translated content, text enlargement, and the footer's effect on keyboard
focus. The short page should not scroll unless its actual content requires it;
long content must remain reachable by ordinary document scrolling.

## Related starting points

- [Composition recipes](recipes.md): forms, lists, tables and application state.
- [Customization](customization.md): application classes, tokens and import choices.
- [Consumer starters](../starters/README.md): complete CSS-only, React and SSR projects.

## Additional page and app templates

The gallery also includes editorial articles, project showcases, searchable
collections, overview dashboards, interactive workbenches, map/results explorers,
and documentation portals. Each has matching HTML and React implementations
and shared CSS, inspired by existing Wintermuted applications rather than copied
domain engines.

Copy the chosen HTML snippet into a complete document with the metadata shown
above. Load the theme, `template-base.css`, then the template-specific CSS.
For interactive HTML examples, import the supplied JavaScript module and call
`initialize(document)` after the markup. With a bundler use CSS imports; without
one, serve and link the CSS and use a browser `type="module"` script.
React examples use the same CSS and shared `TemplateFrame.tsx`; copy those
files alongside the selected component and mount it with React DOM.
`@wintermuted/ui-react` is needed only for templates that import its controls.

All records and actions are local demonstrations, reset on reload. There is no
backend, authentication, synchronization, or persistence. The map is an original
SVG illustration, not real geography, tile delivery, directions, or geolocation.
The workbench is a small editable pattern, not a simulation engine.
Applications own these integrations and their permission/loading/failure states.
Native navigation and disclosures remain useful without JavaScript; filtering,
local task actions, map selection, and workbench controls require the supplied
behavior module or React.

Source provenance: the blog's post/project-detail layouts; Game of Life's
Explore and playground compositions; Inventory's collection and kitchen
overview; Overworld's Nearby map/results view; and this documentation shell.
Sample copy, product illustration and map are purpose-built for these examples.
No application data, service credentials or third-party map assets are included.

Browse the [shared template sources](../packages/showcase/src/examples/page-templates/)
for each template's HTML, React, CSS, and optional behavior module, including
`TemplateFrame.tsx` and `template-base.css`.

<!-- page-template-collection -->
