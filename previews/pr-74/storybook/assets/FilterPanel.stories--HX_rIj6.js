import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-CKnlj-GT.js";import{n as r,t as i}from"./utils-BUVDcXjz.js";import{n as a,t as o}from"./Input-BISbTsI4.js";import{n as s,t as c}from"./Select-1A_C2n7i.js";import{n as l,t as u}from"./Button-lLrT7Hvc.js";import{n as d,t as f}from"./FieldGroup-Bwr5GXw8.js";function p({children:e,search:t,summary:n,labels:r,toggleIcon:a,closeIcon:o,classNames:s={}}){let c=(0,m.useId)(),[l,d]=(0,m.useState)(!1),f=(0,m.useRef)(null),p=(0,m.useRef)(null),g=(0,m.useCallback)(()=>{d(!1),p.current?.focus()},[]);return(0,m.useEffect)(()=>{if(!l)return;let e=e=>{e.key===`Escape`&&!e.defaultPrevented&&f.current?.contains(document.activeElement)&&(e.preventDefault(),g())};return document.addEventListener(`keydown`,e),()=>document.removeEventListener(`keydown`,e)},[g,l]),(0,h.jsxs)(`div`,{ref:f,className:i(`wm-filter-bar`,`wm-filter-panel`,s.toolbar),children:[(0,h.jsx)(`div`,{className:i(`wm-filter-panel-search`,s.search),children:t}),(0,h.jsxs)(u,{ref:p,variant:`secondary`,"aria-label":r.toggle,"aria-controls":c,"aria-expanded":l,className:i(`wm-filter-panel-toggle`,s.toggle),onClick:()=>d(e=>!e),children:[a,(0,h.jsx)(`span`,{className:s.toggleLabel,children:r.toggle})]}),l?(0,h.jsx)(`button`,{type:`button`,"aria-label":r.dismiss,className:i(`wm-filter-panel-scrim`,s.scrim),onClick:g}):null,(0,h.jsxs)(`aside`,{id:c,"aria-label":r.panel,className:i(`wm-filter-panel-controls`,s.controls,l&&`wm-filter-panel-controls-open`,l&&s.controlsOpen),children:[(0,h.jsxs)(`div`,{className:i(`wm-filter-panel-header`,s.panelHeader),children:[(0,h.jsx)(`strong`,{children:r.title}),(0,h.jsx)(u,{variant:`ghost`,"aria-label":r.close,className:s.close,onClick:g,children:o??r.close})]}),e]}),n==null?null:(0,h.jsx)(`div`,{className:i(`wm-filter-panel-summary`,s.summary),children:n})]})}var m,h;function g(){return(g=e((()=>{m=n(),l(),r(),h=t(),p.__docgenInfo={description:``,methods:[],displayName:`FilterPanel`,props:{children:{required:!0,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:``},search:{required:!0,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:``},summary:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:``},labels:{required:!0,tsType:{name:`signature`,type:`object`,raw:`{ toggle: string; panel: string; title: string; dismiss: string; close: string }`,signature:{properties:[{key:`toggle`,value:{name:`string`,required:!0}},{key:`panel`,value:{name:`string`,required:!0}},{key:`title`,value:{name:`string`,required:!0}},{key:`dismiss`,value:{name:`string`,required:!0}},{key:`close`,value:{name:`string`,required:!0}}]}},description:``},toggleIcon:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:``},closeIcon:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:``},classNames:{required:!1,tsType:{name:`Partial`,elements:[{name:`Record`,elements:[{name:`union`,raw:`"toolbar" | "search" | "toggle" | "toggleLabel" | "scrim" | "controls" |
"controlsOpen" | "panelHeader" | "close" | "summary"`,elements:[{name:`literal`,value:`"toolbar"`},{name:`literal`,value:`"search"`},{name:`literal`,value:`"toggle"`},{name:`literal`,value:`"toggleLabel"`},{name:`literal`,value:`"scrim"`},{name:`literal`,value:`"controls"`},{name:`literal`,value:`"controlsOpen"`},{name:`literal`,value:`"panelHeader"`},{name:`literal`,value:`"close"`},{name:`literal`,value:`"summary"`}]},{name:`string`}],raw:`Record<
  "toolbar" | "search" | "toggle" | "toggleLabel" | "scrim" | "controls" |
  "controlsOpen" | "panelHeader" | "close" | "summary", string
