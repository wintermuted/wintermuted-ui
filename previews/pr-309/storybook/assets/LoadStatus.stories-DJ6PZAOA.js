import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-Cx4MuHVO.js";import{n,t as r}from"./Button-CW6Oubvg.js";import{n as i,t as a}from"./LoadStatus-Pk7ry7-F.js";import{n as o,t as s}from"./Tooltip-Db4pfC_6.js";var c,l,u,d,f,p,m,h,g,_,v,y;function b(){return(b=e((()=>{n(),i(),o(),c=t(),{fn:l}=__STORYBOOK_MODULE_TEST__,u={title:`Components/Feedback/LoadStatus`,id:`components-loadstatus`,component:a,args:{issues:[],warnings:[],loading:!1,labels:{retry:`Retry records`,loading:`Loading records`}},argTypes:{loading:{control:`boolean`},issues:{control:!1},warnings:{control:`object`},labels:{control:`object`},formatMessage:{control:!1},renderHelp:{control:!1},retryIcon:{control:!1},loadingIcon:{control:!1}},parameters:{docs:{description:{component:`Context-free loading, error and warning announcements. The host supplies messages, retries and optional help positioning. Retry does not bubble into surrounding disclosures.`}}}},d={},f={args:{loading:!0}},p={args:{warnings:[`Some records are incomplete.`]}},m={args:{loading:!0,warnings:[`Some records are incomplete.`]}},h={args:{issues:[{message:`Records could not be loaded.`,retry:l()}]}},g={args:{loading:!0,issues:[{message:`Records could not be loaded.`,retry:l()}]}},_={args:{warnings:[`Archived records are excluded.`],renderHelp:({message:e})=>(0,c.jsx)(s,{text:e,children:(0,c.jsx)(r,{variant:`ghost`,"aria-label":`About excluded records`,children:`?`})})}},v={args:{issues:[{message:`Records could not be loaded.`,retry:l()}],warnings:[`Some records are incomplete.`,`Archived records are excluded.`],formatMessage:(e,t)=>`${e.join(` `)} Warnings (${t.length}): ${t.join(` `)}`},parameters:{docs:{description:{story:"`formatMessage` composes the one announced message, such as a message from your translation catalog, instead of joining the parts with spaces."}}}},y=[`Idle`,`Loading`,`Warning`,`LoadingWithWarning`,`ErrorWithRetry`,`Recovering`,`WithHelp`,`FormattedMessage`],d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    loading: true
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    warnings: ["Some records are incomplete."]
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    loading: true,
    warnings: ["Some records are incomplete."]
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: {
    issues: [{
      message: "Records could not be loaded.",
      retry: fn()
    }]
  }
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    loading: true,
    issues: [{
      message: "Records could not be loaded.",
      retry: fn()
    }]
  }
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  args: {
    warnings: ["Archived records are excluded."],
    renderHelp: ({
      message
    }) => <Tooltip text={message}>
        <Button variant="ghost" aria-label="About excluded records">
          ?
        </Button>
      </Tooltip>
  }
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  args: {
    issues: [{
      message: "Records could not be loaded.",
      retry: fn()
    }],
    warnings: ["Some records are incomplete.", "Archived records are excluded."],
    formatMessage: (errors, warnings) => \`\${errors.join(" ")} Warnings (\${warnings.length}): \${warnings.join(" ")}\`
  },
  parameters: {
    docs: {
      description: {
        story: "\`formatMessage\` composes the one announced message, such as a message from your translation catalog, instead of joining the parts with spaces."
      }
    }
  }
}`,...v.parameters?.docs?.source}}}})))()}b();export{h as ErrorWithRetry,v as FormattedMessage,d as Idle,f as Loading,m as LoadingWithWarning,g as Recovering,p as Warning,_ as WithHelp,y as __namedExportsOrder,u as default};