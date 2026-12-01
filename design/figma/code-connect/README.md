# Code Connect preparation (inactive)

Repository-side templates cover the existing Button, Input/FieldGroup, Card
with its five slots, and Dialog pilot. **Nothing here is a published connection,
a native Figma component, or ready to publish.** No Figma files were accessed or
changed. Runtime packages, showcase and Storybook behavior are unchanged.

## Files and local checks

- `templates/*.figma.js.template`: generated, deliberately undiscoverable by
  normal Code Connect file patterns; each also throws before reading properties.
  There is no `url` metadata, fake URL, Figma node ID or active mapping.
- `preparation.json`: generated inventory with **null component URLs**, source
  paths, matching-checkout Storybook IDs and proposed Figma property schemas.
- `figma.config.json.template`: inactive root-configuration example. Its only
  include is the future `design/figma/code-connect/active/*.figma.js` directory,
  relative to the repository root where the config must eventually be placed.
  That directory does not exist in this preparation.

The templates use Figma's current framework-agnostic JavaScript template API,
not the retired React parser. IDs beginning `wintermuted-` are local template
identifiers, not real Figma node IDs. The ambient `figma` import is supplied by
Figma's template environment; do not install an unrelated npm package named
`figma`. No CLI dependency or token is needed for preparation:

```powershell
npm run figma:code-connect:prepare
```

```powershell
npm run figma:code-connect:check
```

```powershell
node --test scripts/prepare-code-connect.test.mjs scripts/export-figma-pilot.test.mjs
```

The source-test glob in `npm test` checks reproducibility against the live
pilot/catalog extraction, not just checked-in JSON. Regenerate after canonical
contract or story changes, alongside `npm run figma:export`. Do not hand-edit
generated files. Native inherited props are checked by focused snippet tests
against the canonical React components; the pilot does not enumerate every
native prop.

This explicit publication-readiness probe **must fail** for this slice:

```powershell
npm run figma:code-connect:ready
```

It cannot be enabled by filling a URL or changing a status flag. Activation
needs a separate reviewed change, not a bypass of the preparation guard.
Successful preparation checks mean only that inactive assets are current.

## Proposed mapping contract, not observed Figma properties

No actual native property schemas exist yet. Names in `proposedProperties` are
authoring requirements to reconcile with the real library; they are not claims
that these names have been inspected. Map exact real names/types/options during
activation, or author the native properties to this proposal and verify them.

| Template | Proposed Figma properties | Public React output |
| --- | --- | --- |
| Button | Label (text), Variant (exact canonical enum), Small and Disabled (boolean) | `children`, `variant`, `size="sm"` only when Small; omitted size means default. No md/lg/loading/pressed props. |
| Input | Label, Value, Placeholder (text), Disabled (boolean) | Accessible standalone `aria-label`, `defaultValue`, `placeholder`, `disabled`. Value is an uncontrolled initial value, not a read-only controlled `value`. Prefer the visible-label FieldGroup composition. |
| FieldGroup | Input properties plus Hint and Error (text) | Visible `label`, `hint`, `error`; exactly one Input child. Empty hint/error are omitted visually; nonempty hint and error coexist. FieldGroup owns IDs, descriptions and invalid state. |
| Card, CardHeader, CardBody, CardFooter | Content (freeform slot) | `children`, preserving caller composition without invented Card variant/selected props. |
| CardTitle, CardText | Content (text) | `children`; default semantic h3 and p. Choose heading levels in application context rather than inventing a visual heading variant. |
| Dialog | Open (boolean), Title (text), Content (freeform slot) | Open initializes `useState`; `open` and `onClose={() => setOpen(false)}` remain controlled. Default accessible close action is preserved. No backdrop-dismiss or footer prop. |

Slot references are kept as Figma code sections, not flattened into strings or
silently dropped unconnected content. A missing required slot fails. Compose
Card's named child components in its native Content slot; the five child
templates can be connected independently if authored as native components.
Button decorative icons and Dialog custom close actions are intentionally not
mapped yet: these need real nested instance/property definitions and, for a
custom close action, correct callback wiring. The default Dialog close remains
functional. Appearance/density are environment concerns, not React variant props.

## Activation and publication prerequisites (later work)

1. Construct and review the native library using the [pilot handoff](../README.md).
   Supply **Copy link to selection** URLs for Button, Input, FieldGroup, Card,
   CardHeader, CardBody, CardTitle, CardText, CardFooter and Dialog, pointing to
   the real main components/component sets, not instances or arbitrary frames.
   If Card slots are ordinary layers rather than native components, explicitly
   revise the mapping scope rather than inventing links for them.
2. Inspect every actual property name, type and enum option, slot reference,
   accessible label and optional-content behavior. Confirm each generated
   mapping against that component and the matching-checkout stories recorded in
   the inventory. Test both appearances and all densities in the native library.
3. Confirm the publisher owns or is authorized to connect that library, with a
   Dev or Full seat on an eligible Professional, Organization or Enterprise plan.
   Current official guidance requires a personal access token with **Code
   Connect: Write** and **File content: Read**. Confirm library/framework limits
   with the team admin. Keep tokens out of files, logs and command arguments;
   use the CLI's `FIGMA_ACCESS_TOKEN` environment variable via approved secret
   handling. No token is requested or read by the preparation tools.
4. In a separate reviewed repository change, pin an approved current
   `@figma/code-connect` CLI as a **root dev dependency**, updating the root
   lockfile. Do not put tooling in public packages. Copy only reviewed templates
   to `active/*.figma.js`; remove their unconditional inactive guards, prepend
   real `// url=...` metadata and canonical `// source=...` / `// component=...`
   metadata. Adapt property names/options to inspected facts. Keep originals
   inactive. Copy the config example to the repository root and retain its narrow
   include; never widen it to template or whole-repository globs.
5. Add active-asset validation in that change, parse using the pinned local CLI,
   inspect emitted snippets/imports and verify in Figma Dev Mode. Local mocks
   here are not CLI parsing, actual Figma execution or access validation.
   Only an explicitly authorized publisher may publish, without
   `--skip-validation`; this slice has no publish command, CI publication job or
   Figma network operation.

Do not treat later activation as authorized publication. Native Figma creation,
library publication, the design-to-code skill and a custom MCP server remain
outside this work.

## Official references

Consulted 2026-12-01; recheck requirements before activation:

- [CLI quickstart and access requirements](https://developers.figma.com/docs/code-connect/quickstart-guide/)
- [Template file format and metadata](https://developers.figma.com/docs/code-connect/template-files/)
- [Template API, code sections and React escaping helpers](https://developers.figma.com/docs/code-connect/template-api/)
- [Config location and include paths](https://developers.figma.com/docs/code-connect/api/config-file/)
- [Parser retirement and template migration](https://developers.figma.com/docs/code-connect/templates-migration-guide/)
