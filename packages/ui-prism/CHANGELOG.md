## 0.1.1 (2026-12-31)

This was a version bump only for ui-prism to align it with other projects, there were no code changes.

## 0.1.0 (2026-12-31)

### 🚀 Features

- ⚠️  require Node.js 24 or newer and keep builds green ([#178](https://github.com/wintermuted/wintermuted-ui/pull/178), [#173](https://github.com/wintermuted/wintermuted-ui/issues/173), [#174](https://github.com/wintermuted/wintermuted-ui/issues/174))
- extract optional runtime adapters and React components ([#107](https://github.com/wintermuted/wintermuted-ui/pull/107))

### 🩹 Fixes

- **ui-prism:** accept the patched Prism 1.30 peer and update vulnerable dependencies ([#150](https://github.com/wintermuted/wintermuted-ui/pull/150))

### ⚠️  Breaking Changes

- require Node.js 24 or newer and keep builds green  ([#178](https://github.com/wintermuted/wintermuted-ui/pull/178), [#173](https://github.com/wintermuted/wintermuted-ui/issues/173), [#174](https://github.com/wintermuted/wintermuted-ui/issues/174))
  every published package now requires Node.js 24 or newer
  to install, build or server-render. Move development, CI, build images and
  servers to Node.js 24 or 26 before upgrading. Browser requirements,
  imports, exports, CSS classes and tokens don't change. See
  docs/supported-platforms.md#upgrading-from-nodejs-22.

### ❤️ Thank You

- Jameson Nyeholt @wintermuted