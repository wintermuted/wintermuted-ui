import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-XyR6P4jx.js";import{i as n,r}from"./react-TkMat46q.js";import{c as i,o as a,s as o}from"./blocks-CL0o-eo_.js";import{n as s,o as c}from"./TokenCatalog-VeDPIi4P.js";function l(e){let t={code:`code`,h1:`h1`,h2:`h2`,p:`p`,...n(),...e.components};return(0,d.jsxs)(d.Fragment,{children:[(0,d.jsx)(a,{title:`Foundations/Token usage`}),`
`,(0,d.jsx)(t.h1,{id:`token-usage`,children:`Token usage`}),`
`,(0,d.jsx)(t.p,{children:`The theme owns plain CSS. Applications choose when to import it; React
components do not inject global styles. Load the complete theme, or load tokens
and the selected component styles explicitly:`}),`
`,(0,d.jsx)(o,{language:`js`,code:`import "@wintermuted/ui-theme/index.css";

// Alternative modular imports (omit base.css if you own document defaults):
import "@wintermuted/ui-theme/styles/tokens.css";
import "@wintermuted/ui-theme/styles/components/button.css";`}),`
`,(0,d.jsxs)(t.p,{children:[`Use `,(0,d.jsx)(t.code,{children:`var(--wm-...)`}),` in application CSS rather than copying resolved values.
Load overrides after the theme and declare them on the intended DOM scope.
This example deliberately reuses existing roles instead of adding a new palette:`]}),`
`,(0,d.jsx)(o,{language:`css`,code:`.project-theme[data-theme="light"] {
--wm-color-surface: var(--wm-color-surface-solid);
}

.project-theme[data-theme="dark"] {
--wm-color-surface: var(--wm-color-surface-solid);
}`}),`
`,(0,d.jsxs)(t.p,{children:[`Put the class and `,(0,d.jsx)(t.code,{children:`data-theme`}),` attribute on the same element. For document-wide
overrides, use `,(0,d.jsx)(t.code,{children:`:root[data-theme="light"]`}),` and `,(0,d.jsx)(t.code,{children:`:root[data-theme="dark"]`}),`.
Default light tokens live on `,(0,d.jsx)(t.code,{children:`:root`}),`; a nested `,(0,d.jsx)(t.code,{children:`data-theme="light"`}),` alone does
not restore all light declarations inherited from a dark ancestor. Existing
dark-ancestor selectors and portaled elements also need explicit verification.
Prefer document-level appearance selection over assuming arbitrary nested
themes are isolated.`]}),`
`,(0,d.jsxs)(t.p,{children:[`The CSS does not initialize or persist theme preference. React consumers can
use the existing helpers from `,(0,d.jsx)(t.code,{children:`@wintermuted/ui-react/theme`}),` and ThemeProvider;
this documentation adds no library runtime or reverse dependency.`]}),`
`,(0,d.jsx)(t.h2,{id:`inspect-and-edit`,children:`Inspect and edit`}),`
`,(0,d.jsxs)(t.p,{children:[`Open the `,(0,d.jsx)(`a`,{href:`../showcase/theme-playground.html`,target:`_blank`,rel:`noreferrer`,children:`showcase theme playground`}),` for
isolated light/dark drafts, reset and changed-only CSS export. Storybook links to
that editor rather than recreating it. Its curated tokens and contrast warnings
are limited guidance for current source CSS, not a guarantee for every component
or an installed package version.`]}),`
`,(0,d.jsx)(t.p,{children:`The complete token stylesheet below is imported directly from the canonical
workspace CSS. It includes semantic colors, typography, spacing, density,
radii, shadows and layers; no hard-coded value catalog is maintained here.`}),`
`,(0,d.jsx)(o,{code:c,language:`css`}),`
`,(0,d.jsxs)(t.p,{children:[`Browse `,(0,d.jsx)(`a`,{href:`./?path=/docs/foundations-semantic-colors--docs`,target:`_parent`,children:`semantic colors`}),`,
`,(0,d.jsx)(`a`,{href:`./?path=/docs/foundations-typography--docs`,target:`_parent`,children:`typography`}),`,
`,(0,d.jsx)(`a`,{href:`./?path=/docs/foundations-spacing--docs`,target:`_parent`,children:`spacing`}),` and
`,(0,d.jsx)(`a`,{href:`./?path=/docs/foundations-density--docs`,target:`_parent`,children:`density`}),` for focused usage.`]})]})}function u(e={}){let{wrapper:t}={...n(),...e.components};return t?(0,d.jsx)(t,{...e,children:(0,d.jsx)(l,{...e})}):l(e)}var d;function f(){return(f=e((()=>{d=t(),r(),i(),s()})))()}f();export{u as default};