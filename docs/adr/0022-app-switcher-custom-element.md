# 0022: Link the jnyeholt.io apps with a shared custom element

- Status: Proposed
- Date: 2026-12-30
- Supersedes: None
- Superseded by: None
- Kind: New decision
- Implementation evidence: This change

## Context

Every app on jnyeholt.io should have a menu in its footer that lists all the apps, with their icons.
The apps don't share a stack: they use different major versions of `ui-theme`, and some don't use
React. The list changes whenever an app goes live, and `data/apps.json` in the `jnyeholt.io`
repository is its source.

## Decision

We will publish the menu as `@wintermuted/ui-app-switcher`, a custom element with no dependencies.

- It has the list built in, and replaces it with `https://jnyeholt.io/apps.json` when the reader
  first uses the button. A page load makes no request, and the menu works offline.
- Icons are SVG data URLs in the list, so showing them needs no other request. The element shows
  them as images, so scripts in them can't run.
- It accepts only https addresses on jnyeholt.io and its subdomains.
- Its styles are in a shadow root. They read `--wm-*` tokens, and fall back to system colors.
- The app passes a translated label for the grid-icon trigger. The list is a popup above it, as on
  jnyeholt.io.

## Alternatives considered

- A `ui-react` component would leave out the apps without React, and would make the others upgrade
  `ui-react` first.
- A script hosted on jnyeholt.io would need no releases, but every app would run code from another
  origin, and would lose its menu when that origin is down.
- A copy of the list in each app would need a change in every app for each new one.

## Consequences

- A new app appears in every menu once jnyeholt.io deploys.
- The built-in list goes stale until someone runs `packages/ui-app-switcher/update-apps.mjs` and
  releases. That matters only offline or if jnyeholt.io is down.
- The package is a new npm name, so it needs its own publication authorization. Until then, apps
  install a tarball committed to their repository.

## Evidence and references

- [Package README](../../packages/ui-app-switcher/README.md)
- [ADR 0003](0003-framework-independent-css-theme.md), the theme's independence from React
- [wintermuted/jnyeholt.io#19](https://github.com/wintermuted/jnyeholt.io/pull/19), which publishes the list
