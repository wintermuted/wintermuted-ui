# 0019: Keep the component packages free of an i18n library

- Status: Accepted
- Date: 2026-12-20
- Supersedes: None
- Superseded by: None
- Kind: New decision
- Implementation evidence: This change

## Context

Every wintermuted app is becoming ready to translate, under
[wintermuted/corpo#266](https://github.com/wintermuted/corpo/issues/266) and the
[wintermuted internationalization standard](https://github.com/wintermuted/corpo/blob/main/i18n/STANDARD.md).
The apps use i18next with react-i18next, but they depend on this library for
their controls. A component that hard-codes English text, joins message
fragments, formats numbers for one locale or assumes left-to-right layout would
leak into every app that uses it.

Before this change, most components already required their text as props. A
few still had fixed English: the Dialog close button, the Menu fallback name,
the responsive Table region name, the ThemeSelect option names and the
LanguageSelector trigger's `label: selected` join. Pagination and NumberStepper
showed numbers with `String(number)`, and seven theme stylesheets still used
physical `left` and `right`. Right-to-left support was otherwise in place and
covered by `browser-tests/direction-contrast.test.js`. Tracked by
[issue #166](https://github.com/wintermuted/wintermuted-ui/issues/166).

## Decision

We will keep `ui-theme`, `ui-react`, `ui-react-select` and the optional runtime
packages free of any i18n library, message catalog or locale data.

- **Text is a prop.** Every visible or announced string comes from the caller.
  Where a default helps, it is English and is replaceable through a documented
  prop. Messages that combine values are callbacks, such as `pageLabel` and
  `formatTriggerLabel`, so the app's catalog owns the whole message.
- **Formatting takes a locale.** A component that formats a value itself takes
  a BCP 47 `locale` prop and uses `Intl`. It defaults to the document's
  `<html lang>`, then the runtime's default. Components never hard-code
  `en-US` or call `toLocaleString()` without a locale.
- **Layout follows `dir`.** Theme CSS uses logical properties, and Stylelint
  rejects physical `left` and `right`. The few placements that are physical by
  documented contract, such as `placement="right"` and the floating nav, carry
  a scoped exemption. Directional glyphs the theme draws mirror right to left.
- **Static check.** Component source extends the standard's shared
  `.oxlintrc.i18n.json` (`react/jsx-no-literals`) with English default props
  allowed. The private showcase and Storybook are English documentation and are
  exempt, as recorded in [#168](https://github.com/wintermuted/wintermuted-ui/issues/168).
- Thrown developer diagnostics, such as `RangeError` messages, stay English.

## Alternatives considered

- Depend on i18next or ship catalogs in the library: rejected because it would
  force one library, its version and the bundle cost on every consumer, and
  apps would have to merge our catalogs into theirs.
- Require every string with no English defaults: rejected because it would
  break existing callers for strings that already had defaults, and English
  remains the source locale.
- A provider that supplies all library strings at once: rejected for now. There
  are only a handful of defaults, and props keep each component context-free.
  It can be added later without changing the props.
- Read the nearest ancestor `lang` instead of the document's: rejected because
  components format during render, before they have a DOM node, and server
  rendering has no DOM. Callers pass `locale` for a region in another language.

## Consequences

Apps pass translated text and, for server rendering, an explicit `locale` so
server and client markup match. New components must take their text as props
and a `locale` for anything they format; the lint config and review enforce
this. Adding a default string means documenting it in the package README's
internationalization table. Converting the remaining physical CSS changes
right-to-left geometry for toasts, gallery controls and code-block copy
buttons, which the browser tests now check. Mirroring the ActionDisclosure
indicator assumes a custom indicator points toward the inline end, like the
default triangle.

## Evidence and references

- [Internationalization contract](../../packages/ui-react/README.md#internationalization)
- [Theme direction and forced colors](../../packages/ui-theme/README.md#direction-and-forced-colors)
- [wintermuted/corpo#266](https://github.com/wintermuted/corpo/issues/266)
- [wintermuted/corpo#267](https://github.com/wintermuted/corpo/issues/267)
- [Issue #166](https://github.com/wintermuted/wintermuted-ui/issues/166)
