import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-Cx4MuHVO.js";import{n,t as r}from"./Textarea-wp8FKzXm.js";import{n as i,t as a}from"./FieldGroup-CdO_pzj5.js";function o(e){let[,t]=c();return(0,s.jsx)(a,{label:`Project notes`,hint:`Include any context for your team.`,children:(0,s.jsx)(r,{...e,onChange:n=>{t({value:n.currentTarget.value}),e.onChange?.(n)}})})}var s,c,l,u,d,f,p,m;function h(){return(h=e((()=>{i(),n(),s=t(),{useArgs:c}=__STORYBOOK_MODULE_PREVIEW_API__,{fn:l}=__STORYBOOK_MODULE_TEST__,u={title:`Components/Forms/Textarea`,id:`components-textarea`,component:r,render:o,args:{value:``,rows:4,placeholder:`Add notes`,disabled:!1,onChange:l()},argTypes:{value:{control:`text`},rows:{control:`number`},disabled:{control:`boolean`}}},d={},f={args:{value:`Notes unavailable`,disabled:!0}},p={render:e=>(0,s.jsx)(a,{label:`Project notes`,hint:`Up to 200 characters.`,error:`Shorten these notes.`,children:(0,s.jsx)(r,{...e})}),args:{value:`Notes need revision`,readOnly:!0}},m=[`Playground`,`Disabled`,`Invalid`],d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    value: "Notes unavailable",
    disabled: true
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: args => <FieldGroup label="Project notes" hint="Up to 200 characters." error="Shorten these notes.">
      <Textarea {...args} />
    </FieldGroup>,
  args: {
    value: "Notes need revision",
    readOnly: true
  }
}`,...p.parameters?.docs?.source}}}})))()}h();export{f as Disabled,p as Invalid,d as Playground,m as __namedExportsOrder,u as default};