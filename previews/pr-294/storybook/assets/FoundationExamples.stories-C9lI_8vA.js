import{n as e,r as t}from"./rolldown-runtime-sJBDdmOt.js";import{n}from"./iframe-BL2YPbr1.js";var r=t({DarkTypography:()=>s,Typography:()=>o,__namedExportsOrder:()=>c,default:()=>a}),i,a,o,s,c;function l(){return(l=e((()=>{i=n(),a={title:`Foundations/Examples`,id:`foundations-examples`,tags:[`!autodocs`,`!dev`]},o={globals:{theme:`light`},render:()=>(0,i.jsxs)(`article`,{className:`wm-storybook-stack`,children:[(0,i.jsx)(`h1`,{children:`Theme document heading`}),(0,i.jsx)(`h2`,{children:`Theme section heading`}),(0,i.jsx)(`h3`,{children:`Theme subsection heading`}),(0,i.jsx)(`p`,{children:`Body copy uses the theme font stack and document line height. These are native elements styled by base.css, not Storybook Docs heading styles.`}),(0,i.jsx)(`p`,{style:{fontSize:`var(--wm-text-sm)`},children:`Small text uses --wm-text-sm without scaling the document.`}),(0,i.jsxs)(`p`,{children:[(0,i.jsx)(`a`,{href:`../showcase/typography.html`,target:`_blank`,rel:`noreferrer`,children:`Showcase typography`}),` `,`and `,(0,i.jsx)(`code`,{children:`--wm-font-sans`}),` inline code.`]})]})},s={...o,globals:{theme:`dark`}},c=[`Typography`,`DarkTypography`],o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  globals: {
    theme: "light"
  },
  render: () => <article className="wm-storybook-stack">
      <h1>Theme document heading</h1>
      <h2>Theme section heading</h2>
      <h3>Theme subsection heading</h3>
      <p>
        Body copy uses the theme font stack and document line height. These are native elements
        styled by base.css, not Storybook Docs heading styles.
      </p>
      <p style={{
      fontSize: "var(--wm-text-sm)"
    }}>
        Small text uses --wm-text-sm without scaling the document.
      </p>
      <p>
        <a href="../showcase/typography.html" target="_blank" rel="noreferrer">
          Showcase typography
        </a>{" "}
        and <code>--wm-font-sans</code> inline code.
      </p>
    </article>
}`,...o.parameters?.docs?.source}}},s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  ...Typography,
  globals: {
    theme: "dark"
  }
}`,...s.parameters?.docs?.source}}}})))()}export{l as i,r as n,o as r,s as t};