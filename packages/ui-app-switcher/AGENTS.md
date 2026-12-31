# Consumer reference: app switcher

Import `defineAppSwitcher` from `@wintermuted/ui-app-switcher` and call it once at startup.
Put `<wm-app-switcher label="…">` first in the app's footer, with a translated label.
Don't copy the app list into an app: the element has one, and refreshes it from jnyeholt.io.
Add `built-in-only` in an app that promises to make no network requests.
Style it with `::part(button)` and `::part(list)`. See README for the complete contract.
