import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-DhZP87Mk.js";import{n,t as r}from"./utils-Bl8MClwZ.js";import{n as i,t as a}from"./Button-CqOyoddm.js";import{n as o,t as s}from"./Dialog-DImGBcxK.js";function c({closeLabel:e,closeAction:t,placement:n=`end`,className:i,...o}){return(0,l.jsx)(s,{...o,className:r(`wm-drawer`,i),"data-placement":n,closeAction:t??(0,l.jsx)(a,{variant:`ghost`,onClick:o.onClose,children:e})})}var l;function u(){return(u=e((()=>{n(),i(),o(),l=t(),c.__docgenInfo={description:``,methods:[],displayName:`Drawer`,props:{closeLabel:{required:!0,tsType:{name:`string`},description:``},placement:{required:!1,tsType:{name:`union`,raw:`"start" | "end"`,elements:[{name:`literal`,value:`"start"`},{name:`literal`,value:`"end"`}]},description:`@default "end"`,defaultValue:{value:`"end"`,computed:!1}},closeAction:{required:!1,tsType:{name:`ReactReactElement`,raw:`React.ReactElement`},description:`Named visible action wired to onClose; otherwise closeLabel renders a Button.`}},composes:[`Omit`]}})))()}function d(e){let[,t]=p(),[n,r]=m(!1),i=()=>{r(!1),t({open:!1}),e.onClose()};return(0,f.jsxs)(f.Fragment,{children:[(0,f.jsx)(a,{onClick:()=>t({open:!0}),children:`Open drawer`}),(0,f.jsxs)(c,{...e,onClose:i,children:[(0,f.jsx)(`p`,{children:`Only explicit close actions and Escape dismiss this modal; background inertness is not page scroll locking.`}),(0,f.jsxs)(`label`,{children:[`Review note `,(0,f.jsx)(`input`,{defaultValue:`Ready for review`})]}),(0,f.jsx)(`p`,{children:(0,f.jsx)(a,{onClick:()=>r(!0),children:`Open confirmation`})}),e.children,(0,f.jsx)(a,{onClick:i,children:`Done reviewing`}),(0,f.jsx)(s,{open:n,title:`Confirm review`,onClose:()=>r(!1),children:(0,f.jsx)(`p`,{children:`Escape closes only this active modal and restores focus inside the drawer.`})})]})]})}var f,p,m,h,g,_,v,y,b,x,S,C,w;function T(){return(T=e((()=>{i(),o(),u(),f=t(),{useArgs:p,useState:m}=__STORYBOOK_MODULE_PREVIEW_API__,{expect:h,fn:g,waitFor:_}=__STORYBOOK_MODULE_TEST__,v={title:`Components/Overlays/Drawer`,id:`components-drawer`,component:c,render:d,args:{open:!1,title:`Review details`,closeLabel:`Close details`,onClose:g()},argTypes:{placement:{control:`select`,options:[`start`,`end`]}},parameters:{docs:{story:{inline:!1,height:`480px`},description:{component:`Controlled native Dialog composition at a logical start/end edge. The body scrolls without hiding the close action; there is no document scroll lock or backdrop dismissal. Use FilterPanel for non-modal filters and sidebar layouts for persistent navigation.`}}}},y={},b={args:{placement:`start`}},x={args:{children:Array.from({length:24},(e,t)=>(0,f.jsxs)(`p`,{children:[`Review section `,t+1,`: Long content scrolls within the body while the close action stays visible.`]},t))}},S={decorators:[e=>(0,f.jsx)(`div`,{dir:`rtl`,children:(0,f.jsx)(e,{})})],args:{placement:`start`}},C={play:async({canvas:e,userEvent:t})=>{let n=e.getByRole(`button`,{name:`Open drawer`});for(let r=0;r<2;r+=1){await t.click(n);let r=await e.findByRole(`dialog`,{name:`Review details`});await h(r.matches(`:modal`)).toBe(!0);let i=e.getByRole(`button`,{name:`Close details`});await h(i).toHaveFocus(),await t.click(i),await _(async()=>{await h(e.queryByRole(`dialog`)).not.toBeInTheDocument(),await h(n).toHaveFocus()})}}},w=[`Playground`,`Start`,`LongContent`,`RightToLeft`,`OpenAndClose`],y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: {
    placement: "start"
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  args: {
    children: Array.from({
      length: 24
    }, (_, index) => <p key={index}>Review section {index + 1}: Long content scrolls within the body while the close action stays visible.</p>)
  }
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div dir="rtl"><Story /></div>],
  args: {
    placement: "start"
  }
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvas,
    userEvent
  }) => {
    const trigger = canvas.getByRole("button", {
      name: "Open drawer"
    });
    for (let index = 0; index < 2; index += 1) {
      await userEvent.click(trigger);
      const dialog = await canvas.findByRole("dialog", {
        name: "Review details"
      });
      await expect(dialog.matches(":modal")).toBe(true);
      const close = canvas.getByRole("button", {
        name: "Close details"
      });
      await expect(close).toHaveFocus();
      await userEvent.click(close);
      await waitFor(async () => {
        await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
        await expect(trigger).toHaveFocus();
      });
    }
  }
}`,...C.parameters?.docs?.source}}}})))()}T();export{x as LongContent,C as OpenAndClose,y as Playground,S as RightToLeft,b as Start,w as __namedExportsOrder,v as default};