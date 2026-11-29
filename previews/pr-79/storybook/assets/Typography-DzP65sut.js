import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-C3eR3wXI.js";import{i as n,r}from"./react-C4vUB04A.js";import{c as i,n as a,o,s}from"./blocks-DqTNHBl7.js";import{n as c,r as l,t as u}from"./TokenCatalog-DFFDMldg.js";import{i as d,n as f,r as p,t as m}from"./FoundationExamples.stories-B_Rt5pCJ.js";function h(e){let t={code:`code`,h1:`h1`,h2:`h2`,p:`p`,...n(),...e.components};return(0,_.jsxs)(_.Fragment,{children:[(0,_.jsx)(o,{title:`Foundations/Typography`}),`
`,(0,_.jsx)(t.h1,{id:`typography`,children:`Typography`}),`
`,(0,_.jsxs)(t.p,{children:[`The font stack and small text token come from canonical `,(0,_.jsx)(t.code,{children:`tokens.css`}),`.
Loading the theme does not download Inter, Sohne or any other font: applications
own web-font assets and loading policy, and the stack falls back to system fonts.`]}),`
`,(0,_.jsx)(u,{kind:`typography`}),`
`,(0,_.jsxs)(t.p,{children:[`Document typography lives in `,(0,_.jsx)(t.code,{children:`base.css`}),`, not in a separate heading-token scale.
The example uses real native headings, paragraphs, links and inline code in an
iframe so Storybook Docs styles cannot replace the theme's document rules.
The two examples explicitly select light and dark with story globals.
Their iframe appearance is fixed, independent of the Docs toolbar.`]}),`
`,(0,_.jsx)(a,{of:p,meta:f,story:{inline:!1,height:`400px`},sourceState:`shown`}),`
`,(0,_.jsx)(a,{of:m,meta:f,story:{inline:!1,height:`400px`}}),`
`,(0,_.jsx)(t.h2,{id:`canonical-document-rules`,children:`Canonical document rules`}),`
`,(0,_.jsxs)(t.p,{children:[`This source is imported directly from the theme's `,(0,_.jsx)(t.code,{children:`base.css`}),`. Heading sizes,
weights, line heights and native element defaults are not copied into a catalog.
The complete stylesheet intentionally changes document/native-element defaults;
modular consumers can omit it and supply their own document typography.`]}),`
`,(0,_.jsx)(s,{code:l,language:`css`}),`
`,(0,_.jsxs)(t.p,{children:[`See the `,(0,_.jsx)(`a`,{href:`../showcase/typography.html`,target:`_blank`,rel:`noreferrer`,children:`showcase typography page`}),` for the
plain-HTML documentation, and `,(0,_.jsx)(`a`,{href:`./?path=/docs/foundations-spacing--docs`,target:`_parent`,children:`spacing`}),`
for layout rhythm independent of font sizing.`]})]})}function g(e={}){let{wrapper:t}={...n(),...e.components};return t?(0,_.jsx)(t,{...e,children:(0,_.jsx)(h,{...e})}):h(e)}var _;function v(){return(v=e((()=>{_=t(),r(),i(),d(),c()})))()}v();export{g as default};