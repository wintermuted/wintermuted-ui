import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-DcguXxNF.js";import{n as r,t as i}from"./utils-DX26XbK7.js";function a({items:e,value:t,defaultValue:n,onValueChange:r,label:a,className:c,...l}){let u=(0,o.useId)(),[d,f]=(0,o.useState)(n),p=t===void 0?d:t,m=e.find(e=>e.id===p&&!e.disabled)?.id??e.find(e=>!e.disabled)?.id,h=(0,o.useRef)([]);function g(e){t===void 0&&f(e.id),r?.(e.id)}function _(t,n){let r=e.map((e,t)=>e.disabled?-1:t).filter(e=>e!==-1),i=r.indexOf(n),a;if(t.key===`ArrowRight`||t.key===`ArrowLeft`){let e=t.currentTarget.parentElement,n=e.ownerDocument.defaultView.getComputedStyle(e).direction===`rtl`;a=r[(i+(t.key===`ArrowRight`===n?-1:1)+r.length)%r.length]}t.key===`Home`&&(a=r[0]),t.key===`End`&&(a=r[r.length-1]),a!==void 0&&(t.preventDefault(),h.current[a]?.focus(),g(e[a]))}return(0,s.jsxs)(`div`,{...l,className:i(`wm-tabs`,c),children:[(0,s.jsx)(`div`,{role:`tablist`,"aria-label":a,className:`wm-tab-bar`,children:e.map((e,t)=>(0,s.jsx)(`button`,{id:`${u}-tab-${e.id}`,type:`button`,role:`tab`,"aria-selected":m===e.id,"aria-controls":`${u}-panel-${e.id}`,tabIndex:m===e.id?0:-1,disabled:e.disabled,className:i(`wm-tab-btn`,m===e.id&&`wm-tab-btn-active`),ref:e=>{h.current[t]=e},onKeyDown:e=>_(e,t),onClick:()=>g(e),children:e.label},e.id))}),e.map(e=>(0,s.jsx)(`div`,{id:`${u}-panel-${e.id}`,role:`tabpanel`,"aria-labelledby":`${u}-tab-${e.id}`,hidden:m!==e.id,tabIndex:0,className:`wm-tab-panel`,children:e.content},e.id))]})}var o,s;function c(){return(c=e((()=>{o=n(),r(),s=t(),a.__docgenInfo={description:``,methods:[],displayName:`Tabs`,props:{items:{required:!0,tsType:{name:`Array`,elements:[{name:`TabItem`}],raw:`TabItem[]`},description:``},value:{required:!1,tsType:{name:`string`},description:``},defaultValue:{required:!1,tsType:{name:`string`},description:``},onValueChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(id: string) => void`,signature:{arguments:[{type:{name:`string`},name:`id`}],return:{name:`void`}}},description:``},label:{required:!0,tsType:{name:`string`},description:``}},composes:[`Omit`]}})))()}function l(e){let[,t]=d();return(0,u.jsx)(a,{...e,onValueChange:n=>{n!==e.value&&t({value:n}),e.onValueChange?.(n)}})}var u,d,f,p,m,h,g,_,v,y,b,x,S;function C(){return(C=e((()=>{c(),u=t(),{useArgs:d}=__STORYBOOK_MODULE_PREVIEW_API__,{expect:f,fn:p,waitFor:m}=__STORYBOOK_MODULE_TEST__,h={title:`Components/Navigation/Tabs`,id:`components-tabs`,component:a,render:l,args:{label:`Project details`,value:`overview`,onValueChange:p(),items:[{id:`overview`,label:`Overview`,content:(0,u.jsx)(`p`,{children:`Project summary and recent activity.`})},{id:`settings`,label:`Settings`,content:(0,u.jsx)(`p`,{children:`Project settings and preferences.`})},{id:`billing`,label:`Billing`,content:(0,u.jsx)(`p`,{children:`Billing details.`}),disabled:!0}]},argTypes:{label:{control:`text`},value:{control:`select`,options:[`overview`,`settings`]},items:{control:!1}},parameters:{docs:{description:{component:`Controlled tabs with a disabled item. Use Left/Right, Home, and End to navigate; selection stays synchronized with Controls.`}}}},g={},_={args:{value:`settings`}},v=p(),y={args:{onValueChange:v},parameters:{test:{restoreMocks:!1},docs:{description:{story:`Replay the Interactions panel to select Settings, skip disabled Billing with ArrowRight, and restore Overview. The same useArgs render keeps Controls synchronized.`}}},play:async({args:e,canvas:t,userEvent:n,step:r})=>{v.mockClear();let i=t.getByRole(`tab`,{name:`Overview`}),a=t.getByRole(`tab`,{name:`Settings`});await r(`Select Settings through the controlled callback`,async()=>{await n.click(i),await f(e.onValueChange).toHaveBeenLastCalledWith(`overview`),await n.click(a),await m(async()=>{await f(a).toHaveAttribute(`aria-selected`,`true`),await f(t.getByRole(`tabpanel`,{name:`Settings`})).toBeVisible()}),await f(e.onValueChange).toHaveBeenLastCalledWith(`settings`)}),await r(`Skip disabled Billing and return to Overview`,async()=>{await f(t.getByRole(`tab`,{name:`Billing`})).toBeDisabled(),await n.keyboard(`{ArrowRight}`),await m(async()=>{await f(i).toHaveAttribute(`aria-selected`,`true`),await f(t.getByRole(`tabpanel`,{name:`Overview`})).toBeVisible()}),await f(i).toHaveFocus(),await f(e.onValueChange).toHaveBeenLastCalledWith(`overview`)})}},b={args:{dir:`rtl`},parameters:{docs:{description:{story:`Inherited RTL: Left moves forward in source order, Right moves backward. Home/End are unchanged. Enable a Windows contrast theme to inspect selected underline and keyboard focus.`}}}},x={decorators:[e=>(0,u.jsxs)(`div`,{dir:`rtl`,children:[(0,u.jsx)(`p`,{children:`RTL parent with an independent LTR tablist.`}),(0,u.jsx)(e,{})]})],args:{dir:`ltr`},parameters:{docs:{description:{story:`A nested native dir override wins over the parent's RTL layout. Selection and retained panels keep their ordinary controlled contract.`}}}},S=[`Playground`,`SettingsSelected`,`ControlledInteraction`,`RightToLeft`,`NestedDirection`],g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  args: {
    value: "settings"
  }
}`,..._.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  args: {
    onValueChange: interactionValueChange
  },
  parameters: {
    test: {
      restoreMocks: false
    },
    docs: {
      description: {
        story: "Replay the Interactions panel to select Settings, skip disabled Billing with ArrowRight, and restore Overview. The same useArgs render keeps Controls synchronized."
      }
    }
  },
  play: async ({
    args,
    canvas,
    userEvent,
    step
  }) => {
    interactionValueChange.mockClear();
    const overview = canvas.getByRole("tab", {
      name: "Overview"
    });
    const settings = canvas.getByRole("tab", {
      name: "Settings"
    });
    await step("Select Settings through the controlled callback", async () => {
      await userEvent.click(overview);
      await expect(args.onValueChange).toHaveBeenLastCalledWith("overview");
      await userEvent.click(settings);
      await waitFor(async () => {
        await expect(settings).toHaveAttribute("aria-selected", "true");
        await expect(canvas.getByRole("tabpanel", {
          name: "Settings"
        })).toBeVisible();
      });
      await expect(args.onValueChange).toHaveBeenLastCalledWith("settings");
    });
    await step("Skip disabled Billing and return to Overview", async () => {
      await expect(canvas.getByRole("tab", {
        name: "Billing"
      })).toBeDisabled();
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(async () => {
        await expect(overview).toHaveAttribute("aria-selected", "true");
        await expect(canvas.getByRole("tabpanel", {
          name: "Overview"
        })).toBeVisible();
      });
      await expect(overview).toHaveFocus();
      await expect(args.onValueChange).toHaveBeenLastCalledWith("overview");
    });
  }
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: {
    dir: "rtl"
  },
  parameters: {
    docs: {
      description: {
        story: "Inherited RTL: Left moves forward in source order, Right moves backward. Home/End are unchanged. Enable a Windows contrast theme to inspect selected underline and keyboard focus."
      }
    }
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div dir="rtl"><p>RTL parent with an independent LTR tablist.</p><Story /></div>],
  args: {
    dir: "ltr"
  },
  parameters: {
    docs: {
      description: {
        story: "A nested native dir override wins over the parent's RTL layout. Selection and retained panels keep their ordinary controlled contract."
      }
    }
  }
}`,...x.parameters?.docs?.source}}}})))()}C();export{y as ControlledInteraction,x as NestedDirection,g as Playground,b as RightToLeft,_ as SettingsSelected,S as __namedExportsOrder,h as default};