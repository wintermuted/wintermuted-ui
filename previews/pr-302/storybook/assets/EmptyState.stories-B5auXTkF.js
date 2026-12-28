import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{n as t,y as n}from"./iframe-Cx4MuHVO.js";var r,i,a,o,s,c;function l(){return(l=e((()=>{r=n(),i=t(),a={title:`CSS-only/Empty state`,id:`css-empty-state`,parameters:{docs:{description:{component:`Use .wm-empty-state on semantic HTML with a heading, explanation, and useful next action. CSS only centers and styles the content; it does not detect empty data, fetch results, or announce changes. The preview loads the public theme CSS. Modular consumers need tokens.css and styles/components/empty-state.css, plus button.css for the recovery button. See showcase feedback.html.`}}}},o={render:()=>(0,i.jsxs)(`section`,{className:`wm-empty-state`,"aria-labelledby":`empty-first-use-title`,children:[(0,i.jsx)(`h2`,{id:`empty-first-use-title`,children:`No subscriptions yet`}),(0,i.jsx)(`p`,{children:`Import transactions first, then run detection to find recurring charges.`}),(0,i.jsx)(`a`,{href:`../showcase/feedback.html`,target:`_parent`,children:`Read the empty-state integration guide`})]})},s={render:function(){let[e,t]=(0,r.useState)(`Archived`),n=e.length>0;return(0,i.jsxs)(`form`,{onReset:()=>t(``),children:[(0,i.jsx)(`label`,{htmlFor:`empty-state-query`,children:`Document search`}),(0,i.jsx)(`input`,{id:`empty-state-query`,type:`search`,value:e,onChange:e=>t(e.currentTarget.value)}),(0,i.jsx)(`button`,{className:`wm-btn wm-btn-secondary`,type:`reset`,children:`Clear search`}),(0,i.jsx)(`p`,{role:`status`,children:n?`0 documents found`:`1 document found`}),n?(0,i.jsxs)(`section`,{className:`wm-empty-state`,"aria-labelledby":`empty-no-results-title`,children:[(0,i.jsx)(`h2`,{id:`empty-no-results-title`,children:`No matching documents`}),(0,i.jsx)(`p`,{children:`Clear the search to show all documents.`})]}):(0,i.jsx)(`ul`,{"aria-label":`Documents`,children:(0,i.jsx)(`li`,{children:`Integration notes`})})]})},parameters:{docs:{description:{story:`A local demo treats every nonempty query as unmatched. The native reset action requests an application-owned reset of the controlled field, switches to the result list, and announces the count. No network, saved preferences, or theme behavior is implemented here.`}}}},c=[`FirstUse`,`NoResults`],o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <section className="wm-empty-state" aria-labelledby="empty-first-use-title">
      <h2 id="empty-first-use-title">No subscriptions yet</h2>
      <p>Import transactions first, then run detection to find recurring charges.</p>
      <a href="../showcase/feedback.html" target="_parent">
        Read the empty-state integration guide
      </a>
    </section>
}`,...o.parameters?.docs?.source}}},s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: function FilterRecovery() {
    const [query, setQuery] = useState("Archived");
    const filtered = query.length > 0;
    return <form onReset={() => setQuery("")}>
        <label htmlFor="empty-state-query">Document search</label>
        <input id="empty-state-query" type="search" value={query} onChange={event => setQuery(event.currentTarget.value)} />
        <button className="wm-btn wm-btn-secondary" type="reset">
          Clear search
        </button>
        <p role="status">{filtered ? "0 documents found" : "1 document found"}</p>
        {filtered ? <section className="wm-empty-state" aria-labelledby="empty-no-results-title">
            <h2 id="empty-no-results-title">No matching documents</h2>
            <p>Clear the search to show all documents.</p>
          </section> : <ul aria-label="Documents">
            <li>Integration notes</li>
          </ul>}
      </form>;
  },
  parameters: {
    docs: {
      description: {
        story: "A local demo treats every nonempty query as unmatched. The native reset action requests an application-owned reset of the controlled field, switches to the result list, and announces the count. No network, saved preferences, or theme behavior is implemented here."
      }
    }
  }
}`,...s.parameters?.docs?.source}}}})))()}l();export{o as FirstUse,s as NoResults,c as __namedExportsOrder,a as default};