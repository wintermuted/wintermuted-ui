## 3.0.1 (2026-12-31)

This was a version bump only for ui-react to align it with other projects, there were no code changes.

# 3.0.0 (2026-12-31)

### 🚀 Features

- **react:** let callers replace the remaining built-in English text ([#194](https://github.com/wintermuted/wintermuted-ui/pull/194), [#170](https://github.com/wintermuted/wintermuted-ui/issues/170))
- ⚠️  require Node.js 24 or newer and keep builds green ([#178](https://github.com/wintermuted/wintermuted-ui/pull/178), [#173](https://github.com/wintermuted/wintermuted-ui/issues/173), [#174](https://github.com/wintermuted/wintermuted-ui/issues/174))
- **ui:** add accessible controlled Pagination (PR 10) ([#125](https://github.com/wintermuted/wintermuted-ui/pull/125))
- **react:** add accessible modal Drawer ([#126](https://github.com/wintermuted/wintermuted-ui/pull/126))
- **showcase:** improve navigation, search and system appearance ([#106](https://github.com/wintermuted/wintermuted-ui/pull/106))
- **showcase:** build unified reference foundation and four pilots ([#116](https://github.com/wintermuted/wintermuted-ui/pull/116))
- extract optional runtime adapters and React components ([#107](https://github.com/wintermuted/wintermuted-ui/pull/107))

### 🩹 Fixes

- **ui-react:** keep ColorPicker hex codes left to right in right-to-left pages ([#295](https://github.com/wintermuted/wintermuted-ui/pull/295))
- **react:** format FacetFilter counts for the locale ([#286](https://github.com/wintermuted/wintermuted-ui/pull/286))
- **react:** let PageHeader's title take any heading level ([#277](https://github.com/wintermuted/wintermuted-ui/pull/277))
- **ui-react:** keep Dialog's title bar out of the landmarks ([#265](https://github.com/wintermuted/wintermuted-ui/pull/265))
- **tooltip:** keep a tooltip off its trigger when no side has room ([#262](https://github.com/wintermuted/wintermuted-ui/pull/262), [#261](https://github.com/wintermuted/wintermuted-ui/issues/261))
- **tooltip:** show tooltips whole in the top layer, past ancestors that clip them ([#254](https://github.com/wintermuted/wintermuted-ui/pull/254))
- **theme:** read code left to right in right-to-left pages ([#259](https://github.com/wintermuted/wintermuted-ui/pull/259))
- **theme:** wrap toggle group buttons that don't fit ([#260](https://github.com/wintermuted/wintermuted-ui/pull/260))
- **theme:** keep right-placed tooltips open while the pointer moves onto them ([#244](https://github.com/wintermuted/wintermuted-ui/pull/244))
- **theme:** wrap card headers and footers so actions aren't cut off ([#248](https://github.com/wintermuted/wintermuted-ui/pull/248))
- **mermaid:** give dark edge labels 4.5:1 contrast without the theme ([#213](https://github.com/wintermuted/wintermuted-ui/pull/213), [#205](https://github.com/wintermuted/wintermuted-ui/issues/205))
- **react-select:** make MultiSelect's status follow the aria-live prop ([#208](https://github.com/wintermuted/wintermuted-ui/pull/208))
- **showcase:** scan every page with axe in CI and fix what it finds ([#203](https://github.com/wintermuted/wintermuted-ui/pull/203))
- **react-select:** announce MultiSelect's loading and empty-source messages ([#204](https://github.com/wintermuted/wintermuted-ui/pull/204))
- **react-select:** theme MultiSelect menu text and drop an empty menu's listbox role ([#198](https://github.com/wintermuted/wintermuted-ui/pull/198), [#193](https://github.com/wintermuted/wintermuted-ui/issues/193))
- **ui-prism:** accept the patched Prism 1.30 peer and update vulnerable dependencies ([#150](https://github.com/wintermuted/wintermuted-ui/pull/150))
- **ci:** keep Pages coverage runners alive and relay preview cleanup ([#145](https://github.com/wintermuted/wintermuted-ui/pull/145))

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

This was a version bump only for ui-react to align it with other projects, there were no code changes.

## 2.2.1 (2026-12-01)

This was a version bump only for ui-react to align it with other projects, there were no code changes.

## 2.2.0 (2026-12-01)

### 🚀 Features

- add Skeleton and loading continuity recipes ([#77](https://github.com/wintermuted/wintermuted-ui/pull/77))
- **react:** add accessible interactive Popover ([#78](https://github.com/wintermuted/wintermuted-ui/pull/78))

### 🩹 Fixes

- **react:** verify native overlays across browser engines ([#82](https://github.com/wintermuted/wintermuted-ui/pull/82))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 2.1.0 (2026-11-29)

### 🚀 Features

- support RTL controls and forced colors ([#73](https://github.com/wintermuted/wintermuted-ui/pull/73))
- **showcase:** add runnable composition recipes ([#72](https://github.com/wintermuted/wintermuted-ui/pull/72))
- **react:** complete native form toolkit ([#69](https://github.com/wintermuted/wintermuted-ui/pull/69))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 2.0.2 (2026-11-29)

### 🚀 Features

- **packages:** ship consumer agent guidance ([#58](https://github.com/wintermuted/wintermuted-ui/pull/58))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 2.0.1 (2026-11-29)

This was a version bump only for ui-react to align it with other projects, there were no code changes.

# 2.0.0 (2026-11-28)

### 🚀 Features

- ⚠️  extract react-select components into standalone package ([#53](https://github.com/wintermuted/wintermuted-ui/pull/53))

### ⚠️  Breaking Changes

- extract react-select components into standalone package  ([#53](https://github.com/wintermuted/wintermuted-ui/pull/53))
  import MultiSelect from @wintermuted/ui-react-select instead of @wintermuted/ui-react/select and install the new package with react-select.

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 1.3.0 (2026-11-27)

### 🚀 Features

- **ui-react:** extend dialog and field compatibility ([#51](https://github.com/wintermuted/wintermuted-ui/pull/51))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 1.2.1 (2026-11-26)

### 🚀 Features

- **ui:** migrate reusable Inventory primitives ([#45](https://github.com/wintermuted/wintermuted-ui/pull/45))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 1.2.0 (2026-11-25)

### 🚀 Features

- **ui-react:** transfer loading actions and action disclosure ([#44](https://github.com/wintermuted/wintermuted-ui/pull/44))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 1.1.0 (2026-11-24)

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