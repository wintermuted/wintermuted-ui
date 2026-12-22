# 0020: Follow dir with attribute selectors in theme CSS

- Status: Proposed
- Date: 2026-12-22
- Supersedes: None
- Superseded by: None
- Kind: New decision
- Implementation evidence: This change

## Context

The theme ships plain CSS, and each consumer's bundler compiles it for that
consumer's browser targets. Vite 8 minifies CSS with Lightning CSS for its
default build target, `baseline-widely-available` (Chrome and Edge 111,
Firefox 114, Safari 16.4). Native `:dir()` arrived later (Chrome 120), so
Lightning CSS rewrites every `:dir(rtl)` rule as a list of `:lang()` selectors
for the languages it assumes are right to left. For older targets, such as the
ES2020 target of the [package size budgets](../package-sizes.md), it also
lowers one-sided logical properties into physical ones guarded by the same
lists.

That has two effects. Mirroring follows the page's `lang` instead of its `dir`,
so a page with `dir="rtl"` and a language outside the list, such as the
`en-Arab` pseudo-locale or English with `dir="rtl"`, doesn't mirror pagination
chevrons, expand buttons, side-navigation markers, the Slider fill or the docs
version picker. The repository's development servers serve unprocessed CSS, so
their browser tests passed while published builds were wrong; Storybook had
already raised its CSS target to keep native `:dir()`. The lists also cost
bytes: the aggregate theme sat within 0.05 KB of its limits, and PR #169 had to
raise them for 83 bytes gzip of right-to-left CSS. Tracked by
[issue #171](https://github.com/wintermuted/wintermuted-ui/issues/171), part of
[wintermuted/corpo#266](https://github.com/wintermuted/corpo/issues/266).

## Decision

We will express direction in theme CSS with logical properties and, for the
few rules that need a physical difference, `[dir="rtl"]` attribute selectors.
We will not use `:dir()`.

- A mirroring rule matches an element inside a `dir="rtl"` ancestor:
  `[dir="rtl"] .wm-pagination-icon`. Slider also matches its own `dir`
  attribute, because the React `Slider` forwards `dir` to the input.
- Stylelint's `selector-pseudo-class-disallowed-list` rejects `:dir()` in theme
  CSS.
- The supported build targets for direction are Vite's default
  `baseline-widely-available` target or newer. There, logical properties are
  native and the compiled theme contains no `:lang()` selector, so mirroring
  follows `dir`. Older targets get Lightning CSS's language-based fallbacks for
  one-sided logical properties; we don't support direction there.
- `tests/theme-direction.test.js` builds the theme with Vite's default target and
  fails on any `:lang()` selector. `browser-tests/i18n.test.js` serves the theme
  compiled for the same targets and checks mirroring with `dir="rtl"` and a
  non-RTL language.
- The size budgets keep measuring at ES2020. Changing their target would change
  the recorded baseline for every CSS case, which is a separate decision.

## Alternatives considered

- Keep `:dir()` and declare Chrome 120, Firefox 120 and Safari 17.4 the minimum
  CSS target, as Storybook does: rejected because the theme can't set a
  consumer's target. Every app on Vite's defaults would still ship
  language-based mirroring unless it changed its own configuration.
- Ancestor-or-self selectors (`[dir="rtl"] .x, .x[dir="rtl"]`) for every rule:
  rejected because, at the ES2020 measurement target, they cost 52 bytes gzip
  more than ancestor selectors and erase most of the saving. The documented
  contract already asks for `dir` on the document or a containing element.
  Slider keeps the self match because its `dir` prop lands on the input.
- Inherited custom properties set on `[dir]` elements, which would follow the
  nearest `dir` at any depth: rejected because each rule needs a different
  value, so the rules would become `calc()` expressions over a sign, and
  `styles/tokens.css` can't hold non-token rules for modular imports.

## Consequences

Theme-drawn glyphs mirror wherever an ancestor has `dir="rtl"`, whatever the
language, in every supported target. The compiled aggregate theme at Vite's
default target is 0.99 KB raw and 84 bytes gzip smaller and contains no
language lists. At the ES2020 measurement target it is 3.07 KB raw, 41 bytes
gzip and 38 bytes Brotli smaller. That lets the raw limit return to its value
before PR #169 and roughly doubles the compressed headroom; see
[package size budgets](../package-sizes.md).

An attribute selector can't see the nearest direction the way `:dir()` can. A
`dir="ltr"` region nested inside a right-to-left one keeps these glyphs
mirrored, although its logical-property layout follows its own direction. The
same holds for `dir="auto"` and for direction set only through the CSS
`direction` property. The ActionDisclosure and gallery mirrors from PR #169
already behaved this way. Applications that nest left-to-right regions with
these components inside right-to-left pages need to handle the glyphs
themselves.

Contributors must write direction-specific rules as `[dir="rtl"]` ancestor
selectors; Stylelint enforces the ban on `:dir()`, and the two tests catch a
build that falls back to `lang`.

## Evidence and references

- [Theme direction and forced colors](../../packages/ui-theme/README.md#direction-and-forced-colors)
- [Package size budgets](../package-sizes.md)
- [ADR 0019](0019-library-neutral-internationalization-contract.md)
- [Issue #171](https://github.com/wintermuted/wintermuted-ui/issues/171)
- [wintermuted/corpo#266](https://github.com/wintermuted/corpo/issues/266)
