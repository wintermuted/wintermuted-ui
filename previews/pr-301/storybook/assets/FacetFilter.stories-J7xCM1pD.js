import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-Cx4MuHVO.js";import{n,t as r}from"./FacetFilter-dkUi9lJW.js";var i,a,o,s,c,l,u,d,f;function p(){return(p=e((()=>{n(),i=t(),{useArgs:a}=__STORYBOOK_MODULE_PREVIEW_API__,{fn:o}=__STORYBOOK_MODULE_TEST__,s={title:`Components/Forms/FacetFilter`,id:`components-facetfilter`,render:function(e){let[,t]=a();return(0,i.jsx)(`div`,{className:`wm-storybook-field`,children:(0,i.jsx)(r,{...e,onChange:n=>{t({selected:n}),e.onChange(n)},reset:{...e.reset,selected:e.selected.length===0,onSelect:()=>{t({selected:[]}),e.reset.onSelect()}}})})},args:{label:`Teams`,selected:[`engineering`],available:!0,onChange:o(),options:[{value:`design`,label:`Design`,count:8},{value:`engineering`,label:`Engineering`,count:12},{value:`archived`,label:`Archived`,count:0,disabled:!0},{value:`documentation`,label:`Documentation`,count:4,hidden:!0}],emptyLabel:`No teams are available.`,moreLabel:`Show more teams`,fewerLabel:`Show fewer teams`,reset:{label:`All teams`,count:24,selected:!1,onSelect:o()}},argTypes:{selected:{control:`object`},available:{control:`boolean`},options:{control:!1},reset:{control:!1},locale:{control:`text`}},parameters:{docs:{description:{component:`Controlled facet selection with counts, disabled and initially hidden options. The reset checkbox clears the selection; expansion does not discard selected values.`}}}},c={},l={args:{available:!1}},u={args:{selected:[]}},d={args:{locale:`ar-EG`,label:`الفرق`,selected:[],options:[{value:`design`,label:`التصميم`,count:1200},{value:`engineering`,label:`الهندسة`,count:34}],emptyLabel:`لا توجد فرق.`,moreLabel:`عرض المزيد من الفرق`,fewerLabel:`عرض فرق أقل`,reset:{label:`كل الفرق`,count:1234,selected:!1,onSelect:o()}},decorators:[e=>(0,i.jsx)(`div`,{dir:`rtl`,lang:`ar-EG`,children:(0,i.jsx)(e,{})})],parameters:{docs:{description:{story:`locale formats the counts for that locale, with its digits and grouping. Without it, FacetFilter uses the document's lang.`}}}},f=[`Playground`,`Unavailable`,`AllTeams`,`ArabicDigits`],c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{}`,...c.parameters?.docs?.source}}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    available: false
  }
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    selected: []
  }
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    locale: "ar-EG",
    label: "الفرق",
    selected: [],
    options: [{
      value: "design",
      label: "التصميم",
      count: 1200
    }, {
      value: "engineering",
      label: "الهندسة",
      count: 34
    }],
    emptyLabel: "لا توجد فرق.",
    moreLabel: "عرض المزيد من الفرق",
    fewerLabel: "عرض فرق أقل",
    reset: {
      label: "كل الفرق",
      count: 1234,
      selected: false,
      onSelect: fn()
    }
  },
  decorators: [Story => <div dir="rtl" lang="ar-EG">
        <Story />
      </div>],
  parameters: {
    docs: {
      description: {
        story: "locale formats the counts for that locale, with its digits and grouping. Without it, FacetFilter uses the document's lang."
      }
    }
  }
}`,...d.parameters?.docs?.source}}}})))()}p();export{u as AllTeams,d as ArabicDigits,c as Playground,l as Unavailable,f as __namedExportsOrder,s as default};