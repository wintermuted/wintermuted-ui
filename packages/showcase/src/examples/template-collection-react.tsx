import { createRoot } from "react-dom/client";
import { EditorialPage } from "./page-templates/EditorialPage";
import { ProjectPage } from "./page-templates/ProjectPage";
import { CollectionPage } from "./page-templates/CollectionPage";
import { DashboardPage } from "./page-templates/DashboardPage";
import { WorkbenchPage } from "./page-templates/WorkbenchPage";
import { MapExplorerPage } from "./page-templates/MapExplorerPage";
import { DocumentationPage } from "./page-templates/DocumentationPage";

const templates = {
  editorial: EditorialPage,
  project: ProjectPage,
  collection: CollectionPage,
  dashboard: DashboardPage,
  workbench: WorkbenchPage,
  "map-explorer": MapExplorerPage,
  documentation: DocumentationPage,
};

/**
 * Renders a React page template into an element.
 *
 * @param root - The element to render into. It becomes a new React root.
 * @param id - The template's identifier, such as `dashboard` or `map-explorer`.
 * @throws `Error` if `id` isn't a known template.
 */
export function mountReactTemplate(root: HTMLElement, id: string) {
  if (!Object.hasOwn(templates, id)) throw new Error(`Unknown React template: ${id}`);
  const Template = templates[id as keyof typeof templates];
  createRoot(root).render(<Template />);
}
