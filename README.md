# Wintermuted UI

[![CI](https://github.com/wintermuted/wintermuted-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/ci.yml?query=branch%3Amain)
[![WCAG 2.2 AA checks](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted.github.io%2Fwintermuted-ui%2Fbadges%2Faccessibility.json)](docs/accessibility.md)
[![Manual accessibility check: not yet](https://img.shields.io/badge/manual_check-not_yet-6e7781)](docs/accessibility.md)

A framework-independent CSS theme with optional React components, icons,
syntax highlighting and diagrams. Built as an Nx monorepo with npm workspaces.

[Live showcase](https://wintermuted.github.io/wintermuted-ui/showcase/) ·
[Storybook](https://wintermuted.github.io/wintermuted-ui/storybook/) ·
[Theme playground](https://wintermuted.github.io/wintermuted-ui/showcase/theme-playground.html)

## Quick start

```sh
npm install @wintermuted/ui-theme
```

```js
import "@wintermuted/ui-theme";
```

For React, SSR, optional integrations and required peers, use the
[package selection guide](docs/README.md#package-selection) and
[minimal consumer starters](starters/README.md).

## Packages

Names link to npm and use the `@wintermuted/` scope. Size is the latest npm
release's unpacked size; dependency counts are direct dependencies + peers from
source manifests. Unpublished size badges are unavailable; **Not measured**
means coverage is not instrumented, not that tests are absent.
See [metric definitions and limitations](docs/repository-guide.md#package-metrics).

| Package (npm)                                                                   | Unpacked size                                                                                                                | Unit line coverage                                                                                                                                                                                                                                                                       | Dependencies | Purpose                        |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------ |
| [ui-theme](https://www.npmjs.com/package/@wintermuted/ui-theme)                 | ![ui-theme unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-theme?label=unpacked)                 | N/A (CSS)                                                                                                                                                                                                                                                                                | 0            | CSS theme                      |
| [ui-react](https://www.npmjs.com/package/@wintermuted/ui-react)                 | ![ui-react unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-react?label=unpacked)                 | [![ui-react unit line coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted.github.io%2Fwintermuted-ui%2Fcoverage%2Fui-react-lines.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/deploy-showcase-pages.yml?query=branch%3Amain)               | 1 + 2 peers  | React components               |
| [ui-react-select](https://www.npmjs.com/package/@wintermuted/ui-react-select)   | ![ui-react-select unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-react-select?label=unpacked)   | [![ui-react-select unit line coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted.github.io%2Fwintermuted-ui%2Fcoverage%2Fui-react-select-lines.json)](https://github.com/wintermuted/wintermuted-ui/actions/workflows/deploy-showcase-pages.yml?query=branch%3Amain) | 1 + 3 peers  | react-select adapter           |
| [ui-lucide](https://www.npmjs.com/package/@wintermuted/ui-lucide)               | ![ui-lucide unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-lucide?label=unpacked)               | Not measured                                                                                                                                                                                                                                                                             | 1 + 1 peer   | Framework-neutral icons        |
| [ui-prism](https://www.npmjs.com/package/@wintermuted/ui-prism)                 | ![ui-prism unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-prism?label=unpacked)                 | Not measured                                                                                                                                                                                                                                                                             | 2 + 1 peer   | Framework-neutral highlighting |
| [ui-mermaid](https://www.npmjs.com/package/@wintermuted/ui-mermaid)             | ![ui-mermaid unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-mermaid?label=unpacked)             | Not measured                                                                                                                                                                                                                                                                             | 2 + 1 peer   | Framework-neutral diagrams     |
| [ui-react-lucide](https://www.npmjs.com/package/@wintermuted/ui-react-lucide)   | ![ui-react-lucide unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-react-lucide?label=unpacked)   | Not measured                                                                                                                                                                                                                                                                             | 0 + 2 peers  | React icons                    |
| [ui-react-prism](https://www.npmjs.com/package/@wintermuted/ui-react-prism)     | ![ui-react-prism unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-react-prism?label=unpacked)     | Not measured                                                                                                                                                                                                                                                                             | 0 + 2 peers  | React highlighting             |
| [ui-react-mermaid](https://www.npmjs.com/package/@wintermuted/ui-react-mermaid) | ![ui-react-mermaid unpacked size](https://img.shields.io/npm/unpacked-size/%40wintermuted%2Fui-react-mermaid?label=unpacked) | Not measured                                                                                                                                                                                                                                                                             | 0 + 2 peers  | React diagrams                 |

## Documentation index

| Topic                                                 | Guide                                                                                                                                                                                                                      |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Package selection and all guides                      | [Documentation index](docs/README.md)                                                                                                                                                                                      |
| Installation, integration modes and local consumption | [Package usage](docs/repository-guide.md#package-usage)                                                                                                                                                                    |
| Supported environments, peers and troubleshooting     | [Platform requirements](docs/supported-platforms.md)                                                                                                                                                                       |
| Tokens, styling and responsive composition            | [Customization](docs/customization.md) · [Layout guide](https://wintermuted.github.io/wintermuted-ui/showcase/layout.html#responsive-composition)                                                                          |
| Application patterns and examples                     | [Recipes](docs/recipes.md)                                                                                                                                                                                                 |
| Agent integration and supplied designs                | [Agent usage](docs/agent-usage.md) · [Design-to-code skill](docs/agent-usage.md#design-to-code-skill) · [Agent-readable index](https://wintermuted.github.io/wintermuted-ui/showcase/llms.txt)                             |
| Consumer upgrades                                     | [Migration guide](docs/migration-to-v1.md) · [Diagnostics](docs/consumer-diagnostics.md)                                                                                                                                   |
| Contribution and source ownership                     | [Contributor guide](AGENTS.md) · [Architecture](docs/architecture.md) · [ADRs](docs/adr/README.md)                                                                                                                         |
| Local development, checks and linking                 | [Repository guide](docs/repository-guide.md#setup)                                                                                                                                                                         |
| Accessibility validation                              | [Accessibility statement](docs/accessibility.md) · [Static accessibility](docs/repository-guide.md#static-accessibility) · [Storybook checks](packages/storybook/README.md#automated-interaction-and-accessibility-checks) |
| Size budgets and public API reports                   | [Import costs](docs/package-sizes.md) · [API reports](docs/api-reports.md)                                                                                                                                                 |
| Documentation deployment and releases                 | [Documentation deployments](docs/repository-guide.md#documentation-deployments) · [Release runbook](docs/releases.md)                                                                                                      |

## Accessibility

Wintermuted UI aims to meet WCAG 2.2 Level AA; the [accessibility statement](docs/accessibility.md) says what's checked, what doesn't work yet and how to report a barrier.

## Setup

Contributors: read [AGENTS.md](AGENTS.md) first. Use the Node.js line in
[`.nvmrc`](.nvmrc) (26) and npm 10+. The published packages support Node.js 24
and later.

```sh
npm ci
npm run showcase:serve
```

Open `http://localhost:4174/showcase/`. For Storybook, Copilot app setup, local
linking and validation commands, see the [repository guide](docs/repository-guide.md).
