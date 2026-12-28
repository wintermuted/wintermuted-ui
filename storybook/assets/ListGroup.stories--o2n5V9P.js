import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-Cx4MuHVO.js";import{i as n,n as r,r as i,t as a}from"./ListItem-FgCUd9Qt.js";import{n as o,t as s}from"./Badge-UDmW5-8H.js";var c,l,u,d,f,p;function m(){return(m=e((()=>{o(),n(),r(),c=t(),l={title:`Components/Data display/ListGroup`,id:`components-listgroup`,component:i,subcomponents:{ListItem:a},argTypes:{children:{control:!1},as:{control:!1}},render:()=>(0,c.jsxs)(i,{"aria-label":`Project checklist`,children:[(0,c.jsx)(a,{children:`Define component contracts`}),(0,c.jsx)(a,{children:`Document accessible interactions`}),(0,c.jsx)(a,{children:`Publish examples`})]}),parameters:{docs:{description:{component:`ListGroup and ListItem preserve native list semantics and support native attributes and polymorphic elements.`}}}},u={},d={render:()=>(0,c.jsx)(i,{"aria-label":`Project tasks`,children:(0,c.jsxs)(a,{children:[(0,c.jsx)(`span`,{children:`Component documentation`}),(0,c.jsx)(s,{tone:`success`,children:`Complete`})]})})},f={render:()=>(0,c.jsxs)(i,{as:`ol`,"aria-label":`Release steps`,children:[(0,c.jsx)(a,{children:`Review changes`}),(0,c.jsx)(a,{children:`Run compatibility checks`}),(0,c.jsx)(a,{children:`Publish release`})]})},p=[`Playground`,`ItemWithStatus`,`Ordered`],u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  render: () => <ListGroup aria-label="Project tasks">
      <ListItem>
        <span>Component documentation</span>
        <Badge tone="success">Complete</Badge>
      </ListItem>
    </ListGroup>
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  render: () => <ListGroup as="ol" aria-label="Release steps">
      <ListItem>Review changes</ListItem>
      <ListItem>Run compatibility checks</ListItem>
      <ListItem>Publish release</ListItem>
    </ListGroup>
}`,...f.parameters?.docs?.source}}}})))()}m();export{d as ItemWithStatus,f as Ordered,u as Playground,p as __namedExportsOrder,l as default};