import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-HDnGQrIV.js";import{n as r,r as i,t as a}from"./utils-TiczyrJR.js";import{n as o,t as s}from"./Button-9FYNQBzX.js";function c({open:e,onClose:t,title:n,titleId:r,closeAction:o,children:c,className:d,...f}){let p=(0,l.useRef)(null),m=(0,l.useRef)(null),h=(0,l.useRef)(0),g=(0,l.useId)(),_=r??g;i(()=>{let t=p.current;if(!e||!t)return;if(!m.current||!t.contains(document.activeElement)){let e=document.activeElement;m.current=e instanceof HTMLElement||e instanceof SVGElement?e:null}let n=m.current;return t.showModal(),()=>{t.open&&(h.current+=1,t.close()),queueMicrotask(()=>{t.open||(n?.isConnected&&n.focus(),m.current=null)})}},[e]);function v(e){if(f.onKeyDown?.(e),e.defaultPrevented||e.key!==`Tab`)return;let t=e.currentTarget,n=Array.from(t.querySelectorAll(`a[href], area[href], button, input, select, textarea, summary, iframe, object, embed, audio[controls], video[controls], [tabindex], [contenteditable='true']`)).filter(e=>(e.tabIndex>=0||e.isContentEditable&&!e.hasAttribute(`tabindex`))&&!e.matches(`:disabled`)&&!e.closest(`[inert]`)&&e.getClientRects().length>0&&window.getComputedStyle(e).visibility===`visible`),r=n.filter(e=>{if(!(e instanceof HTMLInputElement)||e.type!==`radio`||!e.name)return!0;let t=n.filter(t=>t instanceof HTMLInputElement&&t.type===`radio`&&t.name===e.name&&t.form===e.form);return e===(t.find(e=>e.checked)||t[0])}).sort((e,t)=>(e.tabIndex>0?e.tabIndex:1/0)-(t.tabIndex>0?t.tabIndex:1/0)),i=r[0],a=r[r.length-1];i?e.shiftKey&&(document.activeElement===i||document.activeElement===t)?(e.preventDefault(),a.focus()):e.shiftKey||document.activeElement!==a&&document.activeElement!==t||(e.preventDefault(),i.focus()):(e.preventDefault(),t.focus())}return(0,u.jsxs)(`dialog`,{...f,ref:p,"aria-labelledby":_,tabIndex:f.tabIndex??-1,onKeyDown:v,className:a(`wm-dialog`,d),onCancel:e=>{f.onCancel?.(e);let n=e.defaultPrevented;e.preventDefault(),n||t()},onClose:()=>{h.current>0?--h.current:e&&t()},children:[(0,u.jsxs)(`header`,{className:`wm-dialog-header`,children:[(0,u.jsx)(`h3`,{id:_,children:n}),o===void 0?(0,u.jsx)(s,{variant:`ghost`,onClick:t,"aria-label":`Close dialog`,children:`Close`}):o]}),(0,u.jsx)(`div`,{className:`wm-dialog-body`,children:c})]})}var l,u;function d(){return(d=e((()=>{l=n(),r(),o(),u=t(),c.__docgenInfo={description:``,methods:[],displayName:`Dialog`,props:{open:{required:!0,tsType:{name:`boolean`},description:``},onClose:{required:!0,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:``},title:{required:!0,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:``},titleId:{required:!1,tsType:{name:`string`},description:``},closeAction:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:``}},composes:[`Omit`]}})))()}function f(e){let[,t]=h();return(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(s,{onClick:()=>t({open:!0}),children:`Open dialog`}),(0,m.jsx)(c,{...e,onClose:()=>{t({open:!1}),e.onClose()}})]})}function p(e){let[,t]=h(),n=()=>{t({open:!1}),e.onClose()};return(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(s,{onClick:()=>t({open:!0}),children:`Open preferences`}),(0,m.jsx)(c,{...e,onClose:n,closeAction:(0,m.jsx)(s,{variant:`ghost`,"aria-label":`Close preferences`,onClick:n,children:(0,m.jsx)(`span`,{"aria-hidden":`true`,children:`X`})})})]})}var m,h,g,_,v,y,b,x,S,C,w;function T(){return(T=e((()=>{o(),d(),m=t(),{useArgs:h}=__STORYBOOK_MODULE_PREVIEW_API__,{expect:g,fn:_,waitFor:v}=__STORYBOOK_MODULE_TEST__,y={title:`Components/Overlays/Dialog`,id:`components-dialog`,component:c,render:f,args:{open:!1,title:`Project details`,children:`This native dialog traps focus and returns it to its trigger when dismissed.`,onClose:_()},argTypes:{open:{control:`boolean`},title:{control:`text`},children:{control:`text`}},parameters:{docs:{description:{component:`Open the dialog with its trigger or the open control. Close it with the Close button or Escape, and check focus returns to the trigger. In Docs, modal content is confined to its example iframe.`},story:{inline:!1,height:`360px`}}}},b={},x={render:p,args:{title:`Preferences`,titleId:`storybook-preferences-title`},parameters:{docs:{description:{story:`titleId labels the native dialog through its heading. closeAction replaces the default button; supply an accessible name and wire its handler to the same controlled close callback.`}}}},S=_(),C={args:{onClose:S},parameters:{test:{restoreMocks:!1},docs:{description:{story:`Replay opening, closing, and reopening the controlled native modal in Interactions. Escape and native Tab containment remain covered by the separate Playwright keyboard checks; simulated Escape does not trigger the browser's native dialog cancel behavior.`}}},play:async({args:e,canvas:t,userEvent:n,step:r})=>{S.mockClear();let i=t.getByRole(`button`,{name:`Open dialog`});for(let[a,o]of[`Open and close the modal`,`Reopen after the controlled close`].entries())await r(o,async()=>{await n.click(i);let r=await t.findByRole(`dialog`,{name:`Project details`});await g(r).toBeVisible(),await g(r.matches(`:modal`)).toBe(!0);let o=t.getByRole(`button`,{name:`Close dialog`});await g(o).toHaveFocus(),await n.click(o),await v(async()=>{await g(t.queryByRole(`dialog`)).not.toBeInTheDocument(),await g(i).toHaveFocus()}),await g(e.onClose).toHaveBeenCalledTimes(a+1)})}},w=[`Playground`,`CustomCloseAction`,`OpenAndClose`],b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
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
}`,...x.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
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
}`,...C.parameters?.docs?.source}}}})))()}T();export{x as CustomCloseAction,C as OpenAndClose,b as Playground,w as __namedExportsOrder,y as default};