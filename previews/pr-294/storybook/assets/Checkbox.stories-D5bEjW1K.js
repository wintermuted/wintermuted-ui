import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-BL2YPbr1.js";import{n,t as r}from"./Checkbox-wDnq1xMd.js";import{n as i,t as a}from"./Button-DEvKh3DA.js";import{n as o,t as s}from"./FieldGroup-0ott1Tfq.js";function c(e){let[,t]=u();return(0,l.jsx)(s,{label:`Accept terms`,hint:`Required before saving.`,children:(0,l.jsx)(r,{...e,onChange:n=>{t({checked:n.currentTarget.checked}),e.onChange?.(n)}})})}var l,u,d,f,p,m,h,g;function _(){return(_=e((()=>{i(),n(),o(),l=t(),{useArgs:u}=__STORYBOOK_MODULE_PREVIEW_API__,{fn:d}=__STORYBOOK_MODULE_TEST__,f={title:`Components/Forms/Checkbox`,id:`components-checkbox`,component:r,render:c,args:{checked:!1,disabled:!1,required:!0,name:`terms`,value:`accepted`,onChange:d()},argTypes:{checked:{control:`boolean`},disabled:{control:`boolean`},required:{control:`boolean`}}},p={},m={args:{checked:!0,disabled:!0}},h={render:()=>(0,l.jsxs)(`form`,{style:{display:`grid`,gap:`var(--wm-space-3)`,justifyItems:`start`},children:[(0,l.jsx)(s,{label:`Accept terms`,children:(0,l.jsx)(r,{name:`terms`,defaultChecked:!0})}),(0,l.jsx)(a,{type:`reset`,variant:`secondary`,children:`Reset preference`})]})},g=[`Playground`,`Disabled`,`Uncontrolled`],p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    checked: true,
    disabled: true
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  render: () => <form style={{
    display: "grid",
    gap: "var(--wm-space-3)",
    justifyItems: "start"
  }}>
      <FieldGroup label="Accept terms">
        <Checkbox name="terms" defaultChecked />
      </FieldGroup>
      <Button type="reset" variant="secondary">
        Reset preference
      </Button>
    </form>
}`,...h.parameters?.docs?.source}}}})))()}_();export{m as Disabled,p as Playground,h as Uncontrolled,g as __namedExportsOrder,f as default};