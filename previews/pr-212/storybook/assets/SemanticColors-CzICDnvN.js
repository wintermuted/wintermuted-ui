import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-D3hMIciH.js";import{i as n,r}from"./react-DGn34p1K.js";import{c as i,o as a}from"./blocks-CIG8vSwA.js";import{n as o,t as s}from"./TokenCatalog-DdRBniBX.js";function c(e){let t={code:`code`,h1:`h1`,p:`p`,...n(),...e.components};return(0,u.jsxs)(u.Fragment,{children:[(0,u.jsx)(a,{title:`Foundations/Semantic colors`}),`
`,(0,u.jsx)(t.h1,{id:`semantic-colors`,children:`Semantic colors`}),`
`,(0,u.jsxs)(t.p,{children:[`Choose a role, not a hex value. Surface, text, border, accent, success, warning and
danger tokens let the same component follow the document's light/dark appearance.
The table reads the light declarations and dark overrides from the current
workspace's `,(0,u.jsx)(t.code,{children:`@wintermuted/ui-theme/styles/tokens.css`}),`; unchanged tokens inherit
their light declaration. These are source values, not a second palette or the
computed values of consumer overrides. Swatches composite transparent colors
over the matching palette's page-background token, not the Docs page background.`]}),`
`,(0,u.jsx)(s,{kind:`colors`}),`
`,(0,u.jsxs)(t.p,{children:[`Use soft colors for backgrounds and border colors for boundaries. For warning
copy, prefer `,(0,u.jsx)(t.code,{children:`--wm-color-warning-text`}),` to `,(0,u.jsx)(t.code,{children:`--wm-color-warning`}),`, and for text in the
active control color, `,(0,u.jsx)(t.code,{children:`--wm-control-on-text`}),` to `,(0,u.jsx)(t.code,{children:`--wm-control-on`}),`. A swatch is not a
contrast guarantee: faint text, muted text and subtle borders are not universally
suitable for body copy or required control boundaries. Check the actual
foreground/background, text size and interaction state.`]}),`
`,(0,u.jsxs)(t.p,{children:[`The toolbar changes local Canvas examples, not the Storybook manager. Both
palette columns here remain visible regardless of the selected toolbar theme.
Set `,(0,u.jsx)(t.code,{children:`data-theme="dark"`}),` on the document root for application-wide dark appearance;
the CSS itself does not track OS preferences or persist a selection.`]}),`
`,(0,u.jsxs)(t.p,{children:[`Continue to `,(0,u.jsx)(`a`,{href:`./?path=/docs/foundations-token-usage--docs`,target:`_parent`,children:`token usage`}),` for override
scopes, or open the `,(0,u.jsx)(`a`,{href:`../showcase/theme-playground.html`,target:`_blank`,rel:`noreferrer`,children:`showcase theme playground`}),`
to edit separate light/dark drafts and review its named contrast pairs.`]})]})}function l(e={}){let{wrapper:t}={...n(),...e.components};return t?(0,u.jsx)(t,{...e,children:(0,u.jsx)(c,{...e})}):c(e)}var u;function d(){return(d=e((()=>{u=t(),r(),i(),o()})))()}d();export{l as default};