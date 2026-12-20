import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-jeMegm-S.js";import{n as r,t as i}from"./utils-b4B95o6S.js";import{n as a,t as o}from"./Button-Bp6OVFbK.js";import{n as s,t as c}from"./Dialog-i1S_BPYu.js";function l({closeLabel:e,closeAction:t,placement:n=`end`,className:r,titleId:a,bodyProps:s,...l}){let f=(0,u.useId)(),p=a??f;return(0,d.jsx)(c,{...l,titleId:p,className:i(`wm-drawer`,r),"data-placement":n,bodyProps:{...s,role:`region`,tabIndex:0,"aria-labelledby":p},closeAction:t??(0,d.jsx)(o,{variant:`ghost`,onClick:l.onClose,children:e})})}var u,d;function f(){return(f=e((()=>{u=n(),r(),a(),s(),d=t(),l.__docgenInfo={description:`Shows a modal panel that slides in from the side of the screen.

It is a {@link Dialog} whose body is a scrollable region named by the title, with a close button
unless \`closeAction\` replaces it.`,methods:[],displayName:`Drawer`,props:{closeLabel:{required:!0,tsType:{name:`string`},description:`The text of the default close button.`},placement:{required:!1,tsType:{name:`union`,raw:`"start" | "end"`,elements:[{name:`literal`,value:`"start"`},{name:`literal`,value:`"end"`}]},description:`The side the drawer opens from, following the text direction. Defaults to \`end\`.

@default "end"`,defaultValue:{value:`"end"`,computed:!1}},closeAction:{required:!1,tsType:{name:`ReactReactElement`,raw:`React.ReactElement`},description:`Named visible action wired to onClose; otherwise closeLabel renders a Button.`},bodyProps:{required:!1,tsType:{name:`Omit`,elements:[{name:`ReactHTMLAttributes`,raw:`React.HTMLAttributes<HTMLDivElement>`,elements:[{name:`HTMLDivElement`}]},{name:`union`,raw:`"children" | "role" | "tabIndex" | "aria-label" | "aria-labelledby"`,elements:[{name:`literal`,value:`"children"`},{name:`literal`,value:`"role"`},{name:`literal`,value:`"tabIndex"`},{name:`literal`,value:`"aria-label"`},{name:`literal`,value:`"aria-labelledby"`}]}],raw:`Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "role" | "tabIndex" | "aria-label" | "aria-labelledby">`},description:`Additive body attributes; Drawer owns the named keyboard-scrollable region.`}},composes:[`Omit`]}})))()}function p(){let[e,t]=(0,m.useState)(!1);return(0,h.jsxs)(h.Fragment,{children:[(0,h.jsx)(`p`,{children:`Text-only content can be read with the keyboard, even with long translated close copy.`}),(0,h.jsx)(o,{onClick:()=>t(!0),children:`Open reading drawer`}),(0,h.jsx)(l,{open:e,title:`Reading details`,closeLabel:`Close reading details and return to the previous workspace without making any changes`,onClose:()=>t(!1),children:Array.from({length:30},(e,t)=>(0,h.jsxs)(`p`,{children:[`Reading section `,t+1,`: Focus the named content region with Tab, then use Page Down or arrow keys to read the remaining text. Escape returns to the opener.`]},t))})]})}var m,h;function g(){return(g=e((()=>{m=n(),a(),s(),f(),h=t(),p.__docgenInfo={description:`Shows a button that opens a drawer of long text that can be read with the keyboard.`,methods:[],displayName:`DrawerReadingExample`}})))()}function _(e){let[,t]=y(),[n,r]=b(!1),i=()=>{r(!1),t({open:!1}),e.onClose()};return(0,v.jsxs)(v.Fragment,{children:[(0,v.jsx)(o,{onClick:()=>t({open:!0}),children:`Open drawer`}),(0,v.jsxs)(l,{...e,onClose:i,children:[(0,v.jsx)(`p`,{children:`Only explicit close actions and Escape dismiss this modal; background inertness is not page scroll locking.`}),(0,v.jsxs)(`label`,{children:[`Review note `,(0,v.jsx)(`input`,{defaultValue:`Ready for review`})]}),(0,v.jsx)(`p`,{children:(0,v.jsx)(o,{onClick:()=>r(!0),children:`Open confirmation`})}),e.children,(0,v.jsx)(o,{onClick:i,children:`Done reviewing`}),(0,v.jsx)(c,{open:n,title:`Confirm review`,onClose:()=>r(!1),children:(0,v.jsx)(`p`,{children:`Escape closes only this active modal and restores focus inside the drawer.`})})]}),(0,v.jsx)(p,{})]})}var v,y,b,x,S,C,w,T,E,D,O,k,A,j;function M(){return(M=e((()=>{a(),s(),f(),g(),v=t(),{useArgs:y,useState:b}=__STORYBOOK_MODULE_PREVIEW_API__,{expect:x,fn:S,waitFor:C}=__STORYBOOK_MODULE_TEST__,w={title:`Components/Overlays/Drawer`,id:`components-drawer`,component:l,render:_,args:{open:!1,title:`Review details`,closeLabel:`Close details`,onClose:S()},argTypes:{placement:{control:`select`,options:[`start`,`end`]}},parameters:{docs:{story:{inline:!1,height:`480px`},description:{component:`Controlled native Dialog composition at a logical start/end edge. The body scrolls without hiding the close action; there is no document scroll lock or backdrop dismissal. Use FilterPanel for non-modal filters and sidebar layouts for persistent navigation.`}}}},T={},E={args:{placement:`start`}},D={args:{children:Array.from({length:24},(e,t)=>(0,v.jsxs)(`p`,{children:[`Review section `,t+1,`: Long content scrolls within the body while the close action stays visible.`]},t))}},O={render:()=>(0,v.jsx)(p,{})},k={decorators:[e=>(0,v.jsx)(`div`,{dir:`rtl`,children:(0,v.jsx)(e,{})})],args:{placement:`start`}},A={play:async({canvas:e,userEvent:t})=>{let n=e.getByRole(`button`,{name:`Open drawer`});for(let r=0;r<2;r+=1){await t.click(n);let r=await e.findByRole(`dialog`,{name:`Review details`});await x(r.matches(`:modal`)).toBe(!0);let i=e.getByRole(`button`,{name:`Close details`});await x(i).toHaveFocus(),await t.click(i),await C(async()=>{await x(e.queryByRole(`dialog`)).not.toBeInTheDocument(),await x(n).toHaveFocus()})}}},j=[`Playground`,`Start`,`LongContent`,`TextOnlyLongCloseLabel`,`RightToLeft`,`OpenAndClose`],T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  args: {
    placement: "start"
  }
}`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  args: {
    children: Array.from({
      length: 24
    }, (_, index) => <p key={index}>Review section {index + 1}: Long content scrolls within the body while the close action stays visible.</p>)
  }
}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  render: () => <DrawerReadingExample />
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div dir="rtl"><Story /></div>],
  args: {
    placement: "start"
  }
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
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
}`,...A.parameters?.docs?.source}}}})))()}M();export{D as LongContent,A as OpenAndClose,T as Playground,k as RightToLeft,E as Start,O as TextOnlyLongCloseLabel,j as __namedExportsOrder,w as default};