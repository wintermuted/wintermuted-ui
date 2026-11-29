import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-CG7S_isG.js";import{n,t as r}from"./Button-BC1aOth3.js";import{n as i,t as a}from"./Dialog-DxjeYpdQ.js";function o(e){let[,t]=l();return(0,c.jsxs)(c.Fragment,{children:[(0,c.jsx)(r,{onClick:()=>t({open:!0}),children:`Open dialog`}),(0,c.jsx)(a,{...e,onClose:()=>{t({open:!1}),e.onClose()}})]})}function s(e){let[,t]=l(),n=()=>{t({open:!1}),e.onClose()};return(0,c.jsxs)(c.Fragment,{children:[(0,c.jsx)(r,{onClick:()=>t({open:!0}),children:`Open preferences`}),(0,c.jsx)(a,{...e,onClose:n,closeAction:(0,c.jsx)(r,{variant:`ghost`,"aria-label":`Close preferences`,onClick:n,children:(0,c.jsx)(`span`,{"aria-hidden":`true`,children:`X`})})})]})}var c,l,u,d,f,p,m,h,g,_,v;function y(){return(y=e((()=>{n(),i(),c=t(),{useArgs:l}=__STORYBOOK_MODULE_PREVIEW_API__,{expect:u,fn:d,waitFor:f}=__STORYBOOK_MODULE_TEST__,p={title:`Components/Overlays/Dialog`,id:`components-dialog`,component:a,render:o,args:{open:!1,title:`Project details`,children:`This native dialog traps focus and returns it to its trigger when dismissed.`,onClose:d()},argTypes:{open:{control:`boolean`},title:{control:`text`},children:{control:`text`}},parameters:{docs:{description:{component:`Open the dialog with its trigger or the open control. Close it with the Close button or Escape, and check focus returns to the trigger. In Docs, modal content is confined to its example iframe.`},story:{inline:!1,height:`360px`}}}},m={},h={render:s,args:{title:`Preferences`,titleId:`storybook-preferences-title`},parameters:{docs:{description:{story:`titleId labels the native dialog through its heading. closeAction replaces the default button; supply an accessible name and wire its handler to the same controlled close callback.`}}}},g=d(),_={args:{onClose:g},parameters:{test:{restoreMocks:!1},docs:{description:{story:`Replay opening, closing, and reopening the controlled native modal in Interactions. Escape and native Tab containment remain covered by the separate Playwright keyboard checks; simulated Escape does not trigger the browser's native dialog cancel behavior.`}}},play:async({args:e,canvas:t,userEvent:n,step:r})=>{g.mockClear();let i=t.getByRole(`button`,{name:`Open dialog`});for(let[a,o]of[`Open and close the modal`,`Reopen after the controlled close`].entries())await r(o,async()=>{await n.click(i);let r=await t.findByRole(`dialog`,{name:`Project details`});await u(r).toBeVisible(),await u(r.matches(`:modal`)).toBe(!0);let o=t.getByRole(`button`,{name:`Close dialog`});await u(o).toHaveFocus(),await n.click(o),await f(async()=>{await u(t.queryByRole(`dialog`)).not.toBeInTheDocument(),await u(i).toHaveFocus()}),await u(e.onClose).toHaveBeenCalledTimes(a+1)})}},v=[`Playground`,`CustomCloseAction`,`OpenAndClose`],m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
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
}`,...h.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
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
}`,..._.parameters?.docs?.source}}}})))()}y();export{h as CustomCloseAction,_ as OpenAndClose,m as Playground,v as __namedExportsOrder,p as default};