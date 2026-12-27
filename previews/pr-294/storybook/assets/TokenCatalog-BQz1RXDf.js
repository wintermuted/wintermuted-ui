import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-BL2YPbr1.js";var n;function r(){return(r=e((()=>{n=`/* Shared Wintermuted UI theme tokens. */

/* In both themes, text tokens meet 4.5:1 and --wm-color-border-strong meets 3:1 on every
   surface token; tests/theme-contrast.test.js checks the pairs. --wm-color-warning and
   --wm-control-on are fills: use --wm-color-warning-text and --wm-control-on-text for text.
   --wm-color-text-faint is below 4.5:1 and is only for decoration, such as list bullets. */

:root {
  --wm-space-1: 0.25rem;
  --wm-space-2: 0.5rem;
  --wm-space-3: 0.75rem;
  --wm-space-4: 1rem;
  --wm-space-5: 1.25rem;
  --wm-space-6: 1.5rem;
  --wm-text-sm: 0.875rem;
  --wm-control-height: 2.75rem;
  --wm-dialog-width: 36rem;
  --wm-dialog-backdrop: rgb(0 0 0 / 55%);
  --wm-layer-popup: 20;
  --wm-layer-tooltip: 30;
  --wm-font-sans:
    "Inter", "Sohne", "Söhne", system-ui, -apple-system, "Segoe UI", helvetica, arial, sans-serif;
  --wm-font-heading: initial;
  --wm-font-mono: "SF Mono", "Fira Code", "Cascadia Code", menlo, monospace;
  --wm-color-text: #0d0d0d;
  --wm-color-bg: #fff;
  --wm-color-surface: rgb(255 255 255 / 86%);
  --wm-color-surface-solid: #fbfbfb;
  --wm-color-surface-muted: #f7f7f7;
  --wm-color-surface-strong: #efefef;
  --wm-color-text-secondary: #353535;
  --wm-color-text-muted: #666;
  --wm-color-text-faint: #8e8e8e;
  --wm-color-border: #e5e5e5;
  --wm-color-border-strong: #888;
  --wm-color-link-underline: #d1d1d1;
  --wm-color-accent: #2a4a8a;
  --wm-color-accent-soft: #f0f4ff;
  --wm-color-accent-border: #d8e0f0;
  --wm-color-success: #137333;
  --wm-color-success-soft: #e6f4ea;
  --wm-color-success-border: #cfe6d4;
  --wm-color-warning: #ea8600;
  --wm-color-warning-text: #946000;
  --wm-color-warning-soft: #fff7e0;
  --wm-color-warning-border: #f6d28b;
  --wm-color-danger: #c5221f;
  --wm-color-danger-soft: #fce8e6;
  --wm-color-danger-border: #f4c3c1;
  --wm-control-on: #0285ff;
  --wm-control-on-text: #06c;
  --wm-control-off: #d2d2d2;
  --wm-control-thumb: #fff;
  --wm-shadow-soft: 0 18px 40px -30px rgb(13 13 13 / 28%);
  --wm-radius-xs: 4px;
  --wm-radius-base: 8px;
  --wm-radius-sm: 10px;
  --wm-radius-md: 16px;
  --wm-radius-lg: 24px;
  --wm-radius-pill: 999px;
}

/* Density is inherited independently of color theme; no initialization is needed. */
[data-density="compact"] {
  --wm-control-height: 2.25rem;
  --wm-control-padding-block: 0.25rem;
  --wm-control-padding-inline: 0.5rem;
  --wm-button-padding-block: 0.35rem;
  --wm-button-padding-inline: 0.75rem;
  --wm-table-cell-padding-block: 0.5rem;
  --wm-table-cell-padding-inline: 0.75rem;
  --wm-menu-item-height: 2rem;
  --wm-menu-padding: 0.25rem;
  --wm-density-gap: 0.25rem;
}

[data-density="comfortable"] {
  --wm-control-height: 3rem;
  --wm-control-padding-block: 0.625rem;
  --wm-control-padding-inline: 1rem;
  --wm-button-padding-block: 0.85rem;
  --wm-button-padding-inline: 1.25rem;
  --wm-table-cell-padding-block: 1rem;
  --wm-table-cell-padding-inline: 1.25rem;
  --wm-menu-item-height: 2.75rem;
  --wm-menu-padding: 0.5rem;
  --wm-density-gap: 0.75rem;
}

/* Invalid custom-property values deliberately restore each component's fallback. */
[data-density="default"] {
  --wm-control-height: 2.75rem;
  --wm-control-padding-block: initial;
  --wm-control-padding-inline: initial;
  --wm-button-padding-block: initial;
  --wm-button-padding-inline: initial;
  --wm-table-cell-padding-block: initial;
  --wm-table-cell-padding-inline: initial;
  --wm-menu-item-height: initial;
  --wm-menu-padding: initial;
  --wm-density-gap: initial;
}

