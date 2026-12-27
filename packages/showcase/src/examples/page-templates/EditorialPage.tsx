import { TemplateFrame } from "./TemplateFrame";

/** Shows an editorial article template, with an outline of the article's sections beside it. */
export function EditorialPage() {
  return (
    <TemplateFrame brand="Fieldwork journal">
      <div className="editorial-template">
        <header className="editorial-template__heading">
          <h1>Leave a little room for the unknown.</h1>
          <p>A field note on making a project small enough to begin, and open enough to change.</p>
          <p className="template-muted">
            Fieldwork editorial team · <time dateTime="2026-11-18">18 November 2026</time> · 4
            minute read
          </p>
        </header>
        <div className="template-layout">
          <nav
            className="template-sidebar editorial-template__outline"
            aria-label="Article sections"
          >
            <h2>In this article</h2>
            <a href="#editorial-question">Start with a question</a>
            <a href="#editorial-evidence">Keep the evidence</a>
            <a href="#editorial-space">Make space for change</a>
            <a href="#editorial-practice">Try it on your next project</a>
          </nav>
          <article
            className="template-prose editorial-template__article"
            aria-label="Leave a little room for the unknown"
          >
            <p className="editorial-template__lead">
              A project rarely arrives as a tidy brief. More often, it starts with a repeated
              frustration, a sketch in a notebook, or a question nobody has found time to ask.
            </p>
            <p>
              Our fictional field notebook, Tidepool, began with one question: how could a small
              team preserve the context behind an observation without turning every note into a
              report? This is the working approach we chose for that sample project.
            </p>
            <section aria-labelledby="editorial-question">
              <h2 id="editorial-question">Start with a question</h2>
              <p>
                Before choosing a feature, describe a moment. Someone returns from a site visit with
                photographs, a few measurements, and an explanation that still lives mostly in their
                memory. What would help a teammate understand it tomorrow?
              </p>
              <p>
                That question gives the first version a boundary. We need a place for an
                observation, its location, and the reason it matters. We do not yet need a system
                for every kind of knowledge the team might collect.
              </p>
              <blockquote>
                <p>
                  A useful first version makes one conversation easier. It does not need to predict
                  every conversation that follows.
                </p>
              </blockquote>
            </section>
            <section aria-labelledby="editorial-evidence">
              <h2 id="editorial-evidence">Keep the evidence</h2>
              <p>
                Separate what happened from what you think it means. A note that says “the path was
                closed” is different from a proposal to move the entrance. Keeping both visible lets
                the next reader test the interpretation.
              </p>
              <p>
                We use three prompts in the sample notebook: what we noticed, what we are unsure
                about, and what we will check next. A short, honest uncertainty is more useful than
                a confident conclusion with no source.
              </p>
              <ul>
                <li>Capture the observation in plain language.</li>
                <li>Attach the context needed to revisit it.</li>
                <li>Name the next question, not just the next task.</li>
              </ul>
            </section>
            <section aria-labelledby="editorial-space">
              <h2 id="editorial-space">Make space for change</h2>
              <p>
                Leave some decisions reversible. Labels can change as a vocabulary emerges. A sketch
                can remain a sketch until someone needs a more precise view. The structure should
                help people find their work without demanding that they finish thinking first.
              </p>
              <p>
                This is not an argument for avoiding decisions. Write down the choices you make, the
                constraint behind each one, and the evidence that would cause you to reconsider. A
                small decision record makes change deliberate rather than accidental.
              </p>
            </section>
            <section aria-labelledby="editorial-practice">
              <h2 id="editorial-practice">Try it on your next project</h2>
              <p>
                Choose one real moment your project should improve. Describe it in a paragraph,
                sketch the smallest useful response, and invite someone to walk through it. Keep the
                questions they ask alongside the design.
              </p>
              <p>
                At the end of the week, return to that paragraph. If your understanding has changed,
                revise it. The point of a first version is not to prove the first idea right. It is
                to give the next idea something solid to stand on.
              </p>
            </section>
            <nav
              className="editorial-template__pagination"
              aria-label="Previous and next templates"
            >
              <a href="./template-preview.html?template=project&amp;format=html">
                <span className="template-muted">Previous template</span>
                <strong>Project showcase</strong>
              </a>
              <a href="./template-preview.html?template=documentation&amp;format=html">
                <span className="template-muted">Next template</span>
                <strong>Documentation portal</strong>
              </a>
            </nav>
          </article>
          <aside className="template-sidebar">
            <details className="template-panel editorial-template__metadata" open>
              <summary>About this note</summary>
              <dl>
                <dt>Collection</dt>
                <dd>Working in the open</dd>
                <dt>Written by</dt>
                <dd>Fieldwork editorial team</dd>
                <dt>Topics</dt>
                <dd>Prototyping, research, small teams</dd>
              </dl>
              <p className="template-muted">An original sample article for a fictional journal.</p>
              <a href="#editorial-practice">Jump to the exercise</a>
            </details>
          </aside>
        </div>
      </div>
    </TemplateFrame>
  );
}
