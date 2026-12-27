import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-BL2YPbr1.js";import{i as r,r as i,t as a}from"./utils-BVVOthBi.js";import{n as o,t as s}from"./Button-DEvKh3DA.js";import{n as c,t as l}from"./FieldGroup-0ott1Tfq.js";function u(e){let t=e.min===``||!Number.isFinite(Number(e.min))?0:Number(e.min),n=e.max===``||!Number.isFinite(Number(e.max))?100:Number(e.max),r=n>t?Math.max(0,Math.min(100,(e.valueAsNumber-t)/(n-t)*100)):0;e.style.setProperty(`--wm-slider-progress`,`${r}%`)}var d,f,p;function m(){return(m=e((()=>{d=n(),i(),f=t(),p=(0,d.forwardRef)(function({className:e,onInput:t,...n},i){let o=(0,d.useRef)(null);return(0,d.useImperativeHandle)(i,()=>o.current),r(()=>{let e=o.current;e&&u(e)}),r(()=>{let e=o.current;if(!e)return;let t=e.form,n,r=t=>{clearTimeout(n),n=setTimeout(()=>{!t.defaultPrevented&&e.isConnected&&u(e)},0)};return t?.addEventListener(`reset`,r),()=>{clearTimeout(n),t?.removeEventListener(`reset`,r)}},[n.form]),(0,f.jsx)(`input`,{...n,ref:o,type:`range`,className:a(`wm-slider`,e),onInput:e=>{n.value===void 0&&u(e.currentTarget),t?.(e)}})}),p.__docgenInfo={description:`Shows a themed range input whose track fills up to the current value.

The fill follows user input, prop changes and form resets.`,methods:[],displayName:`Slider`,composes:[`Omit`]}})))()}function h(e){let[,t]=_();return(0,g.jsx)(l,{label:`Volume`,hint:`Current volume: ${e.value}%`,children:(0,g.jsx)(p,{...e,onChange:n=>{t({value:n.currentTarget.valueAsNumber}),e.onChange?.(n)}})})}var g,_,v,y,b,x,S,C,w;function T(){return(T=e((()=>{o(),c(),m(),g=t(),{useArgs:_}=__STORYBOOK_MODULE_PREVIEW_API__,{fn:v}=__STORYBOOK_MODULE_TEST__,y={title:`Components/Forms/Slider`,id:`components-slider`,component:p,render:h,args:{value:25,min:0,max:100,step:5,disabled:!1,onChange:v()},argTypes:{value:{control:`number`},min:{control:`number`},max:{control:`number`},step:{control:`number`},disabled:{control:`boolean`}}},b={},x={args:{disabled:!0}},S={decorators:[e=>(0,g.jsx)(`div`,{dir:`rtl`,children:(0,g.jsx)(e,{})})],parameters:{docs:{description:{story:`Native RTL range keys and thumb direction are retained; the progress fill follows the thumb. Windows forced-colors uses native range appearance with visible focus.`}}}},C={render:()=>(0,g.jsxs)(`form`,{style:{display:`grid`,gap:`var(--wm-space-3)`,justifyItems:`start`},children:[(0,g.jsx)(l,{label:`Volume`,hint:`Reset restores 25%.`,children:(0,g.jsx)(p,{defaultValue:25,min:0,max:100,step:5})}),(0,g.jsx)(s,{type:`reset`,variant:`secondary`,children:`Reset volume`})]})},w=[`Playground`,`Disabled`,`RightToLeft`,`Uncontrolled`],b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div dir="rtl">
        <Story />
      </div>],
  parameters: {
    docs: {
      description: {
        story: "Native RTL range keys and thumb direction are retained; the progress fill follows the thumb. Windows forced-colors uses native range appearance with visible focus."
      }
    }
  }
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  render: () => <form style={{
    display: "grid",
    gap: "var(--wm-space-3)",
    justifyItems: "start"
  }}>
      <FieldGroup label="Volume" hint="Reset restores 25%.">
        <Slider defaultValue={25} min={0} max={100} step={5} />
      </FieldGroup>
      <Button type="reset" variant="secondary">
        Reset volume
      </Button>
    </form>
}`,...C.parameters?.docs?.source}}}})))()}T();export{x as Disabled,b as Playground,S as RightToLeft,C as Uncontrolled,w as __namedExportsOrder,y as default};