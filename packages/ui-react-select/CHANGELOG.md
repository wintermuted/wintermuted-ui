## 1.0.1 (2026-12-31)

This was a version bump only for ui-react-select to align it with other projects, there were no code changes.

# 1.0.0 (2026-12-31)

### 🚀 Features

- ⚠️  require Node.js 24 or newer and keep builds green ([#178](https://github.com/wintermuted/wintermuted-ui/pull/178), [#173](https://github.com/wintermuted/wintermuted-ui/issues/173), [#174](https://github.com/wintermuted/wintermuted-ui/issues/174))
- **showcase:** build unified reference foundation and four pilots ([#116](https://github.com/wintermuted/wintermuted-ui/pull/116))

### 🩹 Fixes

- **react-select:** make MultiSelect's status follow the aria-live prop ([#208](https://github.com/wintermuted/wintermuted-ui/pull/208))
- **react-select:** announce MultiSelect's loading and empty-source messages ([#204](https://github.com/wintermuted/wintermuted-ui/pull/204))
- **react-select:** theme MultiSelect menu text and drop an empty menu's listbox role ([#198](https://github.com/wintermuted/wintermuted-ui/pull/198), [#193](https://github.com/wintermuted/wintermuted-ui/issues/193))

### ⚠️  Breaking Changes

- require Node.js 24 or newer and keep builds green  ([#178](https://github.com/wintermuted/wintermuted-ui/pull/178), [#173](https://github.com/wintermuted/wintermuted-ui/issues/173), [#174](https://github.com/wintermuted/wintermuted-ui/issues/174))
  every published package now requires Node.js 24 or newer
  to install, build or server-render. Move development, CI, build images and
  servers to Node.js 24 or 26 before upgrading. Browser requirements,
  imports, exports, CSS classes and tokens don't change. See
  docs/supported-platforms.md#upgrading-from-nodejs-22.

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.4.0 (2026-12-01)

This was a version bump only for ui-react-select to align it with other projects, there were no code changes.

## 0.3.1 (2026-12-01)

This was a version bump only for ui-react-select to align it with other projects, there were no code changes.

## 0.3.0 (2026-12-01)

This was a version bump only for ui-react-select to align it with other projects, there were no code changes.

## 0.2.0 (2026-11-29)

This was a version bump only for ui-react-select to align it with other projects, there were no code changes.

## 0.1.2 (2026-11-29)

### 🚀 Features

- **packages:** ship consumer agent guidance ([#58](https://github.com/wintermuted/wintermuted-ui/pull/58))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.1.1 (2026-11-29)

This was a version bump only for ui-react-select to align it with other projects, there were no code changes.

## 0.1.0 (2026-11-28)

### 🚀 Features

- ⚠️  extract react-select components into standalone package ([#53](https://github.com/wintermuted/wintermuted-ui/pull/53))

### ⚠️  Breaking Changes

- extract react-select components into standalone package  ([#53](https://github.com/wintermuted/wintermuted-ui/pull/53))
  import MultiSelect from @wintermuted/ui-react-select instead of @wintermuted/ui-react/select and install the new package with react-select.

### ❤️ Thank You

- Jameson Nyeholt @wintermuted