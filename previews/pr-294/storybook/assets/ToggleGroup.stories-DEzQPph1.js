import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-BL2YPbr1.js";import{n,t as r}from"./ToggleGroup-D5uRekSw.js";var i,a,o,s,c,l,u,d,f,p,m,h,g;function _(){return(_=e((()=>{n(),i=t(),{useArgs:a}=__STORYBOOK_MODULE_PREVIEW_API__,{expect:o,fn:s}=__STORYBOOK_MODULE_TEST__,c={title:`Components/Forms/ToggleGroup`,id:`components-togglegroup`,render:function(e){let[,t]=a();return(0,i.jsx)(r,{...e,onChange:n=>{t({value:n}),e.onChange(n)}})},args:{label:`Project view`,value:`list`,onChange:s(),disabled:!1,options:[{value:`list`,label:`List`},{value:`board`,label:`Board`},{value:`calendar`,label:`Calendar`,disabled:!0}],orientation:`horizontal`,appearance:`segmented`,fullWidth:!1},argTypes:{value:{control:`select`,options:[`list`,`board`]},options:{control:!1},disabled:{control:`boolean`},orientation:{control:`select`,options:[`horizontal`,`vertical`]},appearance:{control:`select`,options:[`segmented`,`outline`,`swatches`]},fullWidth:{control:`boolean`}}},l={},u={args:{appearance:`outline`}},d={args:{orientation:`vertical`}},f={args:{disabled:!0}},p={args:{label:`Accent color`,appearance:`swatches`,options:[{value:`list`,label:`Blue ink`,swatchColor:`var(--wm-color-accent)`},{value:`board`,label:`Green ink`,swatchColor:`var(--wm-color-success)`}]}},m={decorators:[e=>(0,i.jsx)(`div`,{dir:`rtl`,children:(0,i.jsx)(e,{})})],parameters:{docs:{description:{story:`Segment dividers follow inherited direction. Tab moves between enabled native buttons; Space/Enter selects. Windows forced-colors keeps selected underline, focus and disabled text visible.`}}}},h={args:{label:`Display mode`,value:`summary`,options:[{value:`summary`,label:`Summary`},{value:`unavailable`,label:`Unavailable`},{value:`details`,label:`Details`},{value:`archived`,label:`Archived`}]},decorators:[e=>(0,i.jsx)(`div`,{style:{maxWidth:240},children:(0,i.jsx)(e,{})})],parameters:{docs:{description:{story:`Buttons that don't fit wrap onto rows, divided by a line, so long or translated labels aren't cut off.`}}},play:async({canvas:e})=>{let t=e.getByRole(`group`,{name:`Display mode`}).getBoundingClientRect();for(let n of e.getAllByRole(`button`)){let{left:e,right:r}=n.getBoundingClientRect();await o(e).toBeGreaterThanOrEqual(t.left-.5),await o(r).toBeLessThanOrEqual(t.right+.5)}}},g=[`Playground`,`Outline`,`Vertical`,`Disabled`,`Swatches`,`RightToLeft`,`Wrapping`],l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    appearance: "outline"
  }
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    orientation: "vertical"
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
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
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div dir="rtl">
        <Story />
      </div>],
  parameters: {
    docs: {
      description: {
        story: "Segment dividers follow inherited direction. Tab moves between enabled native buttons; Space/Enter selects. Windows forced-colors keeps selected underline, focus and disabled text visible."
      }
    }
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Display mode",
    value: "summary",
    options: [{
      value: "summary",
      label: "Summary"
    }, {
      value: "unavailable",
      label: "Unavailable"
    }, {
      value: "details",
      label: "Details"
    }, {
      value: "archived",
      label: "Archived"
    }]
  },
  decorators: [Story => <div style={{
    maxWidth: 240
  }}>
        <Story />
      </div>],
  parameters: {
    docs: {
      description: {
        story: "Buttons that don't fit wrap onto rows, divided by a line, so long or translated labels aren't cut off."
      }
    }
  },
  play: async ({
    canvas
  }) => {
    const group = canvas.getByRole("group", {
      name: "Display mode"
    }).getBoundingClientRect();
    for (const button of canvas.getAllByRole("button")) {
      const {
        left,
        right
      } = button.getBoundingClientRect();
      await expect(left).toBeGreaterThanOrEqual(group.left - 0.5);
      await expect(right).toBeLessThanOrEqual(group.right + 0.5);
    }
  }
}`,...h.parameters?.docs?.source}}}})))()}_();export{f as Disabled,u as Outline,l as Playground,m as RightToLeft,p as Swatches,d as Vertical,h as Wrapping,g as __namedExportsOrder,c as default};