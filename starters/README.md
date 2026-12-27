# Minimal consumer starters

Copy **one complete directory** into a new project outside this checkout. These
are standalone applications, not npm workspaces or published packages. They use
public npm exports only; no private root, source aliases, Nx, or linked workspace
is needed.

| Directory  | Baseline                                                                                   | Run after installation           |
| ---------- | ------------------------------------------------------------------------------------------ | -------------------------------- |
| `css-only` | Semantic HTML, fixed light theme, native button behavior; no React                         | `npm run dev`                    |
| `react`    | Client React, explicit CSS, theme initialization before mounting                           | `npm run dev`                    |
| `ssr`      | Node HTTP server, Vite client assets, nonce-bearing pre-CSS bootstrap, root-only hydration | `npm run build` then `npm start` |

## Copy and install

For example, from this checkout in PowerShell (choose a destination that does not
already exist):

```powershell
Copy-Item -Recurse .\starters\react C:\code\my-wintermuted-app
```

Then in the copied directory:

```powershell
Set-Location C:\code\my-wintermuted-app
npm install
npm run dev
```

Use Node.js **24 or newer** and npm 10 or newer. The manifests use the
repository's 2.0.2 library baseline and Vite 8 tooling, **not proof of npm
publication**. Before installing, check published versions and peer requirements:

```powershell
npm view @wintermuted/ui-theme versions --json
npm view @wintermuted/ui-react versions --json
npm view @wintermuted/ui-react@2.0.2 peerDependencies dependencies exports --json
npm view vite@8.3.8 engines --json
```

If a specified release is unavailable, deliberately choose published versions
with the same exports/contracts and update the copied manifest. Do not substitute
a GitHub monorepo URL or `src` path. React starters explicitly install compatible
React 18.3 peers; React 19 is also supported by the library. They do not use
searchable selection, so neither `ui-react-select` nor react-select is required.
See the [consumer guide](../docs/agent-usage.md) if adding that adapter.

The first external install creates that project's lockfile; commit it and use
`npm ci` thereafter. Do not install these templates in place, add them to root
workspaces, or commit nested lockfiles here. Contributors install at the monorepo
root. CI copies the directories to temporary external consumers, substitutes
packed **compiled** library artifacts, builds all three, and checks SSR hydration
with React 18 and 19. Those checks do not establish that npm releases exist.

## CSS-only

`main.js` imports the aggregate stylesheet and supplies the native button's
application-owned behavior. `index.html` sets `data-theme="light"`; `app.css` sets
the matching color scheme. No preference persistence or automatic OS following
is implied. CSS alone has no theme initialization runtime and needs no React.
Change both values if choosing a fixed dark baseline.

## Client React

`main.js` loads CSS explicitly, calls `initTheme` with the application's storage
key, and then mounts the single `ThemeProvider`. `app.js` contains a working
counter and labeled `ThemeSelect`. The provider persists selections and follows
System preferences. This client-rendered baseline initializes before React
mounts, **not before CSS first paint**; choose SSR if first-paint theme selection
is required. Vite needs no JSX plugin because these small JavaScript applications
use React's `createElement`; replace it with your preferred JSX/TypeScript tooling
in your own application.

## SSR

Inside the copied `ssr` directory:

```powershell
npm install
npm run build
npm start
```

Open `http://127.0.0.1:3000`. Rebuild after changing client code; there is no SSR
development/HMR framework. `PORT` can select another port. The server deliberately
binds to loopback; production hosting, routing, TLS, caching, and process
management are application responsibilities.

`vite.config.js` builds `client.js` and emits an asset manifest. `server.mjs`
reads it at startup, serves only listed build assets, and renders the shared
`app.js` with `react-dom/server`. Missing builds/assets fail explicitly. Theme CSS
comes from the client import and manifest, never a guessed filename or
`node_modules` URL.

Each HTML response gets a fresh cryptographic CSP nonce. `document.js` emits
`getThemeScript(storageKey)` in a synchronous classic head script **before every
stylesheet**, then a nonced module client entry. The response CSP authorizes that
nonce and same-origin assets, blocks objects/framing, and permits inline **style
attributes** needed for document `color-scheme` and component styling; it does not
allow arbitrary inline scripts or style elements. Tighten/extend policy for your
own application requirements rather than removing CSP.

Only `#root` is hydrated. Bootstrap modifies the document root outside that
boundary. The counter's first markup is deterministic; preference-dependent
`ThemeProvider`/`ThemeSelect` appear only after mount. `theme-config.js` supplies
the same storage key to server bootstrap, client initialization, and provider.
No hydration-warning suppression is used. Frameworks hydrating the entire
document need their own supported head/hydration integration.

For larger compositions, use the existing [task-oriented recipes](../docs/recipes.md)
and installed package declarations rather than copying library implementations.
