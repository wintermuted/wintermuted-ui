import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-B8JQeqq_.js";import{n,t as r}from"./Input-DECkyrLM.js";import{n as i,t as a}from"./Select-EM89A3wv.js";import{n as o,t as s}from"./FieldGroup-B8nulpcp.js";import{n as c,t as l}from"./FilterPanel-jbZJuN64.js";var u,d,f,p,m,h,g,_;function v(){return(v=e((()=>{o(),c(),n(),i(),u=t(),d={title:`Components/Forms/FilterPanel`,id:`components-filterpanel`,component:l,args:{labels:{toggle:`Refine`,panel:`Document filters`,title:`Refine documents`,dismiss:`Dismiss refinement`,close:`Close refinement`},search:(0,u.jsx)(r,{"aria-label":`Find documents`,placeholder:`Find documents`}),summary:`Showing all documents`,children:(0,u.jsxs)(u.Fragment,{children:[(0,u.jsx)(s,{label:`Owner`,children:(0,u.jsx)(r,{defaultValue:`Ada`})}),(0,u.jsx)(s,{label:`Document type`,children:(0,u.jsxs)(a,{defaultValue:`all`,children:[(0,u.jsx)(`option`,{value:`all`,children:`All types`}),(0,u.jsx)(`option`,{value:`notes`,children:`Notes`})]})})]})},argTypes:{search:{control:!1},children:{control:!1},classNames:{control:!1}},parameters:{docs:{description:{component:`Responsive, non-modal disclosure: inline above 48rem and expandable at or below it. Inputs stay mounted; Escape, close and scrim restore toggle focus. No focus trap or scroll lock. Use the Narrow, Wide, At Breakpoint and Above Breakpoint Canvas stories for reproducible viewport sizes; Playground remains freely resizable.`}}}},f={},p={globals:{viewport:{value:`narrow`,isRotated:!1}},parameters:{docs:{description:{story:`390px Canvas: open Refine to edit the mounted fields, then dismiss with Escape, Close refinement or the scrim. Search remains available while filters are collapsed.`}}}},m={globals:{viewport:{value:`wide`,isRotated:!1}},parameters:{docs:{description:{story:`1280px Canvas: filters are inline without a disclosure toggle or scrim.`}}}},h={globals:{viewport:{value:`filterBreakpoint`,isRotated:!1}},parameters:{docs:{description:{story:`768px Canvas: the inclusive width <= 48rem query still uses the narrow disclosure layout at the default 16px browser font size.`}}}},g={globals:{viewport:{value:`filterInline`,isRotated:!1}},parameters:{docs:{description:{story:`769px Canvas: one CSS pixel above the breakpoint, fields are inline and the toggle is hidden.`}}}},_=[`Playground`,`Narrow`,`Wide`,`AtBreakpoint`,`AboveBreakpoint`],f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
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
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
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
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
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
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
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
}`,...g.parameters?.docs?.source}}}})))()}v();export{g as AboveBreakpoint,h as AtBreakpoint,p as Narrow,f as Playground,m as Wide,_ as __namedExportsOrder,d as default};