>`}],raw:`Partial<Record<
  "toolbar" | "search" | "toggle" | "toggleLabel" | "scrim" | "controls" |
  "controlsOpen" | "panelHeader" | "close" | "summary", string
>>`},description:``,defaultValue:{value:`{}`,computed:!1}}}}})))()}var _,v,y,b,x,S,C,w;function T(){return(T=e((()=>{d(),g(),a(),s(),_=t(),v={title:`Components/Forms/FilterPanel`,id:`components-filterpanel`,component:p,args:{labels:{toggle:`Refine`,panel:`Document filters`,title:`Refine documents`,dismiss:`Dismiss refinement`,close:`Close refinement`},search:(0,_.jsx)(o,{"aria-label":`Find documents`,placeholder:`Find documents`}),summary:`Showing all documents`,children:(0,_.jsxs)(_.Fragment,{children:[(0,_.jsx)(f,{label:`Owner`,children:(0,_.jsx)(o,{defaultValue:`Ada`})}),(0,_.jsx)(f,{label:`Document type`,children:(0,_.jsxs)(c,{defaultValue:`all`,children:[(0,_.jsx)(`option`,{value:`all`,children:`All types`}),(0,_.jsx)(`option`,{value:`notes`,children:`Notes`})]})})]})},argTypes:{search:{control:!1},children:{control:!1},classNames:{control:!1}},parameters:{docs:{description:{component:`Responsive, non-modal disclosure: inline above 48rem and expandable at or below it. Inputs stay mounted; Escape, close and scrim restore toggle focus. No focus trap or scroll lock. Use the Narrow, Wide, At Breakpoint and Above Breakpoint Canvas stories for reproducible viewport sizes; Playground remains freely resizable.`}}}},y={},b={globals:{viewport:{value:`narrow`,isRotated:!1}},parameters:{docs:{description:{story:`390px Canvas: open Refine to edit the mounted fields, then dismiss with Escape, Close refinement or the scrim. Search remains available while filters are collapsed.`}}}},x={globals:{viewport:{value:`wide`,isRotated:!1}},parameters:{docs:{description:{story:`1280px Canvas: filters are inline without a disclosure toggle or scrim.`}}}},S={globals:{viewport:{value:`filterBreakpoint`,isRotated:!1}},parameters:{docs:{description:{story:`768px Canvas: the inclusive width <= 48rem query still uses the narrow disclosure layout at the default 16px browser font size.`}}}},C={globals:{viewport:{value:`filterInline`,isRotated:!1}},parameters:{docs:{description:{story:`769px Canvas: one CSS pixel above the breakpoint, fields are inline and the toggle is hidden.`}}}},w=[`Playground`,`Narrow`,`Wide`,`AtBreakpoint`,`AboveBreakpoint`],y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "narrow",
      isRotated: false
    }
  },
  parameters: {
    docs: {
      description: {
        story: "390px Canvas: open Refine to edit the mounted fields, then dismiss with Escape, Close refinement or the scrim. Search remains available while filters are collapsed."
      }
    }
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "wide",
      isRotated: false
    }
  },
  parameters: {
    docs: {
      description: {
        story: "1280px Canvas: filters are inline without a disclosure toggle or scrim."
      }
    }
  }
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "filterBreakpoint",
      isRotated: false
    }
  },
  parameters: {
    docs: {
      description: {
        story: "768px Canvas: the inclusive width <= 48rem query still uses the narrow disclosure layout at the default 16px browser font size."
      }
    }
  }
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "filterInline",
      isRotated: false
    }
  },
  parameters: {
    docs: {
      description: {
        story: "769px Canvas: one CSS pixel above the breakpoint, fields are inline and the toggle is hidden."
      }
    }
  }
}`,...C.parameters?.docs?.source}}}})))()}T();export{C as AboveBreakpoint,S as AtBreakpoint,b as Narrow,y as Playground,x as Wide,w as __namedExportsOrder,v as default};