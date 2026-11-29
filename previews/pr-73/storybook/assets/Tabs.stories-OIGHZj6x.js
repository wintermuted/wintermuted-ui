import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-BolkydOq.js";import{n as r,t as i}from"./utils-C8Dv_0x-.js";function a({items:e,value:t,defaultValue:n,onValueChange:r,label:a,className:c,...l}){let u=(0,o.useId)(),[d,f]=(0,o.useState)(n),p=t===void 0?d:t,m=e.find(e=>e.id===p&&!e.disabled)?.id??e.find(e=>!e.disabled)?.id,h=(0,o.useRef)([]);function g(e){t===void 0&&f(e.id),r?.(e.id)}function _(t,n){let r=e.map((e,t)=>e.disabled?-1:t).filter(e=>e!==-1),i=r.indexOf(n),a;if(t.key===`ArrowRight`||t.key===`ArrowLeft`){let e=t.currentTarget.parentElement,n=e.ownerDocument.defaultView.getComputedStyle(e).direction===`rtl`;a=r[(i+(t.key===`ArrowRight`===n?-1:1)+r.length)%r.length]}t.key===`Home`&&(a=r[0]),t.key===`End`&&(a=r[r.length-1]),a!==void 0&&(t.preventDefault(),h.current[a]?.focus(),g(e[a]))}return(0,s.jsxs)(`div`,{...l,className:i(`wm-tabs`,c),children:[(0,s.jsx)(`div`,{role:`tablist`,"aria-label":a,className:`wm-tab-bar`,children:e.map((e,t)=>(0,s.jsx)(`button`,{id:`${u}-tab-${e.id}`,type:`button`,role:`tab`,"aria-selected":m===e.id,"aria-controls":`${u}-panel-${e.id}`,tabIndex:m===e.id?0:-1,disabled:e.disabled,className:i(`wm-tab-btn`,m===e.id&&`wm-tab-btn-active`),ref:e=>{h.current[t]=e},onKeyDown:e=>_(e,t),onClick:()=>g(e),children:e.label},e.id))}),e.map(e=>(0,s.jsx)(`div`,{id:`${u}-panel-${e.id}`,role:`tabpanel`,"aria-labelledby":`${u}-tab-${e.id}`,hidden:m!==e.id,tabIndex:0,className:`wm-tab-panel`,children:e.content},e.id))]})}var o,s;function c(){return(c=e((()=>{o=n(),r(),s=t(),a.__docgenInfo={description:``,methods:[],displayName:`Tabs`,props:{items:{required:!0,tsType:{name:`Array`,elements:[{name:`TabItem`}],raw:`TabItem[]`},description:``},value:{required:!1,tsType:{name:`string`},description:``},defaultValue:{required:!1,tsType:{name:`string`},description:``},onValueChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(id: string) => void`,signature:{arguments:[{type:{name:`string`},name:`id`}],return:{name:`void`}}},description:``},label:{required:!0,tsType:{name:`string`},description:``}},composes:[`Omit`]}})))()}function l(e){let[,t]=d();return(0,u.jsx)(a,{...e,onValueChange:n=>{t({value:n}),e.onValueChange?.(n)}})}var u,d,f,p,m,h,g,_,v;function y(){return(y=e((()=>{c(),u=t(),{useArgs:d}=__STORYBOOK_MODULE_PREVIEW_API__,{fn:f}=__STORYBOOK_MODULE_TEST__,p={title:`Components/Navigation/Tabs`,id:`components-tabs`,component:a,render:l,args:{label:`Project details`,value:`overview`,onValueChange:f(),items:[{id:`overview`,label:`Overview`,content:(0,u.jsx)(`p`,{children:`Project summary and recent activity.`})},{id:`settings`,label:`Settings`,content:(0,u.jsx)(`p`,{children:`Project settings and preferences.`})},{id:`billing`,label:`Billing`,content:(0,u.jsx)(`p`,{children:`Billing details.`}),disabled:!0}]},argTypes:{label:{control:`text`},value:{control:`select`,options:[`overview`,`settings`]},items:{control:!1}},parameters:{docs:{description:{component:`Controlled tabs with a disabled item. Use Left/Right, Home, and End to navigate; selection stays synchronized with Controls.`}}}},m={},h={args:{value:`settings`}},g={args:{dir:`rtl`},parameters:{docs:{description:{story:`Inherited RTL: Left moves forward in source order, Right moves backward. Home/End are unchanged. Enable a Windows contrast theme to inspect selected underline and keyboard focus.`}}}},_={decorators:[e=>(0,u.jsxs)(`div`,{dir:`rtl`,children:[(0,u.jsx)(`p`,{children:`RTL parent with an independent LTR tablist.`}),(0,u.jsx)(e,{})]})],args:{dir:`ltr`},parameters:{docs:{description:{story:`A nested native dir override wins over the parent's RTL layout. Selection and retained panels keep their ordinary controlled contract.`}}}},v=[`Playground`,`SettingsSelected`,`RightToLeft`,`NestedDirection`],m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: {
    value: "settings"
  }
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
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
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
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
}`,..._.parameters?.docs?.source}}}})))()}y();export{_ as NestedDirection,m as Playground,g as RightToLeft,h as SettingsSelected,v as __namedExportsOrder,p as default};