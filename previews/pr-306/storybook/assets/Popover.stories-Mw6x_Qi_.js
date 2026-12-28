import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-Cx4MuHVO.js";import{n as r,t as i}from"./Input-CEkshwi9.js";import{n as a,t as o}from"./Button-CW6Oubvg.js";import{n as s,t as c}from"./FieldGroup-CdO_pzj5.js";import{n as l,t as u}from"./Popover-27UNX3D9.js";import{n as d,t as f}from"./Dialog-DHNh94hL.js";var p,m,h,g,_,v,y,b,x,S;function C(){return(C=e((()=>{p=n(),a(),d(),s(),r(),l(),m=t(),{fn:h}=__STORYBOOK_MODULE_TEST__,g={title:`Components/Overlays/Popover`,id:`components-popover`,component:u,args:{label:`Edit note`,children:`Interactive anchored content.`,onOpenChange:h()},parameters:{docs:{description:{component:`Non-modal native top-layer content. Escape/trigger restore focus; outside pointer and focus leaving preserve the destination. Tab is never trapped. Requires native Popover API and ResizeObserver.`}}}},_={},v={render:function(e){let[t,n]=(0,p.useState)(!1),[r,a]=(0,p.useState)(`Project draft`),s=(0,p.useRef)(null);return(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(u,{...e,open:t,initialFocusRef:s,onOpenChange:(t,r)=>{n(t),e.onOpenChange?.(t,r)},trigger:e=>(0,m.jsx)(o,{variant:`ghost`,...e}),children:(0,m.jsxs)(`form`,{style:{display:`grid`,gap:`var(--wm-space-3)`},onSubmit:e=>{e.preventDefault(),a(s.current.value),n(!1)},children:[(0,m.jsx)(`h3`,{children:`Project details`}),(0,m.jsx)(c,{label:`Project name`,children:(0,m.jsx)(i,{ref:s,defaultValue:r,required:!0})}),(0,m.jsxs)(`p`,{children:[(0,m.jsx)(o,{type:`submit`,children:`Save project`}),` `,(0,m.jsx)(o,{variant:`ghost`,onClick:()=>n(!1),children:`Cancel edit`})]})]})}),` `,(0,m.jsx)(o,{variant:`ghost`,children:`Next action`}),(0,m.jsxs)(`p`,{role:`status`,children:[`Saved name: `,r]})]})},args:{label:`Edit project`}},y={render:e=>(0,m.jsxs)(u,{...e,children:[(0,m.jsx)(`h3`,{children:`Context tools`}),(0,m.jsx)(u,{label:`Edit nested note`,children:(0,m.jsx)(c,{label:`Note`,children:(0,m.jsx)(i,{})})})]})},b={...v,args:{label:`Edit project`,placement:`below`,align:`end`},decorators:[e=>(0,m.jsx)(`div`,{style:{position:`fixed`,insetBlockEnd:`1rem`,insetInlineEnd:`1rem`},children:(0,m.jsx)(e,{})})],parameters:{docs:{description:{story:`The contextual form near the lower inline-end viewport edge flips above its trigger and remains within the viewport. Inspect both narrow and wide canvases.`}}}},x={render:function(e){let[t,n]=(0,p.useState)(!1);return(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(o,{onClick:()=>n(!0),children:`Open workspace`}),(0,m.jsx)(f,{open:t,onClose:()=>n(!1),title:`Workspace`,children:(0,m.jsx)(u,{...e,children:(0,m.jsx)(c,{label:`Workspace note`,children:(0,m.jsx)(i,{})})})})]})},parameters:{docs:{story:{inline:!1,height:`400px`}}}},S=[`Playground`,`ContextualForm`,`Nested`,`EdgePlacement`,`InsideDialog`],_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  render: function Form(args) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("Project draft");
    const input = useRef<HTMLInputElement>(null);
    return <>
        <Popover {...args} open={open} initialFocusRef={input} onOpenChange={(next, reason) => {
        setOpen(next);
        args.onOpenChange?.(next, reason);
      }} trigger={props => <Button variant="ghost" {...props} />}>
          <form style={{
          display: "grid",
          gap: "var(--wm-space-3)"
        }} onSubmit={event => {
          event.preventDefault();
          setName(input.current!.value);
          setOpen(false);
        }}>
            <h3>Project details</h3>
            <FieldGroup label="Project name">
              <Input ref={input} defaultValue={name} required />
            </FieldGroup>
            <p>
              <Button type="submit">Save project</Button>{" "}
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel edit
              </Button>
            </p>
          </form>
        </Popover>{" "}
        <Button variant="ghost">Next action</Button>
        <p role="status">Saved name: {name}</p>
      </>;
  },
  args: {
    label: "Edit project"
  }
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: args => <Popover {...args}>
      <h3>Context tools</h3>
      <Popover label="Edit nested note">
        <FieldGroup label="Note">
          <Input />
        </FieldGroup>
      </Popover>
    </Popover>
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  ...ContextualForm,
  args: {
    label: "Edit project",
    placement: "below",
    align: "end"
  },
  decorators: [Story => <div style={{
    position: "fixed",
    insetBlockEnd: "1rem",
    insetInlineEnd: "1rem"
  }}>
        <Story />
      </div>],
  parameters: {
    docs: {
      description: {
        story: "The contextual form near the lower inline-end viewport edge flips above its trigger and remains within the viewport. Inspect both narrow and wide canvases."
      }
    }
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  render: function InDialog(args) {
    const [open, setOpen] = useState(false);
    return <>
        <Button onClick={() => setOpen(true)}>Open workspace</Button>
        <Dialog open={open} onClose={() => setOpen(false)} title="Workspace">
          <Popover {...args}>
            <FieldGroup label="Workspace note">
              <Input />
            </FieldGroup>
          </Popover>
        </Dialog>
      </>;
  },
  parameters: {
    docs: {
      story: {
        inline: false,
        height: "400px"
      }
    }
  }
}`,...x.parameters?.docs?.source}}}})))()}C();export{v as ContextualForm,b as EdgePlacement,x as InsideDialog,y as Nested,_ as Playground,S as __namedExportsOrder,g as default};