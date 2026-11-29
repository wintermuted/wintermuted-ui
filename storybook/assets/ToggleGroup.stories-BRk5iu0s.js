import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-CJHNE1Pj.js";import{n,t as r}from"./ToggleGroup-rYLVQ_fY.js";var i,a,o,s,c,l,u,d,f,p,m;function h(){return(h=e((()=>{n(),i=t(),{useArgs:a}=__STORYBOOK_MODULE_PREVIEW_API__,{fn:o}=__STORYBOOK_MODULE_TEST__,s={title:`Components/Forms/ToggleGroup`,id:`components-togglegroup`,render:function(e){let[,t]=a();return(0,i.jsx)(r,{...e,onChange:n=>{t({value:n}),e.onChange(n)}})},args:{label:`Project view`,value:`list`,onChange:o(),disabled:!1,options:[{value:`list`,label:`List`},{value:`board`,label:`Board`},{value:`calendar`,label:`Calendar`,disabled:!0}],orientation:`horizontal`,appearance:`segmented`,fullWidth:!1},argTypes:{value:{control:`select`,options:[`list`,`board`]},options:{control:!1},disabled:{control:`boolean`},orientation:{control:`select`,options:[`horizontal`,`vertical`]},appearance:{control:`select`,options:[`segmented`,`outline`,`swatches`]},fullWidth:{control:`boolean`}}},c={},l={args:{appearance:`outline`}},u={args:{orientation:`vertical`}},d={args:{disabled:!0}},f={args:{label:`Accent color`,appearance:`swatches`,options:[{value:`list`,label:`Blue ink`,swatchColor:`var(--wm-color-accent)`},{value:`board`,label:`Green ink`,swatchColor:`var(--wm-color-success)`}]}},p={decorators:[e=>(0,i.jsx)(`div`,{dir:`rtl`,children:(0,i.jsx)(e,{})})],parameters:{docs:{description:{story:`Segment dividers follow inherited direction. Tab moves between enabled native buttons; Space/Enter selects. Windows forced-colors keeps selected underline, focus and disabled text visible.`}}}},m=[`Playground`,`Outline`,`Vertical`,`Disabled`,`Swatches`,`RightToLeft`],c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{}`,...c.parameters?.docs?.source}}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    appearance: "outline"
  }
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    orientation: "vertical"
  }
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Accent color",
    appearance: "swatches",
    options: [{
      value: "list",
      label: "Blue ink",
      swatchColor: "var(--wm-color-accent)"
    }, {
      value: "board",
      label: "Green ink",
      swatchColor: "var(--wm-color-success)"
    }]
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div dir="rtl"><Story /></div>],
  parameters: {
    docs: {
      description: {
        story: "Segment dividers follow inherited direction. Tab moves between enabled native buttons; Space/Enter selects. Windows forced-colors keeps selected underline, focus and disabled text visible."
      }
    }
  }
}`,...p.parameters?.docs?.source}}}})))()}h();export{d as Disabled,l as Outline,c as Playground,p as RightToLeft,f as Swatches,u as Vertical,m as __namedExportsOrder,s as default};