import { TemplateFrame } from "./TemplateFrame";

/**
 * Shows a project template for a fictional field notebook, with its overview, architecture and
 * roadmap.
 */
export function ProjectPage() {
  return (
    <TemplateFrame brand="Fieldwork studio">
      <div className="project-template">
        <header className="project-template__heading">
          <div className="project-template__identity" aria-hidden="true">
            T
          </div>
          <div>
            <h1>Tidepool</h1>
            <p>A field notebook for observations worth returning to.</p>
            <p className="template-muted">Fictional project · Interface concept · In progress</p>
          </div>
        </header>
        <nav className="project-template__sections" aria-label="Project sections">
          <a href="#project-overview">Overview</a>
          <a href="#project-architecture">Architecture</a>
          <a href="#project-roadmap">Roadmap</a>
        </nav>
        <div className="project-template__layout">
          <article className="template-stack" aria-label="Tidepool project details">
            <section id="project-overview" aria-labelledby="project-overview-heading">
              <h2 id="project-overview-heading">A little context goes a long way.</h2>
              <p className="template-prose">
                Tidepool is a sample project exploring how a small research team could connect field
                observations with the questions behind them. The concept keeps notes, places, and
                follow-up work together without turning a notebook into a reporting tool.
              </p>
              <figure className="project-template__figure">
                <svg
                  className="project-template__illustration"
                  viewBox="0 0 800 440"
                  role="img"
                  aria-labelledby="project-illustration-title project-illustration-description"
                >
                  <title id="project-illustration-title">Tidepool notebook concept</title>
                  <desc id="project-illustration-description">
                    An illustrated notebook interface with a list of three field observations and a
                    selected note about the north inlet. The note records low water, exposed roots,
                    and a question for the next visit.
                  </desc>
                  <rect
                    className="project-template__svg-base"
                    x="1"
                    y="1"
                    width="798"
                    height="438"
                    rx="12"
                  />
                  <path className="project-template__svg-rule" d="M1 62H799M250 62V439" />
                  <text x="28" y="39" className="project-template__svg-label">
                    Tidepool / Field notebook
                  </text>
                  <text x="28" y="106" className="project-template__svg-small">
                    OBSERVATIONS
                  </text>
                  <rect
                    className="project-template__svg-selected"
                    x="16"
                    y="126"
                    width="218"
                    height="76"
                    rx="6"
                  />
                  <text x="30" y="155" className="project-template__svg-label">
                    North inlet
                  </text>
                  <text x="30" y="181" className="project-template__svg-small">
                    Low tide · 09:20
                  </text>
                  <text x="30" y="242" className="project-template__svg-label">
                    Cedar footbridge
                  </text>
                  <text x="30" y="267" className="project-template__svg-small">
                    Path condition · 10:05
                  </text>
                  <text x="30" y="328" className="project-template__svg-label">
                    East meadow
                  </text>
                  <text x="30" y="353" className="project-template__svg-small">
                    Plant survey · 11:10
                  </text>
                  <text x="286" y="108" className="project-template__svg-small">
                    VISIT NOTES / NORTH INLET
                  </text>
                  <text x="286" y="153" className="project-template__svg-title">
                    The water leaves a trace.
                  </text>
                  <path
                    className="project-template__svg-water"
                    d="M286 196Q344 166 402 196T518 196T634 196T750 196V280H286Z"
                  />
                  <path
                    className="project-template__svg-shore"
                    d="M286 255Q365 220 442 252T596 251T750 245"
                  />
                  <text x="286" y="317" className="project-template__svg-label">
                    Noticed
                  </text>
                  <text x="286" y="345" className="project-template__svg-small">
                    Low water exposed roots along the bank.
                  </text>
                  <text x="286" y="387" className="project-template__svg-label">
                    Next visit: compare after rainfall.
                  </text>
                </svg>
                <figcaption>
                  Original interface illustration with synthetic field notes. This is a concept, not
                  a connected application.
                </figcaption>
              </figure>
              <h3>The working idea</h3>
              <p className="template-prose">
                Start with an observation, add its context, and leave one clear question for the
                next visit. A teammate should be able to understand a note without needing its
                author in the room.
              </p>
            </section>
            <section id="project-architecture" aria-labelledby="project-architecture-heading">
              <h2 id="project-architecture-heading">Architecture</h2>
              <p className="template-prose">
                The proposed model separates observations from interpretations. These boundaries
                describe the concept; this template does not connect to storage or a service.
              </p>
              <dl className="project-template__architecture">
                <div>
                  <dt>Notebook</dt>
                  <dd>A collection of visits and the questions that connect them.</dd>
                </div>
                <div>
                  <dt>Observation</dt>
                  <dd>A dated note with a place, evidence, and an optional follow-up question.</dd>
                </div>
                <div>
                  <dt>Review</dt>
                  <dd>A human-written summary linking back to the original observations.</dd>
                </div>
              </dl>
            </section>
            <section id="project-roadmap" aria-labelledby="project-roadmap-heading">
              <h2 id="project-roadmap-heading">Roadmap</h2>
              <p className="template-prose">
                An illustrative plan for testing the idea, not a release commitment.
              </p>
              <ol className="project-template__roadmap">
                <li>
                  <strong>Explore · Current</strong>
                  <p>Sketch the note-taking flow and collect questions from a small team.</p>
                </li>
                <li>
                  <strong>Prototype · Next</strong>
                  <p>Test adding a note, finding it later, and following up after another visit.</p>
                </li>
                <li>
                  <strong>Evaluate · Later</strong>
                  <p>Decide whether an offline draft and a portable export solve a real need.</p>
                </li>
              </ol>
            </section>
          </article>
          <aside className="template-sidebar template-stack">
            <section
              className="template-panel project-template__info"
              aria-labelledby="project-info-heading"
            >
              <h2 id="project-info-heading">Project information</h2>
              <dl>
                <dt>Made by</dt>
                <dd>Fieldwork studio</dd>
                <dt>Discipline</dt>
                <dd>Research tools</dd>
                <dt>Status</dt>
                <dd>Exploration</dd>
                <dt>Scope</dt>
                <dd>Notebook, observation, review</dd>
              </dl>
            </section>
            <nav className="project-template__links" aria-label="Project resources">
              <h2>Explore the concept</h2>
              <a href="#project-overview">View interface illustration</a>
              <a href="#project-architecture">Read the proposed model</a>
              <a href="#project-roadmap">See planned research</a>
            </nav>
            <p className="template-muted">
              Sample project and data. Replace these with your own work, links, and project status.
            </p>
          </aside>
        </div>
      </div>
    </TemplateFrame>
  );
}
