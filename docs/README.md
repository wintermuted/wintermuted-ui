# Documentation

Wintermuted UI separates visual styling from optional React behavior. Use the CSS theme in any application; add the React package when you need components, accessible interactions, or theme preference helpers.

## Start here

| Your goal | Read |
| --- | --- |
| Contribute changes with any coding agent | [Contributor guide](../AGENTS.md) |
| Integrate components through agent chat | [Agent usage and documentation](agent-usage.md) |
| Establish runtime prerequisites, tested environments, and failure recovery | [Supported platforms and integration requirements](supported-platforms.md) |
| Implement supplied designs with existing Wintermuted APIs | [Design-to-code skill setup and usage](agent-usage.md#design-to-code-skill) |
| Copy a complete CSS-only, React, or SSR application | [Minimal consumer starters](../starters/README.md) |
| Copy a web page / app template with explicit footer behavior | [Page shell and landing-page templates](page-templates.md) ([runnable section](https://wintermuted.github.io/wintermuted-ui/showcase/templates.html)) |
| Check integration code produced by agent chat | [Agent usability evaluation](agent-usability.md) |
| Upgrade an existing 0.x consumer | [Migrating to 1.0](migration-to-v1.md) |
| Upgrade a consumer from Node.js 22 | [Upgrading from Node.js 22](supported-platforms.md#upgrading-from-nodejs-22) |
| Diagnose removed imports, peers, and package combinations | [Consumer migration diagnostics](consumer-diagnostics.md) |
| Understand package ownership and dependency direction | [Architecture](architecture.md) |
| Understand why major choices were made or propose a new one | [Architecture decision records](adr/README.md) |
| Review consumer import growth and intentional budget updates | [Package size budgets](package-sizes.md) |
| Review declaration, CSS export and token changes before release | [Public API change reports](api-reports.md) |
| Evaluate shared-component migrations across consumer projects | [Component consolidation plan](component-consolidation-plan.md) |
| Extend tokens, CSS layers, or component styles | [Theme architecture](../packages/ui-theme/docs/architecture.md) |
| Extend React behavior, declarations, or theme synchronization | [React architecture](../packages/ui-react/docs/architecture.md) |
| Prepare, publish, or recover a package release | [Release runbook](releases.md) |
| Import CSS, tokens, or individual stylesheets | [Theme package](../packages/ui-theme/README.md) |
| Customize imports, tokens, instances, states, density, and appearance | [Practical customization guide](customization.md) |
| Compose responsive layouts and distinguish component thresholds from application decisions | [Layout and responsive composition](../packages/showcase/src/pages/layouts/docs/layout.html#responsive-composition) ([runnable guide](https://wintermuted.github.io/wintermuted-ui/showcase/layout.html#responsive-composition)) |
| Use React components, searchable selects, or SSR theme helpers | [React package](../packages/ui-react/README.md) |
| Choose optional icons, highlighting or diagrams and their dependency mode | [Runtime package selection](agent-usage.md#optional-icons-code-and-diagrams) |
| Install packages and choose external or bundled integration modes | [Package usage](repository-guide.md#package-usage) |
| Set up the monorepo, showcase, Storybook and Copilot app | [Repository setup](repository-guide.md#setup) |
| Run focused behavior checks or inspect Nx tasks | [Tasks and validation](repository-guide.md#nx-tasks) |
| Read what's checked, known barriers and how to report one | [Accessibility statement](accessibility.md) |
| Understand the accessibility layers, their policy and the badge | [Accessibility](repository-guide.md#accessibility) |
| Understand static JSX accessibility scope and exceptions | [Static accessibility](repository-guide.md#static-accessibility) |
| Link the theme into a local consumer | [Local consumer linking](repository-guide.md#local-consumer-linking) |
| Understand production, preview and cleanup deployments | [Pages deployments](repository-guide.md#pages-deployments) |
| Interpret npm size, unit coverage and dependency metrics | [Package metrics](repository-guide.md#package-metrics) |
| Explore the visual components | [Interactive showcase](https://wintermuted.github.io/wintermuted-ui/showcase/) |

## Package selection

| Consumer | Packages | Responsibility |
| --- | --- | --- |
| Plain HTML, server-rendered pages, or a non-React framework | `@wintermuted/ui-theme` | Load CSS and use theme tokens/classes. |
| React application | `@wintermuted/ui-react`, `@wintermuted/ui-theme`, React and React DOM | Load CSS explicitly; import behavior from `ui-react`. |
| React searchable-select consumer | `@wintermuted/ui-react-select`, `@wintermuted/ui-theme`, React, React DOM, and `react-select` | Import `MultiSelect` from `ui-react-select`; core ui-react is not required. |
| Lucide icons in any framework | [`@wintermuted/ui-lucide`](../packages/ui-lucide/README.md), theme, and `lucide` | Supply an icon registry and enhance an explicit root; standalone bundles include the catalog. |
| Syntax highlighting in any framework | [`@wintermuted/ui-prism`](../packages/ui-prism/README.md), theme, and `prismjs` | Initialize local grammars and load scoped syntax CSS explicitly. |
| Mermaid diagrams in any framework | [`@wintermuted/ui-mermaid`](../packages/ui-mermaid/README.md), theme, and `mermaid` | Render explicitly with strict security; applications own theme rerenders. |
| React-owned icons | [`@wintermuted/ui-react-lucide`](../packages/ui-react-lucide/README.md) | Render `LucideIcon`; choose external Lucide or the vendor-inclusive `/bundled` entry. |
| React-owned code blocks | [`@wintermuted/ui-react-prism`](../packages/ui-react-prism/README.md), theme CSS | Render `PrismCodeBlock`; load syntax CSS explicitly and choose external or bundled Prism. |
| React-owned diagrams | [`@wintermuted/ui-react-mermaid`](../packages/ui-react-mermaid/README.md) | Render `MermaidDiagram`; provide an accessible label and resolved light/dark appearance. |

The three runtime adapters also provide vendor-inclusive classic scripts for
plain HTML. They do not require React or add vendors to core packages. Check
their guides for delivery details and verify publication before installation.
The three React wrappers instead offer default ESM with external peers and
vendor-inclusive `/bundled` ESM, always keeping React external. External peers
can still be bundled by your application. These six new runtime packages are
not yet published; the source examples describe intended use after publication.
See the [selection and delivery guidance](agent-usage.md#optional-icons-code-and-diagrams).

The React package depends on the theme, never the reverse. Theme 1.0 removes the old React subpaths rather than retaining forwarding shims; existing consumers must follow the migration guide.

## Documentation boundaries

The root README is a concise package overview, quick start and documentation
index. The [repository guide](repository-guide.md) owns detailed setup,
integration, validation, linking and deployment instructions.

The root `AGENTS.md` is the portable contributor entry point. Package-local `AGENTS.md` files ship with the public packages as consumer integration references; they do not replace repository contributor guidance. The package READMEs describe public APIs. The central architecture guide explains workspace relationships; nested package architecture guides explain implementation and contribution boundaries. The release runbook describes the checked-in automation and its failure modes. The migration guide describes the intentional 1.0 break and consumer upgrade sequence.

The [ADRs](adr/README.md) preserve decision context, alternatives, consequences,
and evidence. They explain why boundaries exist without replacing current
architecture guides, public contracts, or operational instructions.

The `docs` directory is rendered on GitHub, not built into the HTML showcase. The showcase links to the migration guide; production and PR preview deployments remain separate from npm publication. Documentation describes the changes in this branch, not proof that those versions have already been published.
