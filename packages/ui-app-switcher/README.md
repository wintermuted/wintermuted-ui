# `@wintermuted/ui-app-switcher`

A grid-icon button for an app's footer that opens a popup list of apps above it. Place it first in
the footer, at its left.
It's a custom element, so it works in any framework or none, and it has no dependencies.

## Install

```sh
npm install @wintermuted/ui-app-switcher
```

## Use

```js
import { defineAppSwitcher } from "@wintermuted/ui-app-switcher";

defineAppSwitcher();
```

```html
<wm-app-switcher label="Apps"></wm-app-switcher>
```

| Attribute       | Effect                                                                   |
| --------------- | ------------------------------------------------------------------------ |
| `label`         | The accessible name of the button and list. Translate it. Default `Apps` |
| `built-in-only` | Shows only the built-in list, and makes no request                       |

The app the reader is in, matched by host name, has `aria-current`. A link to
<https://jnyeholt.io/> follows the app list, even when the live list is unavailable. Links open in
the same tab.

The popup is non-modal, scrolls when necessary and uses the native Popover API where available.
Without that API it uses fixed positioning, which can be clipped by a transformed ancestor. Without
CSS anchor positioning it opens in the window's bottom corner.
Opening it leaves focus on the button. Escape returns focus to the button; clicking or moving focus
outside closes the popup without moving focus. The switcher stops
propagation of its button's Space and Enter keys and its links' Enter key, without preventing their
native actions. Applications with global keyboard shortcuts should also ignore events whose
`composedPath()` contains `wm-app-switcher`: outside its shadow root, the event target is the custom
element rather than the focused button or link. This applies to capture-phase listeners as well.

In React 19, declare the element for TypeScript once in the app:

```ts
import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "wm-app-switcher": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        label: string;
        "built-in-only"?: boolean;
      };
    }
  }
}
```

## Where the list comes from

Each version has a built-in list, so the switcher works offline. The first time the button is
focused, pointed at or pressed, it reads <https://jnyeholt.io/apps.json>, so a new app appears in
every app without a release. If that fails, the available list stays, a warning is logged,
and the next interaction retries.

It uses an entry only if its address is an https one on jnyeholt.io, and an icon only if it's a
base64 SVG data URL, which it shows as an image, so scripts in it can't run. An app with a content
security policy must allow `connect-src https://jnyeholt.io`, `img-src data:` and inline styles.

To update the built-in list before a release:

```sh
node packages/ui-app-switcher/update-apps.mjs
```

## Style

It uses the `--wm-*` colors, spacing and radii of `@wintermuted/ui-theme` when the page has them, in
light and dark, and system colors otherwise. Style `::part(button)` and `::part(list)` to change it.
