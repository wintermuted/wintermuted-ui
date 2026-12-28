import{n as e,r as t}from"./rolldown-runtime-sJBDdmOt.js";import{n,y as r}from"./iframe-BL2YPbr1.js";import{n as i,t as a}from"./Input-B_nY7kSN.js";import{n as o,t as s}from"./Select-BWhtkwjZ.js";import{n as c,t as l}from"./Button-DEvKh3DA.js";import{n as u,t as d}from"./Table-DlypXMRg.js";import{n as f,t as p}from"./Menu-DpEMqYKs.js";import{n as m,t as h}from"./ToggleGroup-D5uRekSw.js";var g=t({ComfortableDensity:()=>E,CompactDensity:()=>T,DefaultDensity:()=>w,Empty:()=>C,Playground:()=>S,__namedExportsOrder:()=>D,default:()=>x});function _({density:e}){let t=(0,v.useId)(),[n,r]=(0,v.useState)(`list`);return(0,y.jsxs)(`section`,{"data-density":e,"aria-label":`${e} workspace`,style:{display:`grid`,gap:`var(--wm-density-gap, var(--wm-space-2))`,maxWidth:`40rem`,paddingBottom:`10rem`},children:[(0,y.jsxs)(`div`,{className:`wm-field`,children:[(0,y.jsx)(`label`,{htmlFor:`${t}-name`,children:`Project name`}),(0,y.jsx)(a,{id:`${t}-name`,defaultValue:`Component library`}),(0,y.jsx)(`span`,{className:`wm-field-hint`,children:`Value and focus are retained when density changes.`})]}),(0,y.jsxs)(`div`,{className:`wm-field`,children:[(0,y.jsx)(`label`,{htmlFor:`${t}-status`,children:`Status`}),(0,y.jsxs)(s,{id:`${t}-status`,defaultValue:`review`,children:[(0,y.jsx)(`option`,{value:`review`,children:`In review`}),(0,y.jsx)(`option`,{value:`published`,children:`Published`})]})]}),(0,y.jsxs)(`div`,{style:{display:`flex`,flexWrap:`wrap`,gap:`var(--wm-density-gap, var(--wm-space-2))`,alignItems:`start`},children:[(0,y.jsx)(l,{onClick:b(),children:`Save project`}),(0,y.jsx)(l,{disabled:!0,children:`Unavailable`}),(0,y.jsx)(l,{size:`sm`,children:`Explicit small size`})]}),(0,y.jsx)(h,{label:`Project view`,value:n,onChange:r,options:[{value:`list`,label:`List`},{value:`board`,label:`Board`}]}),(0,y.jsxs)(d,{"aria-label":`Project status`,children:[(0,y.jsx)(`caption`,{children:`Example projects`}),(0,y.jsx)(`thead`,{children:(0,y.jsxs)(`tr`,{children:[(0,y.jsx)(`th`,{scope:`col`,children:`Project`}),(0,y.jsx)(`th`,{scope:`col`,children:`Status`})]})}),(0,y.jsxs)(`tbody`,{children:[(0,y.jsxs)(`tr`,{children:[(0,y.jsx)(`th`,{scope:`row`,children:`Component library`}),(0,y.jsx)(`td`,{children:`In review`})]}),(0,y.jsxs)(`tr`,{children:[(0,y.jsx)(`th`,{scope:`row`,children:`Documentation with a longer descriptive name`}),(0,y.jsx)(`td`,{children:`Published`})]})]})]}),(0,y.jsx)(p,{label:`Project actions`,items:[{id:`duplicate`,label:`Duplicate project`,onSelect:b()},{id:`archive`,label:`Archive (unavailable)`,disabled:!0},{id:`export`,label:`Export project`,onSelect:b()}]}),(0,y.jsx)(`div`,{"data-density":`comfortable`,children:(0,y.jsx)(l,{children:`Always comfortable`})}),(0,y.jsx)(`div`,{"data-density":`default`,children:(0,y.jsx)(l,{children:`Always original spacing`})})]})}var v,y,b,x,S,C,w,T,E,D;function O(){return(O=e((()=>{v=r(),c(),i(),f(),o(),u(),m(),y=n(),{fn:b}=__STORYBOOK_MODULE_TEST__,x={title:`Components/Data display/Table`,id:`components-table`,component:d,args:{responsive:!0,"aria-label":`Example project status`},argTypes:{responsive:{control:`boolean`},regionLabel:{control:`text`},children:{control:!1}},render:e=>(0,y.jsxs)(d,{...e,children:[(0,y.jsx)(`caption`,{children:`Example projects`}),(0,y.jsx)(`thead`,{children:(0,y.jsxs)(`tr`,{children:[(0,y.jsx)(`th`,{scope:`col`,children:`Project`}),(0,y.jsx)(`th`,{scope:`col`,children:`Owner`}),(0,y.jsx)(`th`,{scope:`col`,children:`Status`})]})}),(0,y.jsxs)(`tbody`,{children:[(0,y.jsxs)(`tr`,{children:[(0,y.jsx)(`th`,{scope:`row`,children:`Component library`}),(0,y.jsx)(`td`,{children:`Design systems`}),(0,y.jsx)(`td`,{children:`Published`})]}),(0,y.jsxs)(`tr`,{children:[(0,y.jsx)(`th`,{scope:`row`,children:`Documentation`}),(0,y.jsx)(`td`,{children:`Developer experience`}),(0,y.jsx)(`td`,{children:`In review`})]})]})]})},S={},C={render:e=>(0,y.jsxs)(d,{...e,children:[(0,y.jsx)(`caption`,{children:`Example projects`}),(0,y.jsx)(`thead`,{children:(0,y.jsxs)(`tr`,{children:[(0,y.jsx)(`th`,{scope:`col`,children:`Project`}),(0,y.jsx)(`th`,{scope:`col`,children:`Status`})]})}),(0,y.jsx)(`tbody`,{children:(0,y.jsx)(`tr`,{children:(0,y.jsx)(`td`,{colSpan:2,children:`No projects match your filters.`})})})]})},w={render:()=>(0,y.jsx)(_,{density:`default`}),parameters:{docs:{description:{story:`Original component spacing with nested comfortable and default scopes. Density is CSS-only and independent of the theme toolbar.`}}}},T={render:()=>(0,y.jsx)(_,{density:`compact`}),parameters:{docs:{description:{story:`Scoped compact control heights, table cells, menus and spacing for desktop pointer use. Fonts and focus indicators are unchanged.`}}}},E={render:()=>(0,y.jsx)(_,{density:`comfortable`}),parameters:{docs:{description:{story:`Scoped comfortable spacing for touch-oriented use. Explicit small variants retain their sizes; target widths, neighboring targets and real-device accessibility still need review.`}}}},D=[`Playground`,`Empty`,`DefaultDensity`,`CompactDensity`,`ComfortableDensity`],S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  render: args => <Table {...args}>
      <caption>Example projects</caption>
      <thead>
        <tr>
          <th scope="col">Project</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td colSpan={2}>No projects match your filters.</td>
        </tr>
      </tbody>
    </Table>
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: () => <DensityExample density="default" />,
  parameters: {
    docs: {
      description: {
        story: "Original component spacing with nested comfortable and default scopes. Density is CSS-only and independent of the theme toolbar."
      }
    }
  }
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  render: () => <DensityExample density="compact" />,
  parameters: {
    docs: {
      description: {
        story: "Scoped compact control heights, table cells, menus and spacing for desktop pointer use. Fonts and focus indicators are unchanged."
      }
    }
  }
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  render: () => <DensityExample density="comfortable" />,
  parameters: {
    docs: {
      description: {
        story: "Scoped comfortable spacing for touch-oriented use. Explicit small variants retain their sizes; target widths, neighboring targets and real-device accessibility still need review."
      }
    }
  }
}`,...E.parameters?.docs?.source}}}})))()}export{O as a,g as i,T as n,w as r,E as t};