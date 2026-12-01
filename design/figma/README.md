# Figma library pilot handoff

This repository-side handoff covers **Button, Input/FieldGroup, Card, and
Dialog**. It does not create, publish, or synchronize a native Figma library.
Runtime CSS and React behavior are unchanged.

## What can be imported

| Asset | Purpose and limits |
| --- | --- |
| `tokens/light.tokens.json`, `tokens/dark.tokens.json` | DTCG 2025.10 appearance snapshots, limited to tokens referenced by the pilot's complete stylesheets and base styles. Use an importer explicitly supporting that format. |
| `tokens/density-default.tokens.json`, `tokens/density-compact.tokens.json`, `tokens/density-comfortable.tokens.json` | Independent density overlays in the same format. Default resets require the handling below. |
| [pilot.spec.json](pilot.spec.json) | **Descriptive specification only.** Public contracts, library-defined prop types/enum choices, slot exports, CSS dependencies/token references, source fingerprints, accessibility obligations, and actual Storybook example IDs. Not importable as native Figma components. |

These are generated from the existing component catalog and canonical
[`tokens.css`](../../packages/ui-theme/styles/tokens.css), not a second palette
or component implementation. The full public token exports remain in
[`packages/ui-theme/tokens`](../../packages/ui-theme/tokens); do not import both
sets into competing collections. The pilot subset includes references in shared
selectors (for example checkbox rules in `field.css`), not a promise of broader
component coverage. Generated specifications include native inherited prop
references, not an exhaustive enumeration of browser or polymorphic props.

Regenerate from the repository root after changing source contracts, CSS,
interfaces, or stories:

```powershell
npm run figma:export
```

CI's existing source test glob checks exact generated-file parity. Do not edit
generated files. Source paths in the specification resolve from the repository
root. Story query strings must be appended to Storybook built from the **same
checkout** (local, matching PR preview, or matching deployment); current
production may not contain this branch. The JSON deliberately has no moving
production story links or claimed npm/Figma publication identity.
Package versions are deliberately omitted, including CSS package versions:
version-only release preparation does not change this checkout-relative handoff.

## Import procedure and unresolved tool decisions

1. Choose a destination Figma file and an importer supporting **DTCG 2025.10**,
   including structured sRGB colors with alpha, dimensions, font families, and
   composite shadows. No destination or importer has been selected or exercised
   for this handoff. Plugin-specific formats are not interchangeable with DTCG.
2. Map `wm` token names to variables/styles using the original `cssProperty` and
   `cssValue` metadata for traceability. Keep light/dark appearance and density
   independent: do not flatten them into six unrelated palettes.
3. Keep `rem` units in source. For Figma numeric dimensions, explicitly use the
   repository's default **16px root size** (`base.css`), or record the
   application's different root size. This is an importer conversion policy,
   not a change to the token files. Font stacks need a chosen installed face
   (Inter first); fonts are not bundled. Shadows/font stacks may require styles
   rather than native variables, depending on importer support.
4. Preserve `io.github.wintermuted.cssResets` on the default density overlay.
   CSS `initial` removes optional overrides so each consuming rule uses its own
   fallback. It is not zero, an empty dimension, or one shared default padding.
   If the importer ignores extensions, clear the previous density overrides and
   rebuild default component dimensions from source rules before switching
   modes. Never overlay default on compact and leave stale compact values.
5. Build native components manually using the specifications below and inspect
   the real stories. Bind supported values to imported tokens. Copy remaining
   constants and CSS expressions from the referenced rules, not from invented
   component tokens. No arbitrary JSON-to-component import is promised.

## Component-building specifications

Use auto layout for content-bearing rows/stacks, text properties for copy,
boolean visibility for optional slots, and instance swaps for caller-owned
content. These are authoring recommendations, not new React props. Read the
generated contracts and source rules for exact supported behavior.

| Family | Structure and authoring properties | States and constraints |
| --- | --- | --- |
| Button | Horizontal content row; optional decorative icon then label. Use the generated `ButtonProps.variant` and `size` choices, plus default size when `size` is omitted. Default variant is primary; native type defaults to button. | Rest, hover, keyboard focus, disabled. Do not invent loading, pressed, or neutral React variants. Small and link treatments intentionally bypass normal density sizing. Use the actual CSS hover blends and disabled opacity. |
| Input/FieldGroup | Vertical label, one input, optional hint, optional error. Expose label/value/placeholder/hint/error copy; hint and error may coexist. Input is a native primitive, not a bespoke text-editor API. | Empty, filled, focus-visible, disabled, invalid, invalid with hint. Preserve visible labels; placeholder is not a label. FieldGroup wires IDs/descriptions and invalid state; custom controls must forward them. Do not imply error text is automatically a live region. |
| Card | Section containing optional CardHeader, CardBody and CardFooter; compose CardTitle and CardText inside slots. Header/footer are rows; body owns padding. | No interactive selected/disabled/hover variants are implied. Keep meaningful heading levels. Accent classes in CSS are not Card React variant props. Buttons inside cards remain separate instances. |
| Dialog | Modal surface plus backdrop; horizontal header with heading and close action; body is caller-owned content. Default close is a ghost Button; optional custom close action is a slot. | Closed/open; focus entry, Tab containment, Escape close request, focus restoration, custom close, and nested modal behavior are runtime obligations, not guaranteed by a Figma prototype. Open is controlled and onClose must update it. No default footer or backdrop-click dismissal is promised. |

Appearance and density apply independently to the library environment, not to
duplicated semantic component variants. Card geometry is not density-driven;
Dialog uses spacing/width tokens while its close Button consumes density.
Component CSS and `base.css` together govern inherited fonts, focus/placeholder
styles, fixed constants, `color-mix()`, backdrop blur and responsive sizing;
token import alone cannot reproduce those rules. Keep the existing visual
identity. Do not make up missing token bindings.

## Acceptance before publishing a real library

Compare all four families in both appearances and all three densities against
the matching Storybook checkout, including default after compact/comfortable,
long text, narrow containers, focus, disabled and invalid states. Check Card
slot composition and the actual open Dialog example, not just its trigger.
Verify token bindings, alpha, rem conversion, fonts, shadows and importer reset
handling in the chosen file. Native keyboard/accessibility behavior remains
owned by React/browser tests; a drawing is not proof of that behavior.

Still required: destination file and permissions, compatible importer and its
conversion/reset policy, native component construction, visual review and
publication ownership. [Code Connect preparation](code-connect/README.md) now
provides separate inactive templates for these families; it does not create
connections or remove these library prerequisites. Figma file creation, Code
Connect activation/publication, a custom MCP server, and a design-to-code skill
remain outside this library handoff.
