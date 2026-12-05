import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-DhZP87Mk.js";import{i as n,r}from"./react-BVo37R5b.js";import{c as i,n as a,o,s}from"./blocks-C7sBrNhv.js";import{a as c,i as l,n as u,r as d,t as f}from"./Table.stories-P_35VTPr.js";import{n as p,t as m}from"./TokenCatalog-0m_QGymH.js";function h(e){let t={code:`code`,h1:`h1`,h2:`h2`,p:`p`,...n(),...e.components};return(0,_.jsxs)(_.Fragment,{children:[(0,_.jsx)(o,{title:`Foundations/Density`}),`
`,(0,_.jsx)(t.h1,{id:`density`,children:`Density`}),`
`,(0,_.jsx)(t.p,{children:`Density is inherited CSS, independent of color theme. Use compact for
pointer-driven desktop work, comfortable for touch-oriented spacing, and default
to restore original component fallbacks inside a preset. Removing an attribute
resumes ancestor inheritance; an unknown value does not reset it.`}),`
`,(0,_.jsx)(m,{kind:`density`}),`
`,(0,_.jsxs)(t.p,{children:[(0,_.jsx)(t.code,{children:`initial`}),` is deliberate: optional density properties become invalid custom
property values so `,(0,_.jsx)(t.code,{children:`var()`}),` uses the component's fallback. It does not mean zero
padding or one universal default value.`]}),`
`,(0,_.jsx)(s,{language:`html`,code:`<section data-density="compact">
<!-- Standard controls inherit compact density. -->
<div data-density="comfortable">Comfortable controls here</div>
<div data-density="default">Original component spacing here</div>
</section>`}),`
`,(0,_.jsx)(t.h2,{id:`live-scopes`,children:`Live scopes`}),`
`,(0,_.jsx)(t.p,{children:`These are the existing Table density stories, not copied components. Each
includes real inputs, a select, buttons, a table, a toggle group and a menu,
plus nested comfortable and default scopes. Open the menu and edit a field;
the inline examples follow the light/dark toolbar without changing density.`}),`
`,(0,_.jsx)(a,{of:d,meta:l}),`
`,(0,_.jsx)(a,{of:u,meta:l}),`
`,(0,_.jsx)(a,{of:f,meta:l}),`
`,(0,_.jsx)(t.h2,{id:`coverage-and-limits`,children:`Coverage and limits`}),`
`,(0,_.jsxs)(t.p,{children:[`Standard buttons, `,(0,_.jsx)(t.code,{children:`.wm-input`}),`, `,(0,_.jsx)(t.code,{children:`.wm-select`}),`, `,(0,_.jsx)(t.code,{children:`.wm-field`}),`, `,(0,_.jsx)(t.code,{children:`.wm-table`}),` cells and
sort actions, menu items and toggle-group buttons/swatches consume these tokens.
Other components and unclassed native controls are unchanged. Fonts, focus
indicators and the general spacing scale are preserved. Explicit small, pill,
link and disclosure-button variants retain their size contracts; comfortable
does not automatically make them touch-sized.`]}),`
`,(0,_.jsx)(t.p,{children:`Comfortable presets increase minimum heights and separation, not fixed heights.
Still review target width, neighboring targets, labels, zoom, keyboard use and
actual devices. This is not accessibility certification.`}),`
`,(0,_.jsxs)(t.p,{children:[`Portals inherit from their actual DOM mount point, not the logical React parent.
Apply the density attribute to a portal container when needed; the current Menu
renders inside its trigger subtree. See the
`,(0,_.jsx)(`a`,{href:`../showcase/density.html`,target:`_blank`,rel:`noreferrer`,children:`showcase density page`}),` for the CSS-only contract and
`,(0,_.jsx)(`a`,{href:`./?path=/docs/foundations-token-usage--docs`,target:`_parent`,children:`token usage`}),` for scoped overrides.`]})]})}function g(e={}){let{wrapper:t}={...n(),...e.components};return t?(0,_.jsx)(t,{...e,children:(0,_.jsx)(h,{...e})}):h(e)}var _;function v(){return(v=e((()=>{_=t(),r(),i(),c(),p()})))()}v();export{g as default};