import { TemplateFrame } from "./TemplateFrame";

/** Shows a documentation template with topic navigation, a guide article and its outline. */
export function DocumentationPage() {
  return (
    <TemplateFrame brand="Wintermuted field guide">
      <div className="documentation-template template-layout">
        <nav
          className="template-sidebar documentation-template__navigation"
          aria-label="Guide navigation"
        >
          <h2>Documentation</h2>
          <details open>
            <summary>Getting started</summary>
            <ul>
              <li>
                <a href="#docs-introduction">Build a readable page</a>
              </li>
              <li>
                <a href="#docs-styles">Load your styles</a>
              </li>
              <li>
                <a href="#docs-structure">Define the structure</a>
              </li>
            </ul>
          </details>
          <details open>
            <summary>Page foundations</summary>
            <ul>
              <li>
                <a href="#docs-theme">Use semantic tokens</a>
              </li>
              <li>
                <a href="#docs-navigation">Make navigation useful</a>
              </li>
              <li>
                <a href="#docs-checklist">Before you ship</a>
              </li>
            </ul>
          </details>
          <p className="template-muted">
            One compact guide. Every navigation link points to a section on this page.
          </p>
        </nav>
        <article className="template-prose documentation-template__article">
          <header id="docs-introduction">
            <h1>Build a readable page</h1>
            <p className="documentation-template__lead">
              Start with semantic HTML, add the theme once, and let the content set the pace.
            </p>
            <p className="template-muted">A compact integration guide · HTML and React</p>
          </header>
          <p>
            This sample portal brings a complete guide into a three-column layout: topics on the
            left, the article in the middle, and a short outline on the right. On smaller screens
            the regions return to document flow.
          </p>
          <section aria-labelledby="docs-styles">
            <h2 id="docs-styles">Load your styles</h2>
            <p>
              Load the Wintermuted theme at your application entry, followed by the shared template
              styles and this page’s stylesheet. The React page does not load CSS for you.
            </p>
            <pre aria-label="Application stylesheet imports">
              <code>{`import '@wintermuted/ui-theme/index.css';
import './template-base.css';
import './documentation.css';`}</code>
            </pre>
            <p>
              In a plain HTML application, serve these stylesheets as browser-accessible files and
              load them with <code>link</code> elements instead. A browser cannot resolve a package
              import on its own.
            </p>
            <aside className="documentation-template__note" aria-labelledby="docs-note-heading">
              <h3 id="docs-note-heading">Keep initialization at the edge</h3>
              <p>
                Your application owns the document’s appearance and any saved preference. Do not
                initialize a second theme runtime inside a copied page.
              </p>
            </aside>
          </section>
          <section aria-labelledby="docs-structure">
            <h2 id="docs-structure">Define the structure</h2>
            <p>
              Use one main landmark and a single page title. Give each navigation region a distinct
              accessible name, and point links at stable section IDs.
            </p>
            <pre aria-label="Semantic page structure">
              <code>{`<nav aria-label="On this page">
  <a href="#your-section">Your section</a>
</nav>
<main id="main-content" tabindex="-1">
  <h1>Your guide</h1>
  <section aria-labelledby="your-section">
    <h2 id="your-section">Your section</h2>
    <p>Explain one useful idea.</p>
  </section>
</main>`}</code>
            </pre>
            <p>
              The React implementation uses the shared <code>TemplateFrame</code> for the header,
              main landmark, skip link, and footer. Page content belongs inside that frame; do not
              nest another <code>main</code> inside it.
            </p>
          </section>
          <section aria-labelledby="docs-theme">
            <h2 id="docs-theme">Use semantic tokens</h2>
            <p>
              Choose colors by their job rather than their appearance in one screenshot. Semantic
              tokens let the same page follow the host application’s light or dark theme.
            </p>
            <dl className="documentation-template__tokens">
              <div>
                <dt>
                  <code>--wm-color-text</code>
                </dt>
                <dd>Primary reading text.</dd>
              </div>
              <div>
                <dt>
                  <code>--wm-color-text-secondary</code>
                </dt>
                <dd>Supporting explanations and captions.</dd>
              </div>
              <div>
                <dt>
                  <code>--wm-color-border</code>
                </dt>
                <dd>Quiet divisions between related regions.</dd>
              </div>
            </dl>
            <p>
              Keep layout rules in application-owned styles. A documentation composition does not
              need a new public component or a second set of theme variables.
            </p>
          </section>
          <section aria-labelledby="docs-navigation">
            <h2 id="docs-navigation">Make navigation useful</h2>
            <p>
              The topic groups use native <code>details</code> and <code>summary</code> elements.
              Activate a summary with Enter or Space to collapse or expand its links. No JavaScript
              is needed.
            </p>
            <p>
              The outline links move to headings within this article. Keep content in natural page
              flow so that anchor navigation, text zoom, and browser Find work together. Sticky
              sidebars should be a convenience, never a separate scrolling requirement.
            </p>
          </section>
          <section aria-labelledby="docs-checklist">
            <h2 id="docs-checklist">Before you ship</h2>
            <ul>
              <li>Tab to the skip link and confirm that it reaches the main content.</li>
              <li>Open and close each topic group using the keyboard.</li>
              <li>Follow every outline link and confirm its target heading.</li>
              <li>Check long code, narrow screens, enlarged text, and both themes.</li>
              <li>Replace sample content and gallery routes with your own.</li>
            </ul>
            <p>
              This page has no search field, remote data, or private documentation runtime. Add
              those only when the application can provide their complete behavior.
            </p>
            <a href="#docs-introduction">Back to the introduction</a>
          </section>
        </article>
        <nav className="template-sidebar documentation-template__outline" aria-label="On this page">
          <h2>On this page</h2>
          <a href="#docs-styles">Load your styles</a>
          <a href="#docs-structure">Define the structure</a>
          <a href="#docs-theme">Use semantic tokens</a>
          <a href="#docs-navigation">Make navigation useful</a>
          <a href="#docs-checklist">Before you ship</a>
        </nav>
      </div>
    </TemplateFrame>
  );
}
