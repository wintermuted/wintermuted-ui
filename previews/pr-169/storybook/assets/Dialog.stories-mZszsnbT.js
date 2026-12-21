import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-BGZkRYfK.js";import{n,t as r}from"./Button-Exe3E9tz.js";import{n as i,t as a}from"./Dialog-CYZOJdUS.js";function o(e){let[,t]=u();return(0,l.jsxs)(l.Fragment,{children:[(0,l.jsx)(r,{onClick:()=>t({open:!0}),children:`Open dialog`}),(0,l.jsx)(a,{...e,onClose:()=>{t({open:!1}),e.onClose()}})]})}function s(e){let[,t]=u(),n=()=>{t({open:!1}),e.onClose()};return(0,l.jsxs)(l.Fragment,{children:[(0,l.jsx)(r,{onClick:()=>t({open:!0}),children:`Open preferences`}),(0,l.jsx)(a,{...e,onClose:n,closeAction:(0,l.jsx)(r,{variant:`ghost`,"aria-label":`Close preferences`,onClick:n,children:(0,l.jsx)(`span`,{"aria-hidden":`true`,children:`X`})})})]})}function c(e){let[,t]=u(),[n,i]=d(!1);return(0,l.jsxs)(l.Fragment,{children:[(0,l.jsx)(r,{onClick:()=>t({open:!0}),children:`Open workspace`}),(0,l.jsxs)(a,{...e,onClose:()=>{t({open:!1}),e.onClose()},children:[(0,l.jsx)(`p`,{children:`Dismiss the child with Escape first; the workspace remains open.`}),(0,l.jsx)(r,{onClick:()=>i(!0),children:`Open note details`}),(0,l.jsx)(a,{open:n,title:`Note details`,onClose:()=>i(!1),children:(0,l.jsx)(`p`,{children:`Closing returns focus to Open note details inside the workspace.`})})]})]})}var l,u,d,f,p,m,h,g,_,v,y,b,x,S;function C(){return(C=e((()=>{n(),i(),l=t(),{useArgs:u,useState:d}=__STORYBOOK_MODULE_PREVIEW_API__,{expect:f,fn:p,waitFor:m}=__STORYBOOK_MODULE_TEST__,h={title:`Components/Overlays/Dialog`,id:`components-dialog`,component:a,render:o,args:{open:!1,title:`Project details`,children:`This native dialog traps focus and returns it to its trigger when dismissed.`,onClose:p()},argTypes:{open:{control:`boolean`},title:{control:`text`},children:{control:`text`},closeLabel:{control:`text`}},parameters:{docs:{description:{component:`Open the dialog with its trigger or the open control. Close it with the Close button or Escape, and check focus returns to the trigger. In Docs, modal content is confined to its example iframe.`},story:{inline:!1,height:`360px`}}}},g={},_={render:c,args:{title:`Workspace`},parameters:{docs:{description:{story:`Each controlled native dialog owns its cancel/close requests. Keyboard Escape closes only the topmost dialog, restores its opener, and leaves the parent modal active.`}}}},v={args:{title:`Detalles del proyecto`,closeLabel:`Cerrar`,lang:`es`,children:`Este cuadro de diálogo nativo devuelve el foco al botón que lo abrió.`},parameters:{docs:{description:{story:`closeLabel replaces the default button's English text and accessible name. The app passes text from its own catalog.`}}}},y={render:s,args:{title:`Preferences`,titleId:`storybook-preferences-title`},parameters:{docs:{description:{story:`titleId labels the native dialog through its heading. closeAction replaces the default button; supply an accessible name and wire its handler to the same controlled close callback.`}}}},b=p(),x={args:{onClose:b},parameters:{test:{restoreMocks:!1},docs:{description:{story:`Replay opening, closing, and reopening the controlled native modal in Interactions. Escape and native Tab containment remain covered by the separate Playwright keyboard checks; simulated Escape does not trigger the browser's native dialog cancel behavior.`}}},play:async({args:e,canvas:t,userEvent:n,step:r})=>{b.mockClear();let i=t.getByRole(`button`,{name:`Open dialog`});for(let[a,o]of[`Open and close the modal`,`Reopen after the controlled close`].entries())await r(o,async()=>{await n.click(i);let r=await t.findByRole(`dialog`,{name:`Project details`});await f(r).toBeVisible(),await f(r.matches(`:modal`)).toBe(!0);let o=t.getByRole(`button`,{name:`Close dialog`});await f(o).toHaveFocus(),await n.click(o),await m(async()=>{await f(t.queryByRole(`dialog`)).not.toBeInTheDocument(),await f(i).toHaveFocus()}),await f(e.onClose).toHaveBeenCalledTimes(a+1)})}},S=[`Playground`,`NestedDialogs`,`Translated`,`CustomCloseAction`,`OpenAndClose`],g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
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
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  args: {
    title: "Detalles del proyecto",
    closeLabel: "Cerrar",
    lang: "es",
    children: "Este cuadro de diálogo nativo devuelve el foco al botón que lo abrió."
  },
  parameters: {
    docs: {
      description: {
        story: "closeLabel replaces the default button's English text and accessible name. The app passes text from its own catalog."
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
}`,...x.parameters?.docs?.source}}}})))()}C();export{y as CustomCloseAction,_ as NestedDialogs,x as OpenAndClose,g as Playground,v as Translated,S as __namedExportsOrder,h as default};