import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-BmkgXAOf.js";import{n as r,t as i}from"./Button-Ck8M-igC.js";import{n as a,t as o}from"./Dialog-BIzWcsFj.js";function s(e){let[,t]=f();return(0,d.jsxs)(d.Fragment,{children:[(0,d.jsx)(i,{onClick:()=>t({open:!0}),children:`Open dialog`}),(0,d.jsx)(o,{...e,onClose:()=>{t({open:!1}),e.onClose()}})]})}function c(e){let[,t]=f(),n=()=>{t({open:!1}),e.onClose()};return(0,d.jsxs)(d.Fragment,{children:[(0,d.jsx)(i,{onClick:()=>t({open:!0}),children:`Open preferences`}),(0,d.jsx)(o,{...e,onClose:n,closeAction:(0,d.jsx)(i,{variant:`ghost`,"aria-label":`Close preferences`,onClick:n,children:(0,d.jsx)(`span`,{"aria-hidden":`true`,children:`X`})})})]})}function l(e){let[,t]=f(),[n,r]=(0,u.useState)(!1);return(0,d.jsxs)(d.Fragment,{children:[(0,d.jsx)(i,{onClick:()=>t({open:!0}),children:`Open workspace`}),(0,d.jsxs)(o,{...e,onClose:()=>{t({open:!1}),e.onClose()},children:[(0,d.jsx)(`p`,{children:`Dismiss the child with Escape first; the workspace remains open.`}),(0,d.jsx)(i,{onClick:()=>r(!0),children:`Open note details`}),(0,d.jsx)(o,{open:n,title:`Note details`,onClose:()=>r(!1),children:(0,d.jsx)(`p`,{children:`Closing returns focus to Open note details inside the workspace.`})})]})]})}var u,d,f,p,m,h,g,_,v,y,b,x,S;function C(){return(C=e((()=>{u=n(),r(),a(),d=t(),{useArgs:f}=__STORYBOOK_MODULE_PREVIEW_API__,{expect:p,fn:m,waitFor:h}=__STORYBOOK_MODULE_TEST__,g={title:`Components/Overlays/Dialog`,id:`components-dialog`,component:o,render:s,args:{open:!1,title:`Project details`,children:`This native dialog traps focus and returns it to its trigger when dismissed.`,onClose:m()},argTypes:{open:{control:`boolean`},title:{control:`text`},children:{control:`text`}},parameters:{docs:{description:{component:`Open the dialog with its trigger or the open control. Close it with the Close button or Escape, and check focus returns to the trigger. In Docs, modal content is confined to its example iframe.`},story:{inline:!1,height:`360px`}}}},_={},v={render:l,args:{title:`Workspace`},parameters:{docs:{description:{story:`Each controlled native dialog owns its cancel/close requests. Keyboard Escape closes only the topmost dialog, restores its opener, and leaves the parent modal active.`}}}},y={render:c,args:{title:`Preferences`,titleId:`storybook-preferences-title`},parameters:{docs:{description:{story:`titleId labels the native dialog through its heading. closeAction replaces the default button; supply an accessible name and wire its handler to the same controlled close callback.`}}}},b=m(),x={args:{onClose:b},parameters:{test:{restoreMocks:!1},docs:{description:{story:`Replay opening, closing, and reopening the controlled native modal in Interactions. Escape and native Tab containment remain covered by the separate Playwright keyboard checks; simulated Escape does not trigger the browser's native dialog cancel behavior.`}}},play:async({args:e,canvas:t,userEvent:n,step:r})=>{b.mockClear();let i=t.getByRole(`button`,{name:`Open dialog`});for(let[a,o]of[`Open and close the modal`,`Reopen after the controlled close`].entries())await r(o,async()=>{await n.click(i);let r=await t.findByRole(`dialog`,{name:`Project details`});await p(r).toBeVisible(),await p(r.matches(`:modal`)).toBe(!0);let o=t.getByRole(`button`,{name:`Close dialog`});await p(o).toHaveFocus(),await n.click(o),await h(async()=>{await p(t.queryByRole(`dialog`)).not.toBeInTheDocument(),await p(i).toHaveFocus()}),await p(e.onClose).toHaveBeenCalledTimes(a+1)})}},S=[`Playground`,`NestedDialogs`,`CustomCloseAction`,`OpenAndClose`],_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  render: NestedExample,
  args: {
    title: "Workspace"
  },
  parameters: {
    docs: {
      description: {
        story: "Each controlled native dialog owns its cancel/close requests. Keyboard Escape closes only the topmost dialog, restores its opener, and leaves the parent modal active."
      }
    }
  }
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: CustomCloseExample,
  args: {
    title: "Preferences",
    titleId: "storybook-preferences-title"
  },
  parameters: {
    docs: {
      description: {
        story: "titleId labels the native dialog through its heading. closeAction replaces the default button; supply an accessible name and wire its handler to the same controlled close callback."
      }
    }
  }
}`,...y.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  args: {
    onClose: interactionClose
  },
  parameters: {
    test: {
      restoreMocks: false
    },
    docs: {
      description: {
        story: "Replay opening, closing, and reopening the controlled native modal in Interactions. Escape and native Tab containment remain covered by the separate Playwright keyboard checks; simulated Escape does not trigger the browser's native dialog cancel behavior."
      }
    }
  },
  play: async ({
    args,
    canvas,
    userEvent,
    step
  }) => {
    interactionClose.mockClear();
    const trigger = canvas.getByRole("button", {
      name: "Open dialog"
    });
    for (const [index, label] of ["Open and close the modal", "Reopen after the controlled close"].entries()) {
      await step(label, async () => {
        await userEvent.click(trigger);
        const dialog = await canvas.findByRole("dialog", {
          name: "Project details"
        });
        await expect(dialog).toBeVisible();
        await expect(dialog.matches(":modal")).toBe(true);
        const close = canvas.getByRole("button", {
          name: "Close dialog"
        });
        await expect(close).toHaveFocus();
        await userEvent.click(close);
        await waitFor(async () => {
          await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
          await expect(trigger).toHaveFocus();
        });
        await expect(args.onClose).toHaveBeenCalledTimes(index + 1);
      });
    }
  }
}`,...x.parameters?.docs?.source}}}})))()}C();export{y as CustomCloseAction,v as NestedDialogs,x as OpenAndClose,_ as Playground,S as __namedExportsOrder,g as default};