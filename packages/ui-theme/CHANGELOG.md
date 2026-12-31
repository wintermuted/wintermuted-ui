## 3.0.1 (2026-12-31)

This was a version bump only for ui-theme to align it with other projects, there were no code changes.

# 3.0.0 (2026-12-31)

### 🚀 Features

- **theme:** meet WCAG AA contrast for theme text and control borders ([#188](https://github.com/wintermuted/wintermuted-ui/pull/188))
- ⚠️  require Node.js 24 or newer and keep builds green ([#178](https://github.com/wintermuted/wintermuted-ui/pull/178), [#173](https://github.com/wintermuted/wintermuted-ui/issues/173), [#174](https://github.com/wintermuted/wintermuted-ui/issues/174))
- **showcase:** Press palettes and global theme controls ([#127](https://github.com/wintermuted/wintermuted-ui/pull/127))
- **showcase:** add web page and app templates ([#120](https://github.com/wintermuted/wintermuted-ui/pull/120))
- **ui:** add accessible controlled Pagination (PR 10) ([#125](https://github.com/wintermuted/wintermuted-ui/pull/125))
- **react:** add accessible modal Drawer ([#126](https://github.com/wintermuted/wintermuted-ui/pull/126))
- **showcase:** improve navigation, search and system appearance ([#106](https://github.com/wintermuted/wintermuted-ui/pull/106))

### 🩹 Fixes

- **react:** let PageHeader's title take any heading level ([#277](https://github.com/wintermuted/wintermuted-ui/pull/277))
- **theme:** keep the inset focus outline on tab links in a tab-bar Nav ([#274](https://github.com/wintermuted/wintermuted-ui/pull/274))
- **tooltip:** keep a tooltip off its trigger when no side has room ([#262](https://github.com/wintermuted/wintermuted-ui/pull/262), [#261](https://github.com/wintermuted/wintermuted-ui/issues/261))
- **tooltip:** show tooltips whole in the top layer, past ancestors that clip them ([#254](https://github.com/wintermuted/wintermuted-ui/pull/254))
- **gallery:** open the lightbox from a keyboard button into a named modal dialog ([#251](https://github.com/wintermuted/wintermuted-ui/pull/251))
- **theme:** read code left to right in right-to-left pages ([#259](https://github.com/wintermuted/wintermuted-ui/pull/259))
- **theme:** wrap toggle group buttons that don't fit ([#260](https://github.com/wintermuted/wintermuted-ui/pull/260))
- **layout:** keep a stacked sidebar layout and nowrap nav inside the window ([#253](https://github.com/wintermuted/wintermuted-ui/pull/253))
- **showcase:** stop docs bars covering the page at 400% zoom and on phones ([#250](https://github.com/wintermuted/wintermuted-ui/pull/250), [#216](https://github.com/wintermuted/wintermuted-ui/issues/216))
- **theme:** show selected tabs and toggles without relying on colour ([#252](https://github.com/wintermuted/wintermuted-ui/pull/252))
- **theme:** draw a visible, unclipped focus outline on theme controls ([#242](https://github.com/wintermuted/wintermuted-ui/pull/242))
- **theme:** keep right-placed tooltips open while the pointer moves onto them ([#244](https://github.com/wintermuted/wintermuted-ui/pull/244))
- **theme:** take closed toasts out of the Tab order and accessibility tree ([#245](https://github.com/wintermuted/wintermuted-ui/pull/245))
- **theme:** keep danger and selected-tab hover text at 4.5:1 in dark ([#246](https://github.com/wintermuted/wintermuted-ui/pull/246))
- **theme:** outline unchecked switch tracks at 3:1 ([#247](https://github.com/wintermuted/wintermuted-ui/pull/247))
- **theme:** wrap card headers and footers so actions aren't cut off ([#248](https://github.com/wintermuted/wintermuted-ui/pull/248))
- **mermaid:** give dark edge labels 4.5:1 contrast without the theme ([#213](https://github.com/wintermuted/wintermuted-ui/pull/213), [#205](https://github.com/wintermuted/wintermuted-ui/issues/205))
- **showcase:** scan every page with axe in CI and fix what it finds ([#203](https://github.com/wintermuted/wintermuted-ui/pull/203))
- **theme:** give paragraphs inside SVG the primary text color ([#206](https://github.com/wintermuted/wintermuted-ui/pull/206))
- **theme:** give placeholders a text color that meets 4.5:1 ([#199](https://github.com/wintermuted/wintermuted-ui/pull/199), [#189](https://github.com/wintermuted/wintermuted-ui/issues/189))
- **theme:** give axe a solid page background and theme unclassed dark buttons ([#190](https://github.com/wintermuted/wintermuted-ui/pull/190), [#161](https://github.com/wintermuted/wintermuted-ui/issues/161), [#162](https://github.com/wintermuted/wintermuted-ui/issues/162))
- **theme:** flag the remaining physical values and cover the top bar ([#192](https://github.com/wintermuted/wintermuted-ui/pull/192), [#172](https://github.com/wintermuted/wintermuted-ui/issues/172))
- **theme:** mirror right to left by dir, not lang ([#191](https://github.com/wintermuted/wintermuted-ui/pull/191), [#171](https://github.com/wintermuted/wintermuted-ui/issues/171))

### ⚠️  Breaking Changes

- require Node.js 24 or newer and keep builds green  ([#178](https://github.com/wintermuted/wintermuted-ui/pull/178), [#173](https://github.com/wintermuted/wintermuted-ui/issues/173), [#174](https://github.com/wintermuted/wintermuted-ui/issues/174))
  every published package now requires Node.js 24 or newer
  to install, build or server-render. Move development, CI, build images and
  servers to Node.js 24 or 26 before upgrading. Browser requirements,
  imports, exports, CSS classes and tokens don't change. See
  docs/supported-platforms.md#upgrading-from-nodejs-22.

### ❤️ Thank You

- Jameson Nyeholt @wintermuted
- wintermuted @wintermuted

## 2.3.0 (2026-12-01)

### 🚀 Features

- **theme:** add opt-in editorial label typography ([#96](https://github.com/wintermuted/wintermuted-ui/pull/96))
- **theme:** add opt-in heading permalinks ([#97](https://github.com/wintermuted/wintermuted-ui/pull/97))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 2.2.1 (2026-12-01)

### 🚀 Features

- **theme:** export portable DTCG design tokens ([#91](https://github.com/wintermuted/wintermuted-ui/pull/91))
- **theme:** add opt-in gallery media viewer styles ([#90](https://github.com/wintermuted/wintermuted-ui/pull/90))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 2.2.0 (2026-12-01)

### 🚀 Features

- **theme:** add opt-in nested side navigation ([#89](https://github.com/wintermuted/wintermuted-ui/pull/89))
- **storybook:** expand WCAG accessibility state coverage ([#87](https://github.com/wintermuted/wintermuted-ui/pull/87))
- **storybook:** add content stress and reflow scenarios ([#81](https://github.com/wintermuted/wintermuted-ui/pull/81))
- add Skeleton and loading continuity recipes ([#77](https://github.com/wintermuted/wintermuted-ui/pull/77))
- **react:** add accessible interactive Popover ([#78](https://github.com/wintermuted/wintermuted-ui/pull/78))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 2.1.0 (2026-11-29)

### 🚀 Features

- support RTL controls and forced colors ([#73](https://github.com/wintermuted/wintermuted-ui/pull/73))
- **showcase:** add isolated theme playground ([#70](https://github.com/wintermuted/wintermuted-ui/pull/70))
- **react:** complete native form toolkit ([#69](https://github.com/wintermuted/wintermuted-ui/pull/69))
- **theme:** add scoped compact and comfortable density presets ([#67](https://github.com/wintermuted/wintermuted-ui/pull/67))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 2.0.2 (2026-11-29)

### 🚀 Features

- **packages:** ship consumer agent guidance ([#58](https://github.com/wintermuted/wintermuted-ui/pull/58))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 2.0.1 (2026-11-29)

This was a version bump only for ui-theme to align it with other projects, there were no code changes.

# 2.0.0 (2026-11-28)

### 🚀 Features

- ⚠️  extract react-select components into standalone package ([#53](https://github.com/wintermuted/wintermuted-ui/pull/53))

### ⚠️  Breaking Changes

- extract react-select components into standalone package  ([#53](https://github.com/wintermuted/wintermuted-ui/pull/53))
  import MultiSelect from @wintermuted/ui-react-select instead of @wintermuted/ui-react/select and install the new package with react-select.

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 1.0.4 (2026-11-26)

### 🚀 Features

- **ui:** migrate reusable Inventory primitives ([#45](https://github.com/wintermuted/wintermuted-ui/pull/45))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 1.0.3 (2026-11-25)

### 🚀 Features

- **ui-react:** transfer loading actions and action disclosure ([#44](https://github.com/wintermuted/wintermuted-ui/pull/44))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 1.0.2 (2026-11-24)

### 🚀 Features

- **ui-react:** transfer nine context-free UI components ([#41](https://github.com/wintermuted/wintermuted-ui/pull/41))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 1.0.1 (2026-11-24)

### 🩹 Fixes

- release all packages after typed TSX migration ([#39](https://github.com/wintermuted/wintermuted-ui/pull/39))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

# 1.0.0 (2026-11-23)

### 🚀 Features

- ⚠️  make ui-theme React-free in 1.0 ([#34](https://github.com/wintermuted/wintermuted-ui/pull/34))

### ⚠️  Breaking Changes

- make ui-theme React-free in 1.0  ([#34](https://github.com/wintermuted/wintermuted-ui/pull/34))
  ui-theme/react, ui-theme/react/select, and ui-theme/theme are removed. Use ui-react, ui-react/select, and ui-react/theme instead.

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.22.0 (2026-11-22)

### 🚀 Features

- migrate to Nx npm-workspaces monorepo ([#33](https://github.com/wintermuted/wintermuted-ui/pull/33))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted