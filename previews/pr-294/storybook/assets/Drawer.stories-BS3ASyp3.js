import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-BL2YPbr1.js";import{r,t as i}from"./utils-BVVOthBi.js";import{n as a,t as o}from"./Button-DEvKh3DA.js";import{n as s,t as c}from"./Dialog-CW9DI1sF.js";import{n as l,r as u,t as d}from"./withOpenState-BU9Aj0M-.js";function f({closeLabel:e,closeAction:t,placement:n=`end`,className:r,titleId:a,bodyProps:s,...l}){let u=(0,p.useId)(),d=a??u;return(0,m.jsx)(c,{...l,titleId:d,className:i(`wm-drawer`,r),"data-placement":n,bodyProps:{...s,role:`region`,tabIndex:0,"aria-labelledby":d},closeAction:t??(0,m.jsx)(o,{variant:`ghost`,onClick:l.onClose,children:e})})}var p,m;function h(){return(h=e((()=>{p=n(),r(),a(),s(),m=t(),f.__docgenInfo={description:`Shows a modal panel that slides in from the side of the screen.

It is a {@link Dialog} whose body is a scrollable region named by the title, with a close button
unless \`closeAction\` replaces it.`,methods:[],displayName:`Drawer`,props:{closeLabel:{required:!0,tsType:{name:`string`},description:`The text of the default close button.`},placement:{required:!1,tsType:{name:`union`,raw:`"start" | "end"`,elements:[{name:`literal`,value:`"start"`},{name:`literal`,value:`"end"`}]},description:`The side the drawer opens from, following the text direction. Defaults to \`end\`.

@default "end"`,defaultValue:{value:`"end"`,computed:!1}},closeAction:{required:!1,tsType:{name:`ReactReactElement`,raw:`React.ReactElement`},description:`Named visible action wired to onClose; otherwise closeLabel renders a Button.`},bodyProps:{required:!1,tsType:{name:`Omit`,elements:[{name:`ReactHTMLAttributes`,raw:`React.HTMLAttributes<HTMLDivElement>`,elements:[{name:`HTMLDivElement`}]},{name:`union`,raw:`"children" | "role" | "tabIndex" | "aria-label" | "aria-labelledby"`,elements:[{name:`literal`,value:`"children"`},{name:`literal`,value:`"role"`},{name:`literal`,value:`"tabIndex"`},{name:`literal`,value:`"aria-label"`},{name:`literal`,value:`"aria-labelledby"`}]}],raw:`Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children" | "role" | "tabIndex" | "aria-label" | "aria-labelledby"
>`},description:`Additive body attributes; Drawer owns the named keyboard-scrollable region.`}},composes:[`Omit`]}})))()}function g(){let[e,t]=(0,_.useState)(!1);return(0,v.jsxs)(v.Fragment,{children:[(0,v.jsx)(`p`,{children:`Text-only content can be read with the keyboard, even with long translated close copy.`}),(0,v.jsx)(o,{onClick:()=>t(!0),children:`Open reading drawer`}),(0,v.jsx)(f,{open:e,title:`Reading details`,closeLabel:`Close reading details and return to the previous workspace without making any changes`,onClose:()=>t(!1),children:Array.from({length:30},(e,t)=>(0,v.jsxs)(`p`,{children:[`Reading section `,t+1,`: Focus the named content region with Tab, then use Page Down or arrow keys to read the remaining text. Escape returns to the opener.`]},t))})]})}var _,v;function y(){return(y=e((()=>{_=n(),a(),s(),h(),v=t(),g.__docgenInfo={description:`Shows a button that opens a drawer of long text that can be read with the keyboard.`,methods:[],displayName:`DrawerReadingExample`}})))()}function b(e){let[t,n]=l(),[r,i]=(0,x.useState)(!1),a=()=>{i(!1),n(!1),e.onClose()};return(0,S.jsxs)(S.Fragment,{children:[(0,S.jsx)(o,{onClick:()=>n(!0),children:`Open drawer`}),(0,S.jsxs)(f,{...e,open:t,onClose:a,children:[(0,S.jsx)(`p`,{children:`Only explicit close actions and Escape dismiss this modal; background inertness is not page scroll locking.`}),(0,S.jsxs)(`label`,{children:[`Review note `,(0,S.jsx)(`input`,{defaultValue:`Ready for review`})]}),(0,S.jsx)(`p`,{children:(0,S.jsx)(o,{onClick:()=>i(!0),children:`Open confirmation`})}),e.children,(0,S.jsx)(o,{onClick:a,children:`Done reviewing`}),(0,S.jsx)(c,{open:r,title:`Confirm review`,onClose:()=>i(!1),children:(0,S.jsx)(`p`,{children:`Escape closes only this active modal and restores focus inside the drawer.`})})]}),(0,S.jsx)(g,{})]})}var x,S,C,w,T,E,D,O,k,A,j,M,N;function P(){return(P=e((()=>{x=n(),a(),s(),h(),y(),d(),S=t(),{expect:C,fn:w,waitFor:T}=__STORYBOOK_MODULE_TEST__,E={title:`Components/Overlays/Drawer`,id:`components-drawer`,component:f,decorators:[u],render:b,args:{open:!1,title:`Review details`,closeLabel:`Close details`,onClose:w()},argTypes:{placement:{control:`select`,options:[`start`,`end`]}},parameters:{docs:{story:{inline:!1,height:`480px`},description:{component:`Controlled native Dialog composition at a logical start/end edge. The body scrolls without hiding the close action; there is no document scroll lock or backdrop dismissal. Use FilterPanel for non-modal filters and sidebar layouts for persistent navigation.`}}}},D={},O={args:{placement:`start`}},k={args:{children:Array.from({length:24},(e,t)=>(0,S.jsxs)(`p`,{children:[`Review section `,t+1,`: Long content scrolls within the body while the close action stays visible.`]},t))}},A={render:()=>(0,S.jsx)(g,{})},j={decorators:[e=>(0,S.jsx)(`div`,{dir:`rtl`,children:(0,S.jsx)(e,{})})],args:{placement:`start`}},M={play:async({canvas:e,userEvent:t})=>{let n=e.getByRole(`button`,{name:`Open drawer`});for(let r=0;r<2;r+=1){await t.click(n);let r=await e.findByRole(`dialog`,{name:`Review details`});await C(r.matches(`:modal`)).toBe(!0);let i=e.getByRole(`button`,{name:`Close details`});await C(i).toHaveFocus(),await t.click(i),await T(async()=>{await C(e.queryByRole(`dialog`)).not.toBeInTheDocument(),await C(n).toHaveFocus()})}}},N=[`Playground`,`Start`,`LongContent`,`TextOnlyLongCloseLabel`,`RightToLeft`,`OpenAndClose`],D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  args: {
    placement: "start"
  }
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  args: {
    children: Array.from({
      length: 24
    }, (_, index) => <p key={index}>
        Review section {index + 1}: Long content scrolls within the body while the close action
        stays visible.
      </p>)
  }
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  render: () => <DrawerReadingExample />
}`,...A.parameters?.docs?.source}}},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div dir="rtl">
        <Story />
      </div>],
  args: {
    placement: "start"
  }
}`,...j.parameters?.docs?.source}}},M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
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
}`,...M.parameters?.docs?.source}}}})))()}P();export{k as LongContent,M as OpenAndClose,D as Playground,j as RightToLeft,O as Start,A as TextOnlyLongCloseLabel,N as __namedExportsOrder,E as default};