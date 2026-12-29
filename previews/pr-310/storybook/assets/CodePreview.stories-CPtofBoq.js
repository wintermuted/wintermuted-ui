import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-Cx4MuHVO.js";import{r,t as i}from"./utils-CdMBfxgo.js";import{n as a,t as o}from"./Button-CW6Oubvg.js";import"./prism-D7XzHSJO.js";import{n as s,t as c}from"./PrismCodeBlock-6mQZ789s.js";var l,u,d;function f(){return(f=e((()=>{l=n(),r(),u=t(),d=(0,l.forwardRef)(function({children:e,code:t,className:n,...r},a){return(0,u.jsxs)(`div`,{...r,ref:a,className:i(`wm-code-preview`,n),children:[(0,u.jsx)(`div`,{className:`wm-code-preview-demo`,children:e}),(0,u.jsx)(`div`,{className:`wm-code-preview-source`,children:t})]})}),d.__docgenInfo={description:`Shows a live example above the source code that produces it.`,methods:[],displayName:`CodePreview`,props:{children:{required:!0,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:`The live example, shown above the code.`},code:{required:!0,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:"The example's source code, shown below it, such as a highlighted `pre` block."}},composes:[`Omit`]}})))()}var p,m,h,g,_,v,y,b,x,S;function C(){return(C=e((()=>{p=n(),a(),f(),s(),m=t(),{expect:h}=__STORYBOOK_MODULE_TEST__,g=`<button class="wm-btn wm-btn-primary" type="button">Start a project</button>`,_={title:`Components/Layout/CodePreview`,id:`components-codepreview`,component:d,args:{children:(0,m.jsx)(o,{children:`Start a project`}),code:(0,m.jsx)(`div`,{className:`code-sample`,"data-lang":`html`,children:(0,m.jsx)(`pre`,{className:`code-block`,tabIndex:0,role:`region`,"aria-label":`Button source`,children:(0,m.jsx)(`code`,{children:g})})})},argTypes:{children:{control:!1},code:{control:!1}},parameters:{docs:{description:{component:`A padded live preview and flush source pane, with both slots kept mounted. Supply code as a rendered node; the layout does not generate source, initialize a highlighter, or perform clipboard operations. The theme's code-preview.css includes code-block styling.`}}}},v={},y={args:{style:{maxWidth:`18rem`}}},b={args:{code:(0,m.jsx)(c,{language:`html`,source:g})},parameters:{docs:{description:{story:`Composes the separately installed optional Prism wrapper and syntax stylesheet; core CodePreview stays vendor-free.`}}}},x={render:function(e){let[t,n]=(0,p.useState)(0);return(0,m.jsx)(d,{...e,code:(0,m.jsx)(`div`,{className:`code-sample`,"data-lang":`html`,children:(0,m.jsx)(`pre`,{className:`code-block`,tabIndex:0,role:`region`,"aria-label":`Live button source`,children:(0,m.jsx)(`code`,{children:`<button class="wm-btn wm-btn-primary" type="button">Preview clicks: ${t}</button>`})})}),children:(0,m.jsxs)(o,{onClick:()=>n(e=>e+1),children:[`Preview clicks: `,t]})})},play:async({canvas:e,userEvent:t})=>{let n=e.getByRole(`button`,{name:`Preview clicks: 0`});await t.click(n),await h(n).toHaveTextContent(`Preview clicks: 1`),await h(n).toHaveFocus(),await h(e.getByRole(`region`,{name:`Live button source`})).toHaveTextContent(`Preview clicks: 1`)}},S=[`Playground`,`Narrow`,`Highlighted`,`Interactive`],v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  args: {
    style: {
      maxWidth: "18rem"
    }
  }
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: {
    code: <PrismCodeBlock language="html" source={source} />
  },
  parameters: {
    docs: {
      description: {
        story: "Composes the separately installed optional Prism wrapper and syntax stylesheet; core CodePreview stays vendor-free."
      }
    }
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  render: function InteractivePreview(args) {
    const [clicks, setClicks] = useState(0);
    return <CodePreview {...args} code={<div className="code-sample" data-lang="html">
            <pre className="code-block" tabIndex={0} role="region" aria-label="Live button source">
              <code>{\`<button class="wm-btn wm-btn-primary" type="button">Preview clicks: \${clicks}</button>\`}</code>
            </pre>
          </div>}>
        <Button onClick={() => setClicks(value => value + 1)}>Preview clicks: {clicks}</Button>
      </CodePreview>;
  },
  play: async ({
    canvas,
    userEvent
  }) => {
    const button = canvas.getByRole("button", {
      name: "Preview clicks: 0"
    });
    await userEvent.click(button);
    await expect(button).toHaveTextContent("Preview clicks: 1");
    await expect(button).toHaveFocus();
    await expect(canvas.getByRole("region", {
      name: "Live button source"
    })).toHaveTextContent("Preview clicks: 1");
  }
}`,...x.parameters?.docs?.source}}}})))()}C();export{b as Highlighted,x as Interactive,y as Narrow,v as Playground,S as __namedExportsOrder,_ as default};