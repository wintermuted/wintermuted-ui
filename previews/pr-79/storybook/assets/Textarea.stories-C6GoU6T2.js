import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-Co_-svUa.js";import{n as r,t as i}from"./utils-CH0gvZkb.js";import{n as a,t as o}from"./FieldGroup-Co_3Jwbv.js";var s,c,l;function u(){return(u=e((()=>{s=n(),r(),c=t(),l=(0,s.forwardRef)(function({className:e,...t},n){return(0,c.jsx)(`textarea`,{...t,ref:n,className:i(`wm-input wm-textarea`,e)})}),l.__docgenInfo={description:``,methods:[],displayName:`Textarea`}})))()}function d(e){let[,t]=p();return(0,f.jsx)(o,{label:`Project notes`,hint:`Include any context for your team.`,children:(0,f.jsx)(l,{...e,onChange:n=>{t({value:n.currentTarget.value}),e.onChange?.(n)}})})}var f,p,m,h,g,_,v,y;function b(){return(b=e((()=>{a(),u(),f=t(),{useArgs:p}=__STORYBOOK_MODULE_PREVIEW_API__,{fn:m}=__STORYBOOK_MODULE_TEST__,h={title:`Components/Forms/Textarea`,id:`components-textarea`,component:l,render:d,args:{value:``,rows:4,placeholder:`Add notes`,disabled:!1,onChange:m()},argTypes:{value:{control:`text`},rows:{control:`number`},disabled:{control:`boolean`}}},g={},_={args:{value:`Notes unavailable`,disabled:!0}},v={render:e=>(0,f.jsx)(o,{label:`Project notes`,hint:`Up to 200 characters.`,error:`Shorten these notes.`,children:(0,f.jsx)(l,{...e})}),args:{value:`Notes need revision`,readOnly:!0}},y=[`Playground`,`Disabled`,`Invalid`],g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  args: {
    value: "Notes unavailable",
    disabled: true
  }
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  render: args => <FieldGroup label="Project notes" hint="Up to 200 characters." error="Shorten these notes.">
    <Textarea {...args} />
  </FieldGroup>,
  args: {
    value: "Notes need revision",
    readOnly: true
  }
}`,...v.parameters?.docs?.source}}}})))()}b();export{_ as Disabled,v as Invalid,g as Playground,y as __namedExportsOrder,h as default};