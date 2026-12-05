import"./modulepreload-polyfill-P2Xu9kJm.js";/* empty css                 */import"./page-outline-D3bLBrRI.js";import"./runtime-integrations-CusqQPPY.js";import{n as e,t}from"./template-collection-sources-DO1DjXef.js";var n=document.querySelector(`[data-template-guide]`);if(!n)throw Error(`Missing template guide root.`);try{let r=t();document.title=`${r.name} | Wintermuted templates`,n.querySelector(`h1`).textContent=r.name,n.querySelector(`[data-template-purpose]`).textContent=`${r.purpose} Inspired by ${r.origin}.`;for(let e of n.querySelectorAll(`[data-template-format]`))e.href=`./template-preview.html?template=${r.id}&format=${e.dataset.templateFormat}`;n.querySelector(`[data-template-entry]`).textContent=`import { createRoot } from "react-dom/client";
import "@wintermuted/ui-theme/index.css";
import "./template-base.css";
import "./${r.id}.css";
import { ${r.component} } from "./${r.component}";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element.");
createRoot(root).render(<${r.component} />);`,n.querySelector(`[data-template-html-entry]`).textContent=`import "@wintermuted/ui-theme/index.css";
import "./template-base.css";
import "./${r.id}.css";${r.behaviors.map(e=>`\nimport { initialize as initialize_${e.replaceAll(`-`,`_`)} } from "./${e}.js";`).join(``)}
${r.behaviors.map(e=>`initialize_${e.replaceAll(`-`,`_`)}(document);`).join(`
`)}`;for(let[t,i]of[[`#html-template + .code-sample code`,`${r.id}.html`],[`#react-template + .code-sample code`,`${r.component}.tsx`],[`[data-template-frame]`,`TemplateFrame.tsx`],[`[data-template-base-css]`,`template-base.css`],[`[data-template-css]`,`${r.id}.css`]])n.querySelector(t).textContent=e(i);let i=n.querySelector(`[data-template-behavior]`);i.hidden=!r.behaviors.length,i.querySelector(`code`).textContent=r.behaviors.map(t=>e(`${t}.js`)).join(`

`),document.dispatchEvent(new CustomEvent(`wm-showcase-content`))}catch(e){let t=document.createElement(`p`);t.setAttribute(`role`,`alert`),t.textContent=`Unable to load source. ${e.message}`,n.replaceChildren(t),console.error(e)}