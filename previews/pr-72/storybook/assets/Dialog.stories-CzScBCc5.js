import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-CWj51ENl.js";import{n,t as r}from"./Button-B0tIHLL2.js";import{n as i,t as a}from"./Dialog-l5WjyYzV.js";function o(e){let[,t]=l();return(0,c.jsxs)(c.Fragment,{children:[(0,c.jsx)(r,{onClick:()=>t({open:!0}),children:`Open dialog`}),(0,c.jsx)(a,{...e,onClose:()=>{t({open:!1}),e.onClose()}})]})}function s(e){let[,t]=l(),n=()=>{t({open:!1}),e.onClose()};return(0,c.jsxs)(c.Fragment,{children:[(0,c.jsx)(r,{onClick:()=>t({open:!0}),children:`Open preferences`}),(0,c.jsx)(a,{...e,onClose:n,closeAction:(0,c.jsx)(r,{variant:`ghost`,"aria-label":`Close preferences`,onClick:n,children:(0,c.jsx)(`span`,{"aria-hidden":`true`,children:`X`})})})]})}var c,l,u,d,f,p,m;function h(){return(h=e((()=>{n(),i(),c=t(),{useArgs:l}=__STORYBOOK_MODULE_PREVIEW_API__,{fn:u}=__STORYBOOK_MODULE_TEST__,d={title:`Components/Overlays/Dialog`,id:`components-dialog`,component:a,render:o,args:{open:!1,title:`Project details`,children:`This native dialog traps focus and returns it to its trigger when dismissed.`,onClose:u()},argTypes:{open:{control:`boolean`},title:{control:`text`},children:{control:`text`}},parameters:{docs:{description:{component:`Open the dialog with its trigger or the open control. Close it with the Close button or Escape, and check focus returns to the trigger. In Docs, modal content is confined to its example iframe.`},story:{inline:!1,height:`360px`}}}},f={},p={render:s,args:{title:`Preferences`,titleId:`storybook-preferences-title`},parameters:{docs:{description:{story:`titleId labels the native dialog through its heading. closeAction replaces the default button; supply an accessible name and wire its handler to the same controlled close callback.`}}}},m=[`Playground`,`CustomCloseAction`],f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: CustomCloseExample,
  args: {
    title: "Preferences",
    titleId: "storybook-preferences-title"
  },
  parameters: {
    docs: {
      description: {
        story: "titleId labels the native dialog through its heading. closeAction replaces the default button; supply an accessible name and wire its handler to the same controlled close callback."
      }
    }
  }
}`,...p.parameters?.docs?.source}}}})))()}h();export{p as CustomCloseAction,f as Playground,m as __namedExportsOrder,d as default};