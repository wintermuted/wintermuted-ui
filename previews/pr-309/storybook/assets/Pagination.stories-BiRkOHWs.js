import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-Cx4MuHVO.js";import{n,t as r}from"./Pagination-CtTmtQoG.js";var i,a,o,s,c,l,u,d,f,p,m,h,g,_,v,y,b;function x(){return(x=e((()=>{n(),i=t(),{useArgs:a}=__STORYBOOK_MODULE_PREVIEW_API__,{fn:o}=__STORYBOOK_MODULE_TEST__,s={title:`Components/Navigation/Pagination`,id:`components-pagination`,component:r,render:function(e){let[,t]=a();return(0,i.jsx)(r,{...e,onPageChange:n=>{t({currentPage:n}),e.onPageChange(n)}})},args:{currentPage:6,totalPages:20,onPageChange:o(),windowSize:5,disabled:!1,label:`Document pages`,previousLabel:`Previous page`,nextLabel:`Next page`,pageLabel:(e,t)=>`Page ${e}${t?`, current page`:``}`},argTypes:{currentPage:{control:`number`},totalPages:{control:`number`},windowSize:{control:{type:`range`,min:1,max:9,step:1}},disabled:{control:`boolean`},pageLabel:{control:!1},locale:{control:`text`}},parameters:{docs:{description:{component:`One-based controlled native-button pagination. Invalid values throw; zero pages requires currentPage=1 and renders nothing. Applications own count resets, data, announcements and fetching.`}}}},c={},l={args:{currentPage:1}},u={args:{currentPage:20}},d={args:{currentPage:1,totalPages:1}},f={args:{currentPage:1,totalPages:0}},p={args:{disabled:!0}},m={args:{currentPage:0xffcb9e57d4000,totalPages:2**53-1}},h={decorators:[e=>(0,i.jsx)(`div`,{dir:`rtl`,children:(0,i.jsx)(e,{})})]},g={args:{locale:`ar-EG`,label:`صفحات المستند`,previousLabel:`الصفحة السابقة`,nextLabel:`الصفحة التالية`,pageLabel:(e,t)=>`الصفحة ${new Intl.NumberFormat(`ar-EG`).format(e)}${t?`، الصفحة الحالية`:``}`},decorators:[e=>(0,i.jsx)(`div`,{dir:`rtl`,lang:`ar-EG`,children:(0,i.jsx)(e,{})})],parameters:{docs:{description:{story:`locale writes page numbers in that locale's digits. Without it, Pagination uses the document's lang.`}}}},_={decorators:[e=>(0,i.jsx)(`div`,{"data-density":`compact`,children:(0,i.jsx)(e,{})})]},v={decorators:[e=>(0,i.jsx)(`div`,{"data-density":`comfortable`,children:(0,i.jsx)(e,{})})]},y={globals:{viewport:{value:`narrow`,isRotated:!1}}},b=[`Playground`,`First`,`Last`,`OnePage`,`ZeroPages`,`Disabled`,`HugeCount`,`RTL`,`ArabicDigits`,`Compact`,`Comfortable`,`Narrow`],c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{}`,...c.parameters?.docs?.source}}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    currentPage: 1
  }
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    currentPage: 20
  }
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    currentPage: 1,
    totalPages: 1
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    currentPage: 1,
    totalPages: 0
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    currentPage: 4500000000000000,
    totalPages: Number.MAX_SAFE_INTEGER
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div dir="rtl">
        <Story />
      </div>]
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    locale: "ar-EG",
    label: "صفحات المستند",
    previousLabel: "الصفحة السابقة",
    nextLabel: "الصفحة التالية",
    pageLabel: (page, current) => \`الصفحة \${new Intl.NumberFormat("ar-EG").format(page)}\${current ? "، الصفحة الحالية" : ""}\`
  },
  decorators: [Story => <div dir="rtl" lang="ar-EG">
        <Story />
      </div>],
  parameters: {
    docs: {
      description: {
        story: "locale writes page numbers in that locale's digits. Without it, Pagination uses the document's lang."
      }
    }
  }
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div data-density="compact">
        <Story />
      </div>]
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <div data-density="comfortable">
        <Story />
      </div>]
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "narrow",
      isRotated: false
    }
  }
}`,...y.parameters?.docs?.source}}}})))()}x();export{g as ArabicDigits,v as Comfortable,_ as Compact,p as Disabled,l as First,m as HugeCount,u as Last,y as Narrow,d as OnePage,c as Playground,h as RTL,f as ZeroPages,b as __namedExportsOrder,s as default};