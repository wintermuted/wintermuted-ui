import{r as e}from"./rolldown-runtime-XKyaHtl9.js";import"./modulepreload-polyfill-P2Xu9kJm.js";/* empty css                 */import"./page-outline-D3bLBrRI.js";/* empty css                        */import"./runtime-integrations-B9DzJs8U.js";import{t}from"./client-CtRO7now.js";import{n,t as r}from"./jsx-runtime-C3cWAN_r.js";import{t as i}from"./Button-DmlO0XvN.js";var a=e(n(),1),o=t(),s=r();function c(){let[e,t]=(0,a.useState)(!1);return(0,s.jsxs)(`section`,{className:`review-workspace`,"data-density":`comfortable`,"aria-label":`React review workspace`,children:[(0,s.jsx)(`h3`,{children:`Review workspace`}),(0,s.jsx)(`p`,{children:`Native props and application state; the same CSS as the HTML example.`}),(0,s.jsxs)(`div`,{className:`review-actions`,children:[(0,s.jsx)(i,{variant:`primary`,className:`review-action`,style:{borderRadius:`var(--wm-radius-pill)`},"aria-pressed":e,onClick:()=>t(e=>!e),children:`Mark reviewed`}),(0,s.jsx)(i,{className:`review-action`,disabled:!0,children:`Review unavailable`})]}),(0,s.jsx)(`p`,{role:`status`,children:e?`Marked reviewed for this visit.`:`Not yet reviewed.`})]})}var l=`<section class="review-workspace" data-density="comfortable" aria-label="HTML review workspace">
  <h3>Review workspace</h3>
  <p>Shared semantic tokens, a reusable action class, and one local radius.</p>
  <div class="review-actions">
    <a
      class="wm-btn wm-btn-primary review-action"
      href="#responsibilities"
      style="border-radius: var(--wm-radius-pill)"
      >Read contrast responsibilities</a
    >
    <button class="wm-btn review-action" type="button" disabled>Review unavailable</button>
  </div>
</section>
`,u=`.review-workspace {
  --wm-color-accent: var(--wm-color-success);
  --wm-color-accent-soft: var(--wm-color-success-soft);
  --wm-color-accent-border: var(--wm-color-success-border);

  display: grid;
  gap: var(--wm-density-gap, var(--wm-space-3));
  padding: var(--wm-space-4);
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-md);
  background: var(--wm-color-surface-solid);
  color: var(--wm-color-text);
}

.review-workspace .review-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--wm-density-gap, var(--wm-space-2));
}

.wm-btn.review-action {
  text-transform: none;
  letter-spacing: normal;
}

.wm-btn.review-action:hover:not(:disabled) {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.wm-btn.review-action[aria-pressed="true"] {
  border-style: dashed;
}
`,d=`import { useState } from "react";
import { Button } from "@wintermuted/ui-react";
import "./customization.css";

/**
 * Shows a review workspace whose buttons are customized with native props, an inline style and
 * application CSS.
 */
export function CustomizationExample() {
  const [reviewed, setReviewed] = useState(false);
  return (
    <section
      className="review-workspace"
      data-density="comfortable"
      aria-label="React review workspace"
    >
      <h3>Review workspace</h3>
      <p>Native props and application state; the same CSS as the HTML example.</p>
      <div className="review-actions">
        <Button
          variant="primary"
          className="review-action"
          style={{ borderRadius: "var(--wm-radius-pill)" }}
          aria-pressed={reviewed}
          onClick={() => setReviewed((value) => !value)}
        >
          Mark reviewed
        </Button>
        <Button className="review-action" disabled>
          Review unavailable
        </Button>
      </div>
      <p role="status">{reviewed ? "Marked reviewed for this visit." : "Not yet reviewed."}</p>
    </section>
  );
}
`,f=document.getElementById(`customization-html`),p=document.getElementById(`customization-react`);if(!f||!p)throw Error(`Missing customization example roots`);f.innerHTML=l,(0,o.createRoot)(p).render((0,s.jsx)(c,{}));for(let[e,t]of Object.entries({"customization-html-source":l,"customization-css-source":u,"customization-react-source":d})){let n=document.getElementById(e);if(!n)throw Error(`Missing customization source: ${e}`);n.textContent=t.trim()}document.dispatchEvent(new CustomEvent(`wm-showcase-content`));