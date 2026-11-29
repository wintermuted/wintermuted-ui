import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-DmWvGX2W.js";import{n,t as r}from"./utils-YMQmtQ8S.js";import{n as i,t as a}from"./Button-CyZidFDB.js";function o({title:e,eyebrow:t,description:n,icon:i,action:a,classNames:o={}}){return(0,s.jsxs)(`header`,{className:r(`wm-view-header`,`wm-page-header`,o.root),children:[(0,s.jsxs)(`div`,{children:[t?(0,s.jsx)(`p`,{className:r(`wm-page-header-eyebrow`,o.eyebrow),children:t}):null,(0,s.jsxs)(`div`,{className:r(`wm-page-header-title`,o.title),children:[i,(0,s.jsx)(`h1`,{children:e})]}),n==null?null:(0,s.jsx)(`p`,{children:n})]}),a==null?null:(0,s.jsx)(`div`,{className:r(`wm-page-header-action`,o.action),children:a})]})}var s;function c(){return(c=e((()=>{n(),s=t(),o.__docgenInfo={description:``,methods:[],displayName:`PageHeader`,props:{title:{required:!0,tsType:{name:`string`},description:``},eyebrow:{required:!1,tsType:{name:`string`},description:``},description:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:``},icon:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:``},action:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:``},classNames:{required:!1,tsType:{name:`Partial`,elements:[{name:`Record`,elements:[{name:`union`,raw:`"root" | "eyebrow" | "title" | "action"`,elements:[{name:`literal`,value:`"root"`},{name:`literal`,value:`"eyebrow"`},{name:`literal`,value:`"title"`},{name:`literal`,value:`"action"`}]},{name:`string`}],raw:`Record<"root" | "eyebrow" | "title" | "action", string>`}],raw:`Partial<Record<"root" | "eyebrow" | "title" | "action", string>>`},description:``,defaultValue:{value:`{}`,computed:!1}}}}})))()}var l,u,d,f,p,m,h,g;function _(){return(_=e((()=>{i(),c(),l=t(),u={title:`Components/Layout/PageHeader`,id:`components-pageheader`,component:o,args:{title:`Documents`,description:`Browse and manage shared documents.`,action:(0,l.jsx)(a,{children:`Create document`})},argTypes:{action:{control:!1},icon:{control:!1},classNames:{control:!1}},parameters:{docs:{description:{component:`An h1 page header using canonical view-header styles. Copy, optional decorative icon and actions belong to the application.`}}}},d={},f={args:{description:void 0,action:void 0}},p={args:{title:`Shared documents and reference materials for the entire organization`}},m={args:p.args,globals:{viewport:{value:`narrow`,isRotated:!1}},parameters:{docs:{description:{story:`390px Canvas: the long title wraps and the action remains reachable without horizontal scrolling.`}}}},h={args:p.args,globals:{viewport:{value:`wide`,isRotated:!1}},parameters:{docs:{description:{story:`1280px Canvas: the same title, description and action use the available horizontal space.`}}}},g=[`Playground`,`TitleOnly`,`LongTitle`,`Narrow`,`Wide`],d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    description: undefined,
    action: undefined
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    title: "Shared documents and reference materials for the entire organization"
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: LongTitle.args,
  globals: {
    viewport: {
      value: "narrow",
      isRotated: false
    }
  },
  parameters: {
    docs: {
      description: {
        story: "390px Canvas: the long title wraps and the action remains reachable without horizontal scrolling."
      }
    }
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: LongTitle.args,
  globals: {
    viewport: {
      value: "wide",
      isRotated: false
    }
  },
  parameters: {
    docs: {
      description: {
        story: "1280px Canvas: the same title, description and action use the available horizontal space."
      }
    }
  }
}`,...h.parameters?.docs?.source}}}})))()}_();export{p as LongTitle,m as Narrow,d as Playground,f as TitleOnly,h as Wide,g as __namedExportsOrder,u as default};