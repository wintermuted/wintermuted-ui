import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-BMLRPZ2N.js";import{i as n,r}from"./react-ln3IdnKc.js";import{c as i,o as a,s as o}from"./blocks-Bs8vNtDs.js";import{n as s,t as c}from"./TokenCatalog-DXwvWPLu.js";function l(e){let t={code:`code`,h1:`h1`,p:`p`,strong:`strong`,...n(),...e.components};return(0,d.jsxs)(d.Fragment,{children:[(0,d.jsx)(a,{title:`Foundations/Spacing`}),`
`,(0,d.jsx)(t.h1,{id:`spacing`,children:`Spacing`}),`
`,(0,d.jsxs)(t.p,{children:[`Use the shared `,(0,d.jsx)(t.code,{children:`--wm-space-*`}),` scale for padding and gaps between related content.
Declarations below are read from canonical `,(0,d.jsx)(t.code,{children:`tokens.css`}),`; bars use the same CSS
custom properties, not independently calculated pixel lengths.
Values are in rem and follow the root font size.`]}),`
`,(0,d.jsx)(c,{kind:`spacing`}),`
`,(0,d.jsx)(o,{language:`css`,code:`.project-summary {
display: grid;
gap: var(--wm-space-2);
padding: var(--wm-space-4);
}`}),`
`,(0,d.jsxs)(t.p,{children:[`Density does `,(0,d.jsx)(t.strong,{children:`not`}),` change the general spacing scale or typography. A layout
that should follow a density scope opts in explicitly:`]}),`
`,(0,d.jsx)(o,{language:`css`,code:`.project-actions {
display: flex;
flex-wrap: wrap;
gap: var(--wm-density-gap, var(--wm-space-2));
}`}),`
`,(0,d.jsxs)(t.p,{children:[`The fallback matters: the default density resets optional properties to
`,(0,d.jsx)(t.code,{children:`initial`}),`, allowing each component or application to use its original spacing.
See `,(0,d.jsx)(`a`,{href:`./?path=/docs/foundations-density--docs`,target:`_parent`,children:`density`}),` for live scoped examples.`]})]})}function u(e={}){let{wrapper:t}={...n(),...e.components};return t?(0,d.jsx)(t,{...e,children:(0,d.jsx)(l,{...e})}):l(e)}var d;function f(){return(f=e((()=>{d=t(),r(),i(),s()})))()}f();export{u as default};