import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-8QNOXiJ4.js";import{n,t as r}from"./Button-Db7BuIDP.js";import{n as i,t as a}from"./PageHeader-C8sPwNRg.js";var o,s,c,l,u,d,f,p,m;function h(){return(h=e((()=>{n(),i(),o=t(),s={title:`Components/Layout/PageHeader`,id:`components-pageheader`,component:a,args:{title:`Documents`,description:`Browse and manage shared documents.`,action:(0,o.jsx)(r,{children:`Create document`})},argTypes:{action:{control:!1},icon:{control:!1},classNames:{control:!1}},parameters:{docs:{description:{component:"A page header using canonical view-header styles. Its title is an h1 unless `headingLevel` sets another level. Copy, optional decorative icon and actions belong to the application."}}}},c={},l={args:{description:void 0,action:void 0}},u={args:{headingLevel:2,title:`Project documentation`},parameters:{docs:{description:{story:`An h2 title for a header inside content that already has an h1, such as a dialog or an embedded example. It keeps the page header's title style.`}}}},d={args:{title:`Shared documents and reference materials for the entire organization`}},f={args:d.args,globals:{viewport:{value:`narrow`,isRotated:!1}},parameters:{docs:{description:{story:`390px Canvas: the long title wraps and the action remains reachable without horizontal scrolling.`}}}},p={args:d.args,globals:{viewport:{value:`wide`,isRotated:!1}},parameters:{docs:{description:{story:`1280px Canvas: the same title, description and action use the available horizontal space.`}}}},m=[`Playground`,`TitleOnly`,`SectionLevel`,`LongTitle`,`Narrow`,`Wide`],c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{}`,...c.parameters?.docs?.source}}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    description: undefined,
    action: undefined
  }
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    headingLevel: 2,
    title: "Project documentation"
  },
  parameters: {
    docs: {
      description: {
        story: "An h2 title for a header inside content that already has an h1, such as a dialog or an embedded example. It keeps the page header's title style."
      }
    }
  }
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    title: "Shared documents and reference materials for the entire organization"
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: LongTitle.args,
  globals: {
    viewport: {
      value: "narrow",
      isRotated: false
    }
  },
  parameters: {
    docs: {
      description: {
        story: "390px Canvas: the long title wraps and the action remains reachable without horizontal scrolling."
      }
    }
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: LongTitle.args,
  globals: {
    viewport: {
      value: "wide",
      isRotated: false
    }
  },
  parameters: {
    docs: {
      description: {
        story: "1280px Canvas: the same title, description and action use the available horizontal space."
      }
    }
  }
}`,...p.parameters?.docs?.source}}}})))()}h();export{d as LongTitle,f as Narrow,c as Playground,u as SectionLevel,l as TitleOnly,p as Wide,m as __namedExportsOrder,s as default};