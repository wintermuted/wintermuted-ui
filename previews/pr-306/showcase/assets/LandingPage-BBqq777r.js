var e=`<div class="landing-page">
  <a class="landing-page__skip" href="#main-content">Skip to content</a>
  <header class="landing-page__header">
    <div class="wm-app-shell landing-page__bar">
      <a href="./templates.html">Your project</a>
      <nav class="wm-app-nav" aria-label="Primary">
        <a href="#page-notes">Page notes</a>
      </nav>
    </div>
  </header>
  <main class="landing-page__main" id="main-content" tabindex="-1">
    <section class="landing-page__hero" aria-labelledby="landing-title">
      <div class="wm-app-shell landing-page__intro">
        <h1 id="landing-title">Make room for your next idea.</h1>
        <p>
          A starting point for a personal site, product introduction, or small app. Enough structure
          to begin, with space to make it yours.
        </p>
        <a class="wm-btn wm-btn-primary" href="#page-notes">Explore the page notes</a>
      </div>
    </section>
    <div class="wm-app-shell landing-page__notes">
      <details>
        <summary id="page-notes">Page notes: try a longer page</summary>
        <h2>Start with the shell</h2>
        <p>
          The outer page owns the viewport minimum. Its main region grows into the room left by the
          header and footer. The hero fills that region, rather than demanding another full
          viewport.
        </p>
        <h2>Keep content in flow</h2>
        <p>
          Expand this section, enlarge your text, or make the window shorter. Content determines the
          page height when it needs more room. Nothing is cropped, and the footer stays after the
          main content in source order.
        </p>
        <h2>Choose footer behavior</h2>
        <p>
          The default footer sits at the bottom of short pages and follows long content. Add the
          existing wm-sticky-bottom class to keep it visible at the bottom of the viewport while
          scrolling. Sticky positioning still participates in flow; it is not a fixed overlay.
        </p>
        <h2>Make it your own</h2>
        <p>
          Replace this sample copy and navigation with your content and routes. Keep the main
          landmark, heading hierarchy, skip link, visible focus, and readable contrast. The header
          is optional; the main region grows automatically when you remove it.
        </p>
        <h2>Use your document theme</h2>
        <p>
          Colors and typography come from Wintermuted tokens. The application chooses light or dark
          on the document root and owns preference persistence. The layout itself needs neither
          JavaScript nor React.
        </p>
      </details>
    </div>
  </main>
  <footer class="landing-page__footer">
    <div class="wm-app-shell landing-page__bar">
      <span>Your project</span>
      <a href="./template-page-shell.html">Template guide</a>
    </div>
  </footer>
</div>
`,t=`.landing-page {
  min-block-size: 100vh;
  min-block-size: 100svh;
  display: flex;
  flex-direction: column;
  background: var(--wm-color-bg);
  color: var(--wm-color-text);
  overflow-wrap: anywhere;
}

.landing-page__header,
.landing-page__footer {
  flex: none;
  background: var(--wm-color-bg);
}

.landing-page__header {
  border-block-end: 1px solid var(--wm-color-border);
}

.landing-page__footer {
  border-block-start: 1px solid var(--wm-color-border);
}

.landing-page__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--wm-space-3);
}

.landing-page__main {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.landing-page__hero {
  flex: 1;
  display: grid;
  align-content: center;
  padding-block: var(--wm-space-6);
}

.landing-page__intro,
.landing-page__notes {
  inline-size: 100%;
}

.landing-page__intro h1 {
  max-inline-size: 18ch;
  margin: 0 0 var(--wm-space-4);
  font-size: clamp(2rem, 5vw, 3.5rem);
  line-height: 1.15;
  text-wrap: balance;
}

.landing-page__intro p {
  max-inline-size: 60ch;
  margin: 0 0 var(--wm-space-6);
  color: var(--wm-color-text-secondary);
}

.landing-page__notes {
  flex: none;
}

.landing-page__notes summary {
  cursor: pointer;
}

.landing-page__notes p {
  max-inline-size: 70ch;
}

.landing-page__skip {
  position: absolute;
  inset-block-start: 0;
  inset-inline-start: 0;
  padding: var(--wm-space-3);
  background: var(--wm-color-bg);
  transform: translateY(-100%);
  z-index: 1;
}

.landing-page__skip:focus {
  transform: none;
}

.landing-page :focus-visible {
  outline: 2px solid var(--wm-color-accent);
  outline-offset: 3px;
}
`,n=`/** Props for {@link LandingPage}. */
interface LandingPageProps {
  /** Whether the header with the primary navigation is shown. Defaults to \`true\`. */
  showHeader?: boolean;
  /** Whether the footer stays at the bottom of the viewport on scroll. Defaults to \`false\`. */
  stickyFooter?: boolean;
  /** Whether the page notes start expanded, which makes the page longer. Defaults to \`false\`. */
  longContent?: boolean;
}

/** Shows a landing page template with an optional header, a hero, page notes and a footer. */
export function LandingPage({
  showHeader = true,
  stickyFooter = false,
  longContent = false,
}: LandingPageProps) {
  return (
    <div className="landing-page">
      <a className="landing-page__skip" href="#main-content">
        Skip to content
      </a>
      {showHeader && (
        <header className="landing-page__header">
          <div className="wm-app-shell landing-page__bar">
            <a href="./templates.html">Your project</a>
            <nav className="wm-app-nav" aria-label="Primary">
              <a href="#page-notes">Page notes</a>
            </nav>
          </div>
        </header>
      )}
      <main className="landing-page__main" id="main-content" tabIndex={-1}>
        <section className="landing-page__hero" aria-labelledby="landing-title">
          <div className="wm-app-shell landing-page__intro">
            <h1 id="landing-title">Make room for your next idea.</h1>
            <p>
              A starting point for a personal site, product introduction, or small app. Enough
              structure to begin, with space to make it yours.
            </p>
            <a className="wm-btn wm-btn-primary" href="#page-notes">
              Explore the page notes
            </a>
          </div>
        </section>
        <div className="wm-app-shell landing-page__notes">
          <details open={longContent}>
            <summary id="page-notes">Page notes: try a longer page</summary>
            <h2>Start with the shell</h2>
            <p>
              The outer page owns the viewport minimum. Its main region grows into the room left by
              the header and footer. The hero fills that region, rather than demanding another full
              viewport.
            </p>
            <h2>Keep content in flow</h2>
            <p>
              Expand this section, enlarge your text, or make the window shorter. Content determines
              the page height when it needs more room. Nothing is cropped, and the footer stays
              after the main content in source order.
            </p>
            <h2>Choose footer behavior</h2>
            <p>
              The default footer sits at the bottom of short pages and follows long content. Add the
              existing wm-sticky-bottom class to keep it visible at the bottom of the viewport while
              scrolling. Sticky positioning still participates in flow; it is not a fixed overlay.
            </p>
            <h2>Make it your own</h2>
            <p>
              Replace this sample copy and navigation with your content and routes. Keep the main
              landmark, heading hierarchy, skip link, visible focus, and readable contrast. The
              header is optional; the main region grows automatically when you remove it.
            </p>
            <h2>Use your document theme</h2>
            <p>
              Colors and typography come from Wintermuted tokens. The application chooses light or
              dark on the document root and owns preference persistence. The layout itself needs
              neither JavaScript nor React.
            </p>
          </details>
        </div>
      </main>
      <footer className={\`landing-page__footer\${stickyFooter ? " wm-sticky-bottom" : ""}\`}>
        <div className="wm-app-shell landing-page__bar">
          <span>Your project</span>
          <a href="./template-page-shell.html">Template guide</a>
        </div>
      </footer>
    </div>
  );
}
`;export{t as n,e as r,n as t};