import type { ReactNode } from "react";

/**
 * Shows the frame shared by the page templates: a skip link, a header with the `brand` name and
 * primary navigation, the `children` in `main`, and a sample-content footer.
 */
export function TemplateFrame({ brand, children }: { brand: string; children: ReactNode }) {
  return (
    <div className="template-page">
      <a className="template-skip" href="#template-main">
        Skip to content
      </a>
      <header className="template-topbar">
        <a className="template-brand" href="./templates.html">
          {brand}
        </a>
        <nav aria-label="Primary">
          <a href="#template-main">Overview</a>
          <a href="./templates.html">Template gallery</a>
        </nav>
      </header>
      <main id="template-main" tabIndex={-1} className="template-body">
        {children}
      </main>
      <footer className="template-footer">
        Sample content. Adapt routes and data for your application.
      </footer>
    </div>
  );
}