[data-theme="dark"] {
  --wm-color-text: #e0e0e0;
  --wm-color-bg: #141414;
  --wm-color-surface: rgb(28 28 28 / 88%);
  --wm-color-surface-solid: #1c1c1c;
  --wm-color-surface-muted: #181818;
  --wm-color-surface-strong: #202020;
  --wm-color-text-secondary: #b8b8b8;
  --wm-color-text-muted: #909090;
  --wm-color-text-faint: #666;
  --wm-color-border: #2e2e2e;
  --wm-color-border-strong: #6c6c6c;
  --wm-color-link-underline: #444;
  --wm-color-accent: #7aa0e8;
  --wm-color-accent-soft: #1a2240;
  --wm-color-accent-border: #2a3560;
  --wm-color-success: #78d49a;
  --wm-color-success-soft: #132719;
  --wm-color-success-border: #21452c;
  --wm-color-warning: #ffb95a;
  --wm-color-warning-text: #ffb95a;
  --wm-color-warning-soft: #35250f;
  --wm-color-warning-border: #5e441d;
  --wm-color-danger: #ff978f;
  --wm-color-danger-soft: #351615;
  --wm-color-danger-border: #5d2623;
  --wm-control-on: #0285ff;
  --wm-control-on-text: #0a8aff;
  --wm-control-off: #414141;
  --wm-control-thumb: #dcdcdc;
}
`})))()}var i;function a(){return(a=e((()=>{i=`/* Base document and element styles. */

*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  font-size: 16px;
  text-size-adjust: 100%;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body {
  margin: 0;
  font-family: var(--wm-font-sans);
  color: var(--wm-color-text);

  /* Solid, so axe can measure text contrast on the page background. */
  background: var(--wm-color-bg);
  line-height: 1.6;
  transition:
    color 0.2s ease,
    background 0.2s ease;
}

::selection {
  background: var(--wm-color-accent-soft);
}

a {
  color: var(--wm-color-text);
  text-decoration: underline;
  text-decoration-color: var(--wm-color-link-underline);
  text-underline-offset: 0.15em;
  transition:
    text-decoration-color 0.15s ease,
    color 0.2s ease;
}

a:hover {
  text-decoration-color: var(--wm-color-text);
}

button,
input,
select,
textarea {
  font: inherit;
}

button {
  color: inherit;
}

/* In the dark theme the native button face is light (#efefef in Chromium), or
   #6b6b6b under color-scheme: dark, 4.04:1 against the inherited text. Zero
   specificity, so any application background or border still wins. No
   border-radius: component buttons such as menu items reset only their
   border and background, and must keep their own shape. */
:where([data-theme="dark"] button:not([class])) {
  background-color: var(--wm-color-surface-strong);
  border: 1px solid var(--wm-color-border-strong);
}

input,
select,
textarea {
  width: 100%;
  color: var(--wm-color-text);
  background: var(--wm-color-bg);
  border: 1px solid var(--wm-color-border-strong);
  border-radius: var(--wm-radius-xs);
  padding: 0.7rem 0.85rem;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease,
    background 0.15s ease;
}

input:focus,
select:focus,
textarea:focus {
  outline: none;
  border-color: var(--wm-color-accent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--wm-color-accent) 12%, transparent);
}

/* A native checkbox or radio button doesn't draw the accent border above, so it gets an outline. */
input:is([type="checkbox"], [type="radio"]):focus-visible {
  outline: 2px solid var(--wm-color-accent);
  outline-offset: 2px;
}

input::placeholder,
textarea::placeholder {
  color: var(--wm-color-text-muted);
}

h1,
h2,
h3,
h4,
h5,
h6 {
  font-family: var(--wm-font-heading, inherit);
  margin: 0;
  line-height: 1.2;
  font-weight: 500;
  letter-spacing: -0.01em;
}

h1 {
  font-size: clamp(2rem, 4vw, 3rem);
  font-weight: 400;
  letter-spacing: -0.03em;
}

h2 {
  font-size: 0.76rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
}

h3 {
  font-size: 1.05rem;
}

p {
  margin: 0;
  color: var(--wm-color-text-secondary);
}

/* HTML inside an SVG, such as a Mermaid label, sits on the renderer's fills, not a theme surface.
   Primary text keeps 4.5:1 on Mermaid's light and dark label backgrounds; secondary text doesn't. */
:where(foreignObject) p {
  color: var(--wm-color-text);
}

table {
  width: 100%;
  border-collapse: collapse;
}

.table-responsive {
  width: 100%;
  overflow-x: auto;
}

th,
td {
  text-align: start;
  padding: 0.8rem 0.9rem;
  border-bottom: 1px solid var(--wm-color-border);
}

th {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--wm-color-text-muted);
}

