import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-MQjFa29t.js";import{n as r,r as i,t as a}from"./utils-CO3CdQ12.js";import{n as o,t as s}from"./FieldGroup-F-BD0UBL.js";function c(e){let t=e.min===``||!Number.isFinite(Number(e.min))?0:Number(e.min),n=e.max===``||!Number.isFinite(Number(e.max))?100:Number(e.max),r=n>t?Math.max(0,Math.min(100,(e.valueAsNumber-t)/(n-t)*100)):0;e.style.setProperty(`--wm-slider-progress`,`${r}%`)}var l,u,d;function f(){return(f=e((()=>{l=n(),r(),u=t(),d=(0,l.forwardRef)(function({className:e,onInput:t,...n},r){let o=(0,l.useRef)(null);return(0,l.useImperativeHandle)(r,()=>o.current),i(()=>{let e=o.current;e&&c(e)}),i(()=>{let e=o.current;if(!e)return;let t=e.form,n,r=t=>{clearTimeout(n),n=setTimeout(()=>{!t.defaultPrevented&&e.isConnected&&c(e)},0)};return t?.addEventListener(`reset`,r),()=>{clearTimeout(n),t?.removeEventListener(`reset`,r)}},[n.form]),(0,u.jsx)(`input`,{...n,ref:o,type:`range`,className:a(`wm-slider`,e),onInput:e=>{n.value===void 0&&c(e.currentTarget),t?.(e)}})}),d.__docgenInfo={description:`Shows a themed range input whose track fills up to the current value.

The fill follows user input, prop changes and form resets.`,methods:[],displayName:`Slider`,composes:[`Omit`]}})))()}function p(e){let[,t]=h();return(0,m.jsx)(s,{label:`Volume`,hint:`Current volume: ${e.value}%`,children:(0,m.jsx)(d,{...e,onChange:n=>{t({value:n.currentTarget.valueAsNumber}),e.onChange?.(n)}})})}var m,h,g,_,v,y,b,x,S;function C(){return(C=e((()=>{o(),f(),m=t(),{useArgs:h}=__STORYBOOK_MODULE_PREVIEW_API__,{fn:g}=__STORYBOOK_MODULE_TEST__,_={title:`Components/Forms/Slider`,id:`components-slider`,component:d,render:p,args:{value:25,min:0,max:100,step:5,disabled:!1,onChange:g()},argTypes:{value:{control:`number`},min:{control:`number`},max:{control:`number`},step:{control:`number`},disabled:{control:`boolean`}}},v={},y={args:{disabled:!0}},b={decorators:[e=>(0,m.jsx)(`div`,{dir:`rtl`,children:(0,m.jsx)(e,{})})],parameters:{docs:{description:{story:`Native RTL range keys and thumb direction are retained; the progress fill follows the thumb. Windows forced-colors uses native range appearance with visible focus.`}}}},x={render:()=>(0,m.jsxs)(`form`,{children:[(0,m.jsx)(s,{label:`Volume`,hint:`Reset restores 25%.`,children:(0,m.jsx)(d,{defaultValue:25,min:0,max:100,step:5})}),(0,m.jsx)(`button`,{type:`reset`,children:`Reset volume`})]})},S=[`Playground`,`Disabled`,`RightToLeft`,`Uncontrolled`],v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div dir="rtl"><Story /></div>],
  parameters: {
    docs: {
      description: {
        story: "Native RTL range keys and thumb direction are retained; the progress fill follows the thumb. Windows forced-colors uses native range appearance with visible focus."
      }
    }
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  render: () => <form><FieldGroup label="Volume" hint="Reset restores 25%.">
    <Slider defaultValue={25} min={0} max={100} step={5} />
  </FieldGroup><button type="reset">Reset volume</button></form>
}`,...x.parameters?.docs?.source}}}})))()}C();export{y as Disabled,v as Playground,b as RightToLeft,x as Uncontrolled,S as __namedExportsOrder,_ as default};