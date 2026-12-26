import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-DoVEh8bj.js";import{n as r,t as i}from"./Button-CEGd5Qb5.js";import{n as a,t as o}from"./Dialog-CGjSq514.js";import{n as s,r as c,t as l}from"./withOpenState--AMdjh5r.js";function u(e){let[t,n]=s();return(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(i,{onClick:()=>n(!0),children:`Open dialog`}),(0,m.jsx)(o,{...e,open:t,onClose:()=>{n(!1),e.onClose()}})]})}function d(e){let[t,n]=s(),r=()=>{n(!1),e.onClose()};return(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(i,{onClick:()=>n(!0),children:`Open preferences`}),(0,m.jsx)(o,{...e,open:t,onClose:r,closeAction:(0,m.jsx)(i,{variant:`ghost`,"aria-label":`Close preferences`,onClick:r,children:(0,m.jsx)(`span`,{"aria-hidden":`true`,children:`X`})})})]})}function f(e){let[t,n]=s(),[r,a]=(0,p.useState)(!1);return(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(i,{onClick:()=>n(!0),children:`Open workspace`}),(0,m.jsxs)(o,{...e,open:t,onClose:()=>{n(!1),e.onClose()},children:[(0,m.jsx)(`p`,{children:`Dismiss the child with Escape first; the workspace remains open.`}),(0,m.jsx)(i,{onClick:()=>a(!0),children:`Open note details`}),(0,m.jsx)(o,{open:r,title:`Note details`,onClose:()=>a(!1),children:(0,m.jsx)(`p`,{children:`Closing returns focus to Open note details inside the workspace.`})})]})]})}var p,m,h,g,_,v,y,b,x,S,C,w,T;function E(){return(E=e((()=>{p=n(),r(),a(),l(),m=t(),{expect:h,fn:g,waitFor:_}=__STORYBOOK_MODULE_TEST__,v={title:`Components/Overlays/Dialog`,id:`components-dialog`,component:o,decorators:[c],render:u,args:{open:!1,title:`Project details`,children:`This native dialog traps focus and returns it to its trigger when dismissed.`,onClose:g()},argTypes:{open:{control:`boolean`},title:{control:`text`},children:{control:`text`},closeLabel:{control:`text`}},parameters:{docs:{description:{component:`Open the dialog with its trigger or the open control. Close it with the Close button or Escape, and check focus returns to the trigger. In Docs, modal content is confined to its example iframe.`},story:{inline:!1,height:`360px`}}}},y={},b={render:f,args:{title:`Workspace`},parameters:{docs:{description:{story:`Each controlled native dialog owns its cancel/close requests. Keyboard Escape closes only the topmost dialog, restores its opener, and leaves the parent modal active.`}}}},x={args:{title:`Detalles del proyecto`,closeLabel:`Cerrar`,lang:`es`,children:`Este cuadro de diálogo nativo devuelve el foco al botón que lo abrió.`},parameters:{docs:{description:{story:`closeLabel replaces the default button's English text and accessible name. The app passes text from its own catalog.`}}}},S={render:d,args:{title:`Preferences`,titleId:`storybook-preferences-title`},parameters:{docs:{description:{story:`titleId labels the native dialog through its heading. closeAction replaces the default button; supply an accessible name and wire its handler to the same controlled close callback.`}}}},C=g(),w={args:{onClose:C},parameters:{test:{restoreMocks:!1},docs:{description:{story:`Replay opening, closing, and reopening the controlled native modal in Interactions. Escape and native Tab containment remain covered by the separate Playwright keyboard checks; simulated Escape does not trigger the browser's native dialog cancel behavior.`}}},play:async({args:e,canvas:t,userEvent:n,step:r})=>{C.mockClear();let i=t.getByRole(`button`,{name:`Open dialog`});for(let[a,o]of[`Open and close the modal`,`Reopen after the controlled close`].entries())await r(o,async()=>{await n.click(i);let r=await t.findByRole(`dialog`,{name:`Project details`});await h(r).toBeVisible(),await h(r.matches(`:modal`)).toBe(!0);let o=t.getByRole(`button`,{name:`Close dialog`});await h(o).toHaveFocus(),await n.click(o),await _(async()=>{await h(t.queryByRole(`dialog`)).not.toBeInTheDocument(),await h(i).toHaveFocus()}),await h(e.onClose).toHaveBeenCalledTimes(a+1)})}},T=[`Playground`,`NestedDialogs`,`Translated`,`CustomCloseAction`,`OpenAndClose`],y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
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
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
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
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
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
}`,...S.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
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
}`,...w.parameters?.docs?.source}}}})))()}E();export{S as CustomCloseAction,b as NestedDialogs,w as OpenAndClose,y as Playground,x as Translated,T as __namedExportsOrder,v as default};