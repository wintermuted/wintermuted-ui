## 0.14.1 (2027-01-01)

This was a version bump only for showcase to align it with other projects, there were no code changes.

## 0.14.0 (2026-12-31)

### 🚀 Features

- **showcase:** add shared footer app switcher ([#333](https://github.com/wintermuted/wintermuted-ui/pull/333))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.13.1 (2026-12-31)

### 🚀 Features

- **showcase:** serve robots.txt and a sitemap ([#325](https://github.com/wintermuted/wintermuted-ui/pull/325))
- **hosting:** deploy the documentation to Cloudflare Workers ([#311](https://github.com/wintermuted/wintermuted-ui/pull/311))
- **hosting:** add the Cloudflare Worker config for wintermuted-ui.jnyeholt.io ([#309](https://github.com/wintermuted/wintermuted-ui/pull/309))
- **a11y:** add the WCAG checks badge and the accessibility statement ([#263](https://github.com/wintermuted/wintermuted-ui/pull/263))
- **theme:** meet WCAG AA contrast for theme text and control borders ([#188](https://github.com/wintermuted/wintermuted-ui/pull/188))
- **react:** let callers replace the remaining built-in English text ([#194](https://github.com/wintermuted/wintermuted-ui/pull/194), [#170](https://github.com/wintermuted/wintermuted-ui/issues/170))
- **storybook:** add reusable composition stress scenarios ([#104](https://github.com/wintermuted/wintermuted-ui/pull/104))
- **showcase:** add link previews and serve the Pages root ([#134](https://github.com/wintermuted/wintermuted-ui/pull/134))
- **showcase:** Press palettes and global theme controls ([#127](https://github.com/wintermuted/wintermuted-ui/pull/127))
- **showcase:** add web page and app templates ([#120](https://github.com/wintermuted/wintermuted-ui/pull/120))
- **ui:** add accessible controlled Pagination (PR 10) ([#125](https://github.com/wintermuted/wintermuted-ui/pull/125))
- **react:** add accessible modal Drawer ([#126](https://github.com/wintermuted/wintermuted-ui/pull/126))
- **showcase:** expose accessible site-wide search ([#123](https://github.com/wintermuted/wintermuted-ui/pull/123))
- **showcase:** integrate React guides and refine docs navigation ([#121](https://github.com/wintermuted/wintermuted-ui/pull/121))
- **showcase:** generate a version-local documentation search index ([#118](https://github.com/wintermuted/wintermuted-ui/pull/118))
- **showcase:** improve navigation, search and system appearance ([#106](https://github.com/wintermuted/wintermuted-ui/pull/106))
- **showcase:** build unified reference foundation and four pilots ([#116](https://github.com/wintermuted/wintermuted-ui/pull/116))
- **showcase:** add reusable in-page navigation ([#115](https://github.com/wintermuted/wintermuted-ui/pull/115))
- extract optional runtime adapters and React components ([#107](https://github.com/wintermuted/wintermuted-ui/pull/107))

### 🩹 Fixes

- **showcase:** show Overworld's app as Go By Transit ([#323](https://github.com/wintermuted/wintermuted-ui/pull/323))
- **showcase:** point Overworld at go-by-transit.jnyeholt.io ([#322](https://github.com/wintermuted/wintermuted-ui/pull/322))
- **showcase:** point Game of Life at game-of-life.jnyeholt.io ([#313](https://github.com/wintermuted/wintermuted-ui/pull/313))
- **showcase:** follow the host's redirects in the docs version picker ([#314](https://github.com/wintermuted/wintermuted-ui/pull/314), [#312](https://github.com/wintermuted/wintermuted-ui/issues/312))
- **showcase:** point Icon Builder at icon-builder.jnyeholt.io ([#310](https://github.com/wintermuted/wintermuted-ui/pull/310))
- **docs:** set the documentation URL once and plan the old address ([#307](https://github.com/wintermuted/wintermuted-ui/pull/307), [#305](https://github.com/wintermuted/wintermuted-ui/issues/305))
- **showcase:** build the showcase and Storybook for any host ([#306](https://github.com/wintermuted/wintermuted-ui/pull/306), [#304](https://github.com/wintermuted/wintermuted-ui/issues/304))
- **showcase:** link the Pages root to the showcase without a meta refresh ([#301](https://github.com/wintermuted/wintermuted-ui/pull/301))
- **react:** let PageHeader's title take any heading level ([#277](https://github.com/wintermuted/wintermuted-ui/pull/277))
- **ui-react:** keep Dialog's title bar out of the landmarks ([#265](https://github.com/wintermuted/wintermuted-ui/pull/265))
- **showcase:** drop tab roles from the static legacy Tab Bar sample ([#267](https://github.com/wintermuted/wintermuted-ui/pull/267))
- **showcase:** give every page one h1, ordered headings and distinct landmarks ([#271](https://github.com/wintermuted/wintermuted-ui/pull/271))
- **showcase:** keep every palette's text, code and status colors readable ([#273](https://github.com/wintermuted/wintermuted-ui/pull/273))
- **showcase:** give the Mermaid diagrams text alternatives ([#268](https://github.com/wintermuted/wintermuted-ui/pull/268))
- **showcase:** stop demo spinners and skeletons within 5 seconds ([#269](https://github.com/wintermuted/wintermuted-ui/pull/269))
- **showcase:** announce the disclosure example's review count ([#266](https://github.com/wintermuted/wintermuted-ui/pull/266))
- **tooltip:** show tooltips whole in the top layer, past ancestors that clip them ([#254](https://github.com/wintermuted/wintermuted-ui/pull/254))
- **gallery:** open the lightbox from a keyboard button into a named modal dialog ([#251](https://github.com/wintermuted/wintermuted-ui/pull/251))
- **theme:** read code left to right in right-to-left pages ([#259](https://github.com/wintermuted/wintermuted-ui/pull/259))
- **theme:** wrap toggle group buttons that don't fit ([#260](https://github.com/wintermuted/wintermuted-ui/pull/260))
- **layout:** keep a stacked sidebar layout and nowrap nav inside the window ([#253](https://github.com/wintermuted/wintermuted-ui/pull/253))
- **showcase:** reflow the stress recipe and the app shell's table at 320 px ([#255](https://github.com/wintermuted/wintermuted-ui/pull/255))
- **showcase:** stop docs bars covering the page at 400% zoom and on phones ([#250](https://github.com/wintermuted/wintermuted-ui/pull/250), [#216](https://github.com/wintermuted/wintermuted-ui/issues/216))
- **theme:** show selected tabs and toggles without relying on colour ([#252](https://github.com/wintermuted/wintermuted-ui/pull/252))
- **theme:** draw a visible, unclipped focus outline on theme controls ([#242](https://github.com/wintermuted/wintermuted-ui/pull/242))
- **showcase:** keep home page focus outlines inside their clipping containers ([#243](https://github.com/wintermuted/wintermuted-ui/pull/243))
- **theme:** take closed toasts out of the Tab order and accessibility tree ([#245](https://github.com/wintermuted/wintermuted-ui/pull/245))
- **theme:** outline unchecked switch tracks at 3:1 ([#247](https://github.com/wintermuted/wintermuted-ui/pull/247))
- **theme:** wrap card headers and footers so actions aren't cut off ([#248](https://github.com/wintermuted/wintermuted-ui/pull/248))
- stop the page scrolling behind the mobile docs navigation ([#10](https://github.com/wintermuted/wintermuted-ui/pull/10))
- **showcase:** drop the Mermaid edge-label workaround now the theme fixes it ([#209](https://github.com/wintermuted/wintermuted-ui/pull/209))
- **showcase:** scan every page with axe in CI and fix what it finds ([#203](https://github.com/wintermuted/wintermuted-ui/pull/203))
- **ui-prism:** accept the patched Prism 1.30 peer and update vulnerable dependencies ([#150](https://github.com/wintermuted/wintermuted-ui/pull/150))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted
- wintermuted @wintermuted

## 0.13.0 (2026-12-02)

### 🚀 Features

- **showcase:** add intent-based component discovery ([#103](https://github.com/wintermuted/wintermuted-ui/pull/103))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.12.0 (2026-12-01)

### 🚀 Features

- **showcase:** add portable theme presets and documentation version switching ([#100](https://github.com/wintermuted/wintermuted-ui/pull/100))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.11.0 (2026-12-01)

### 🚀 Features

- **theme:** add opt-in editorial label typography ([#96](https://github.com/wintermuted/wintermuted-ui/pull/96))
- **theme:** add opt-in heading permalinks ([#97](https://github.com/wintermuted/wintermuted-ui/pull/97))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.10.2 (2026-12-01)

This was a version bump only for showcase to align it with other projects, there were no code changes.

## 0.10.1 (2026-12-01)

### 🚀 Features

- **theme:** add opt-in gallery media viewer styles ([#90](https://github.com/wintermuted/wintermuted-ui/pull/90))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.10.0 (2026-12-01)

### 🚀 Features

- **theme:** add opt-in nested side navigation ([#89](https://github.com/wintermuted/wintermuted-ui/pull/89))
- **storybook:** expand WCAG accessibility state coverage ([#87](https://github.com/wintermuted/wintermuted-ui/pull/87))
- **storybook:** add content stress and reflow scenarios ([#81](https://github.com/wintermuted/wintermuted-ui/pull/81))
- add Skeleton and loading continuity recipes ([#77](https://github.com/wintermuted/wintermuted-ui/pull/77))
- **react:** add accessible interactive Popover ([#78](https://github.com/wintermuted/wintermuted-ui/pull/78))

### 🩹 Fixes

- **react:** verify native overlays across browser engines ([#82](https://github.com/wintermuted/wintermuted-ui/pull/82))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.9.0 (2026-11-29)

### 🚀 Features

- support RTL controls and forced colors ([#73](https://github.com/wintermuted/wintermuted-ui/pull/73))
- **showcase:** add runnable composition recipes ([#72](https://github.com/wintermuted/wintermuted-ui/pull/72))
- **showcase:** add isolated theme playground ([#70](https://github.com/wintermuted/wintermuted-ui/pull/70))
- **react:** complete native form toolkit ([#69](https://github.com/wintermuted/wintermuted-ui/pull/69))
- **theme:** add scoped compact and comfortable density presets ([#67](https://github.com/wintermuted/wintermuted-ui/pull/67))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.8.0 (2026-11-29)

### 🚀 Features

- **showcase:** generate validated modular CSS import snippets ([#65](https://github.com/wintermuted/wintermuted-ui/pull/65))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.7.0 (2026-11-29)

This was a version bump only for showcase to align it with other projects, there were no code changes.

## 0.6.0 (2026-11-29)

### 🚀 Features

- **showcase:** preserve verified versioned agent documentation ([#63](https://github.com/wintermuted/wintermuted-ui/pull/63))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.5.1 (2026-11-29)

This was a version bump only for showcase to align it with other projects, there were no code changes.

## 0.5.0 (2026-11-29)

### 🚀 Features

- **showcase:** generate agent component selection catalog ([#57](https://github.com/wintermuted/wintermuted-ui/pull/57))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.4.0 (2026-11-29)

### 🚀 Features

- **showcase:** add task-oriented agent recipes ([#56](https://github.com/wintermuted/wintermuted-ui/pull/56))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.3.2 (2026-11-28)

### 🚀 Features

- **showcase:** publish agent-readable documentation ([#55](https://github.com/wintermuted/wintermuted-ui/pull/55))
- ⚠️  extract react-select components into standalone package ([#53](https://github.com/wintermuted/wintermuted-ui/pull/53))

### ⚠️  Breaking Changes

- extract react-select components into standalone package  ([#53](https://github.com/wintermuted/wintermuted-ui/pull/53))
  import MultiSelect from @wintermuted/ui-react-select instead of @wintermuted/ui-react/select and install the new package with react-select.

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.3.1 (2026-11-27)

### 🚀 Features

- **ui-react:** extend dialog and field compatibility ([#51](https://github.com/wintermuted/wintermuted-ui/pull/51))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.3.0 (2026-11-26)

### 🚀 Features

- **storybook:** compose external project catalogs ([#48](https://github.com/wintermuted/wintermuted-ui/pull/48))
- **showcase:** add public project gallery with app icons ([#47](https://github.com/wintermuted/wintermuted-ui/pull/47))
- **ui:** migrate reusable Inventory primitives ([#45](https://github.com/wintermuted/wintermuted-ui/pull/45))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.2.3 (2026-11-25)

### 🚀 Features

- **ui-react:** transfer loading actions and action disclosure ([#44](https://github.com/wintermuted/wintermuted-ui/pull/44))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.2.2 (2026-11-24)

### 🚀 Features

- **ui-react:** transfer nine context-free UI components ([#41](https://github.com/wintermuted/wintermuted-ui/pull/41))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.2.1 (2026-11-24)

### 🩹 Fixes

- release all packages after typed TSX migration ([#39](https://github.com/wintermuted/wintermuted-ui/pull/39))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted

## 0.2.0 (2026-11-23)

### 🚀 Features

- **showcase:** shared static layouts and organized sources ([#37](https://github.com/wintermuted/wintermuted-ui/pull/37))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted
- wintermuted @wintermuted

## 0.1.0 (2026-11-23)

### 🚀 Features

- **showcase:** version the static docs package with Nx ([#36](https://github.com/wintermuted/wintermuted-ui/pull/36))

### ❤️ Thank You

- Jameson Nyeholt @wintermuted