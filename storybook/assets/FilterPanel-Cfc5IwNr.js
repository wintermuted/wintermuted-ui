import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-Cx4MuHVO.js";import{r,t as i}from"./utils-CdMBfxgo.js";import{n as a,t as o}from"./Button-CW6Oubvg.js";function s({children:e,search:t,summary:n,labels:r,toggleIcon:a,closeIcon:s,classNames:u={}}){let d=(0,c.useId)(),[f,p]=(0,c.useState)(!1),m=(0,c.useRef)(null),h=(0,c.useRef)(null),g=(0,c.useCallback)(()=>{p(!1),h.current?.focus()},[]);return(0,c.useEffect)(()=>{if(!f)return;let e=e=>{e.key===`Escape`&&!e.defaultPrevented&&m.current?.contains(document.activeElement)&&(e.preventDefault(),g())};return document.addEventListener(`keydown`,e),()=>document.removeEventListener(`keydown`,e)},[g,f]),(0,l.jsxs)(`div`,{ref:m,className:i(`wm-filter-bar`,`wm-filter-panel`,u.toolbar),children:[(0,l.jsx)(`div`,{className:i(`wm-filter-panel-search`,u.search),children:t}),(0,l.jsxs)(o,{ref:h,variant:`secondary`,"aria-label":r.toggle,"aria-controls":d,"aria-expanded":f,className:i(`wm-filter-panel-toggle`,u.toggle),onClick:()=>p(e=>!e),children:[a,(0,l.jsx)(`span`,{className:u.toggleLabel,children:r.toggle})]}),f?(0,l.jsx)(`button`,{type:`button`,"aria-label":r.dismiss,className:i(`wm-filter-panel-scrim`,u.scrim),onClick:g}):null,(0,l.jsxs)(`aside`,{id:d,"aria-label":r.panel,className:i(`wm-filter-panel-controls`,u.controls,f&&`wm-filter-panel-controls-open`,f&&u.controlsOpen),children:[(0,l.jsxs)(`div`,{className:i(`wm-filter-panel-header`,u.panelHeader),children:[(0,l.jsx)(`strong`,{children:r.title}),(0,l.jsx)(o,{variant:`ghost`,"aria-label":r.close,className:u.close,onClick:g,children:s??r.close})]}),e]}),n==null?null:(0,l.jsx)(`div`,{className:i(`wm-filter-panel-summary`,u.summary),children:n})]})}var c,l;function u(){return(u=e((()=>{c=n(),a(),r(),l=t(),s.__docgenInfo={description:`Shows a filter toolbar with a search field, a button that opens a panel of filter controls, and
an optional summary.

The panel closes with its close button, a click on the scrim behind it, or Escape while focus is
in the toolbar, and focus returns to the toggle button.`,methods:[],displayName:`FilterPanel`,props:{children:{required:!0,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:`The filter controls, shown in the panel.`},search:{required:!0,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:`The search field, shown at the start of the toolbar.`},summary:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:`A summary of the active filters, shown after the panel.`},labels:{required:!0,tsType:{name:`signature`,type:`object`,raw:`{ toggle: string; panel: string; title: string; dismiss: string; close: string }`,signature:{properties:[{key:`toggle`,value:{name:`string`,required:!0}},{key:`panel`,value:{name:`string`,required:!0}},{key:`title`,value:{name:`string`,required:!0}},{key:`dismiss`,value:{name:`string`,required:!0}},{key:`close`,value:{name:`string`,required:!0}}]}},description:`The text of the toggle button, the panel's accessible name, the panel's title, the accessible
name of the scrim that dismisses the panel, and the close button's text.`},toggleIcon:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:`An icon shown before the toggle button's text.`},closeIcon:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:`The close button's content. Defaults to the close label.`},classNames:{required:!1,tsType:{name:`Partial`,elements:[{name:`Record`,elements:[{name:`union`,raw:`| "toolbar"
| "search"
| "toggle"
| "toggleLabel"
| "scrim"
| "controls"
| "controlsOpen"
| "panelHeader"
| "close"
| "summary"`,elements:[{name:`literal`,value:`"toolbar"`},{name:`literal`,value:`"search"`},{name:`literal`,value:`"toggle"`},{name:`literal`,value:`"toggleLabel"`},{name:`literal`,value:`"scrim"`},{name:`literal`,value:`"controls"`},{name:`literal`,value:`"controlsOpen"`},{name:`literal`,value:`"panelHeader"`},{name:`literal`,value:`"close"`},{name:`literal`,value:`"summary"`}]},{name:`string`}],raw:`Record<
  | "toolbar"
  | "search"
  | "toggle"
  | "toggleLabel"
  | "scrim"
  | "controls"
  | "controlsOpen"
  | "panelHeader"
  | "close"
  | "summary",
  string
>`}],raw:`Partial<
  Record<
    | "toolbar"
    | "search"
    | "toggle"
    | "toggleLabel"
    | "scrim"
    | "controls"
    | "controlsOpen"
    | "panelHeader"
    | "close"
    | "summary",
    string
  >
>`},description:`Extra class names for the parts of the toolbar and panel.`,defaultValue:{value:`{}`,computed:!1}}}}})))()}export{u as n,s as t};