/* Inline code reads left to right, isolated from the text around it, in right-to-left pages too. */
:not(pre) > code {
  direction: ltr;
  unicode-bidi: isolate;
  font-family: var(--wm-font-mono);
  font-size: 0.8em;
  background: var(--wm-color-surface-strong);
  color: var(--wm-color-accent);
  padding: 0.15em 0.4em;
  border-radius: var(--wm-radius-xs);
  border: 1px solid var(--wm-color-border);
}

@media (forced-colors: active) {
  ::selection {
    background: Highlight;
    color: HighlightText;
  }

  :is(input, select, textarea):focus {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}
`})))()}function o(e,t){let n=t.replace(/[.*+?^${}()|[\]\\]/g,`\\$&`),r=RegExp(`(?:^|\\})\\s*${n}\\s*\\{([^}]*)\\}`).exec(e.replace(/\/\*[\s\S]*?\*\//g,``))?.[1];if(!r)throw Error(`Missing canonical token rule: ${t}`);let i=[...r.matchAll(/(--wm-[\w-]+)\s*:\s*([^;]+);/g)];if(!i.length)throw Error(`Empty canonical token rule: ${t}`);return Object.fromEntries(i.map(([,e,t])=>[e,t.trim()]))}function s({kind:e}){let t=e===`density`?Object.keys(d.compact):Object.keys(l).filter(t=>e===`colors`?t.startsWith(`--wm-color-`)||/^--wm-control-(on|on-text|off|thumb)$/.test(t):e===`typography`?t.startsWith(`--wm-font-`)||t.startsWith(`--wm-text-`):t.startsWith(`--wm-space-`)),n=e===`density`?[`default`,`compact`,`comfortable`]:e===`colors`?[`light`,`dark`]:[`declared`];function r(t,n){return e===`density`?d[n][t]:(n===`dark`?u:l)[t]}return(0,c.jsx)(`div`,{role:`region`,"aria-label":`${e} token reference`,tabIndex:0,style:{overflowX:`auto`},children:(0,c.jsxs)(`table`,{style:{minWidth:e===`colors`||e===`density`?`36rem`:void 0},children:[(0,c.jsxs)(`caption`,{children:[e===`density`?`Density declarations`:`${e[0].toUpperCase()}${e.slice(1)} tokens`,` `,`from canonical tokens.css`]}),(0,c.jsx)(`thead`,{children:(0,c.jsxs)(`tr`,{children:[(0,c.jsx)(`th`,{scope:`col`,children:`Token`}),n.map(e=>(0,c.jsx)(`th`,{scope:`col`,children:e},e))]})}),(0,c.jsx)(`tbody`,{children:t.map(t=>(0,c.jsxs)(`tr`,{children:[(0,c.jsx)(`th`,{scope:`row`,style:{textTransform:`none`,letterSpacing:`normal`},children:(0,c.jsx)(`code`,{children:t})}),n.map(n=>(0,c.jsxs)(`td`,{children:[e===`colors`&&(0,c.jsx)(`span`,{"aria-hidden":`true`,style:{...n===`dark`?u:l,display:`inline-block`,width:`var(--wm-space-6)`,height:`var(--wm-space-6)`,verticalAlign:`middle`,marginInlineEnd:`var(--wm-space-2)`,border:`1px solid var(--wm-color-border-strong)`,background:`linear-gradient(var(${t}), var(${t})), var(--wm-color-bg)`}}),(0,c.jsx)(`code`,{children:r(t,n)}),e===`density`&&r(t,n)===`initial`&&` (component fallback)`,e===`spacing`&&(0,c.jsx)(`span`,{"aria-hidden":`true`,style:{display:`inline-block`,width:`var(${t})`,height:`var(--wm-space-2)`,marginInlineStart:`var(--wm-space-3)`,background:`var(--wm-color-accent)`}})]},n))]},t))})]})})}var c,l,u,d;function f(){return(f=e((()=>{r(),a(),c=t(),l=o(n,`:root`),u={...l,...o(n,`[data-theme="dark"]`)},d=Object.fromEntries([`default`,`compact`,`comfortable`].map(e=>[e,o(n,`[data-density="${e}"]`)])),s.__docgenInfo={description:`Shows a table of the canonical tokens of one kind, with their values for each theme or
density.

Colors get a swatch for each theme and spacing gets a bar of the token's width.`,methods:[],displayName:`TokenCatalog`,props:{kind:{required:!0,tsType:{name:`union`,raw:`"colors" | "typography" | "spacing" | "density"`,elements:[{name:`literal`,value:`"colors"`},{name:`literal`,value:`"typography"`},{name:`literal`,value:`"spacing"`},{name:`literal`,value:`"density"`}]},description:``}}}})))()}export{r as a,a as i,f as n,n as o,i as r,s as t};