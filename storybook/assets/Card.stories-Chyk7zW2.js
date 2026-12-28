import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-BL2YPbr1.js";import{n,t as r}from"./primitive-CYTJ5pfZ.js";import{n as i,t as a}from"./Button-DEvKh3DA.js";var o;function s(){return(s=e((()=>{r(),o=n(`section`,`wm-card`)})))()}var c;function l(){return(l=e((()=>{r(),c=n(`header`,`wm-card-header`)})))()}var u;function d(){return(d=e((()=>{r(),u=n(`div`,`wm-card-body`)})))()}var f;function p(){return(p=e((()=>{r(),f=n(`h3`,`wm-card-title`)})))()}var m;function h(){return(h=e((()=>{r(),m=n(`p`,`wm-card-text`)})))()}var g;function _(){return(_=e((()=>{r(),g=n(`footer`,`wm-card-footer`)})))()}var v,y,b,x,S,C,w,T,E,D;function O(){return(O=e((()=>{i(),s(),l(),d(),p(),h(),_(),v=t(),{fn:y}=__STORYBOOK_MODULE_TEST__,b={title:`Components/Layout/Card`,id:`components-card`,component:o,subcomponents:{CardHeader:c,CardBody:u,CardTitle:f,CardText:m,CardFooter:g},args:{children:`A composed card keeps related content and actions together.`},argTypes:{children:{control:`text`,description:`Body copy inside CardText.`},as:{control:!1}},render:e=>(0,v.jsxs)(o,{...e,children:[(0,v.jsx)(c,{children:(0,v.jsx)(f,{children:`Project overview`})}),(0,v.jsx)(u,{children:(0,v.jsx)(m,{children:e.children})}),(0,v.jsx)(g,{children:(0,v.jsx)(a,{variant:`secondary`,onClick:y(),children:`View project`})})]}),parameters:{docs:{description:{component:`Card composes CardHeader, CardBody, CardTitle, CardText, and CardFooter. Named examples show each slot in its semantic context; the primitives also accept native props and an as element.`}}}},x={},S={render:()=>(0,v.jsx)(o,{children:(0,v.jsxs)(c,{children:[(0,v.jsx)(f,{children:`Project header`}),(0,v.jsx)(`p`,{children:`Owner: Design team`})]})})},C={render:e=>(0,v.jsx)(o,{children:(0,v.jsx)(u,{children:(0,v.jsx)(m,{children:e.children})})})},w={render:()=>(0,v.jsx)(o,{children:(0,v.jsxs)(u,{children:[(0,v.jsx)(f,{as:`h2`,children:`A semantic heading`}),(0,v.jsx)(m,{children:`The title can match the surrounding document hierarchy.`})]})})},T={render:e=>(0,v.jsx)(o,{children:(0,v.jsxs)(u,{children:[(0,v.jsx)(m,{children:e.children}),(0,v.jsx)(m,{children:`Additional paragraphs retain the same typography.`})]})})},E={render:()=>(0,v.jsxs)(o,{children:[(0,v.jsx)(u,{children:(0,v.jsx)(m,{children:`Review the project before publishing.`})}),(0,v.jsxs)(g,{children:[(0,v.jsx)(a,{onClick:y(),children:`Publish project`}),(0,v.jsx)(a,{variant:`ghost`,onClick:y(),children:`Cancel`})]})]})},D=[`Playground`,`Header`,`Body`,`Title`,`Text`,`Footer`],x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  render: () => <Card>
      <CardHeader>
        <CardTitle>Project header</CardTitle>
        <p>Owner: Design team</p>
      </CardHeader>
    </Card>
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  render: args => <Card>
      <CardBody>
        <CardText>{args.children}</CardText>
      </CardBody>
    </Card>
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: () => <Card>
      <CardBody>
        <CardTitle as="h2">A semantic heading</CardTitle>
        <CardText>The title can match the surrounding document hierarchy.</CardText>
      </CardBody>
    </Card>
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  render: args => <Card>
      <CardBody>
        <CardText>{args.children}</CardText>
        <CardText>Additional paragraphs retain the same typography.</CardText>
      </CardBody>
    </Card>
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  render: () => <Card>
      <CardBody>
        <CardText>Review the project before publishing.</CardText>
      </CardBody>
      <CardFooter>
        <Button onClick={fn()}>Publish project</Button>
        <Button variant="ghost" onClick={fn()}>
          Cancel
        </Button>
      </CardFooter>
    </Card>
}`,...E.parameters?.docs?.source}}}})))()}O();export{C as Body,E as Footer,S as Header,x as Playground,T as Text,w as Title,D as __namedExportsOrder,b as default};