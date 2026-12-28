import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t}from"./iframe-BL2YPbr1.js";import{n,t as r}from"./Button-DEvKh3DA.js";import{n as i,t as a}from"./Tooltip-RZBb6vgH.js";var o,s,c,l,u,d,f,p;function m(){return(m=e((()=>{n(),i(),o=t(),{expect:s,waitFor:c}=__STORYBOOK_MODULE_TEST__,l={title:`Components/Overlays/Tooltip`,id:`components-tooltip`,component:a,args:{text:`Save the current project`,placement:`above`,children:(0,o.jsx)(r,{variant:`secondary`,children:`Save project`})},argTypes:{text:{control:`text`},placement:{control:`select`,options:[`above`,`right`]},children:{control:!1}},decorators:[e=>(0,o.jsx)(`div`,{className:`wm-storybook-tooltip-stage`,children:(0,o.jsx)(e,{})})],parameters:{docs:{description:{component:`Hover or focus the button to reveal the description. Escape dismisses it without moving focus.`}}}},u={},d={args:{placement:`right`}},f={args:{text:`Bookmark this route for later`,children:(0,o.jsx)(r,{variant:`secondary`,children:`Bookmark route`})},decorators:[e=>(0,o.jsx)(`div`,{style:{display:`flex`,justifyContent:`flex-end`,inlineSize:`12rem`,padding:`var(--wm-space-2)`,overflowY:`auto`,border:`1px solid var(--wm-color-border)`},children:(0,o.jsx)(e,{})})],parameters:{docs:{description:{story:`The button sits at the inline end of a column that scrolls, which clips its content sideways too. The tooltip opens in the top layer, so the column doesn't cut it off, and it stays inside the viewport. Inspect both narrow and wide canvases, and right to left.`}}},play:async({canvas:e,userEvent:t,step:n})=>{await n(`Focus the button at the column's edge and read the whole tooltip`,async()=>{await t.tab(),await s(e.getByRole(`button`,{name:`Bookmark route`})).toHaveFocus();let n=await e.findByRole(`tooltip`,{name:`Bookmark this route for later`});await c(()=>s(n.matches(`:popover-open`)).toBe(!0));let r=n.getBoundingClientRect();await s(r.left).toBeGreaterThanOrEqual(0),await s(r.right).toBeLessThanOrEqual(document.documentElement.clientWidth);for(let e of[r.left+3,r.right-3])await s(document.elementFromPoint(e,r.top+r.height/2)?.closest(`[role="tooltip"]`)).toBe(n)})}},p=[`Playground`,`Right`,`ScrollingEdge`],u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    placement: "right"
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    text: "Bookmark this route for later",
    children: <Button variant="secondary">Bookmark route</Button>
  },
  decorators: [Story => <div style={{
    display: "flex",
    justifyContent: "flex-end",
    inlineSize: "12rem",
    padding: "var(--wm-space-2)",
    overflowY: "auto",
    border: "1px solid var(--wm-color-border)"
  }}>
        <Story />
      </div>],
  parameters: {
    docs: {
      description: {
        story: "The button sits at the inline end of a column that scrolls, which clips its content sideways too. The tooltip opens in the top layer, so the column doesn't cut it off, and it stays inside the viewport. Inspect both narrow and wide canvases, and right to left."
      }
    }
  },
  play: async ({
    canvas,
    userEvent,
    step
  }) => {
    await step("Focus the button at the column's edge and read the whole tooltip", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", {
        name: "Bookmark route"
      })).toHaveFocus();
      const tooltip = await canvas.findByRole("tooltip", {
        name: "Bookmark this route for later"
      });
      await waitFor(() => expect(tooltip.matches(":popover-open")).toBe(true));
      const box = tooltip.getBoundingClientRect();
      await expect(box.left).toBeGreaterThanOrEqual(0);
      await expect(box.right).toBeLessThanOrEqual(document.documentElement.clientWidth);
      for (const x of [box.left + 3, box.right - 3]) {
        await expect(document.elementFromPoint(x, box.top + box.height / 2)?.closest('[role="tooltip"]')).toBe(tooltip);
      }
    });
  }
}`,...f.parameters?.docs?.source}}}})))()}m();export{u as Playground,d as Right,f as ScrollingEdge,p as __namedExportsOrder,l as default};