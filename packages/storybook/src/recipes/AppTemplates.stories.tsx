import type { Meta, StoryObj } from "@storybook/react-vite";
import { EditorialPage } from "../../../showcase/src/examples/page-templates/EditorialPage";
import { ProjectPage } from "../../../showcase/src/examples/page-templates/ProjectPage";
import { CollectionPage } from "../../../showcase/src/examples/page-templates/CollectionPage";
import { DashboardPage } from "../../../showcase/src/examples/page-templates/DashboardPage";
import { WorkbenchPage } from "../../../showcase/src/examples/page-templates/WorkbenchPage";
import { MapExplorerPage } from "../../../showcase/src/examples/page-templates/MapExplorerPage";
import { DocumentationPage } from "../../../showcase/src/examples/page-templates/DocumentationPage";
import "../../../showcase/src/examples/page-templates/template-base.css";
import "../../../showcase/src/examples/page-templates/editorial.css";
import "../../../showcase/src/examples/page-templates/project.css";
import "../../../showcase/src/examples/page-templates/collection.css";
import "../../../showcase/src/examples/page-templates/dashboard.css";
import "../../../showcase/src/examples/page-templates/workbench.css";
import "../../../showcase/src/examples/page-templates/map-explorer.css";
import "../../../showcase/src/examples/page-templates/documentation.css";

const meta = {
  title: "Templates/Page and app layouts",
  id: "templates-page-and-app-layouts",
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Application-owned templates shared with the showcase. Each has matching HTML, complete sources and standalone previews in the template gallery. Local interactions reset on reload; map artwork is illustrative and the workbench is not a simulation.",
      },
      story: { inline: false, height: "800px" },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const EditorialArticle: Story = { render: () => <EditorialPage /> };
export const ProjectShowcase: Story = { render: () => <ProjectPage /> };
export const SearchableCollection: Story = { render: () => <CollectionPage /> };
export const OverviewDashboard: Story = { render: () => <DashboardPage /> };
export const InteractiveWorkbench: Story = { render: () => <WorkbenchPage /> };
export const MapAndResultsExplorer: Story = { render: () => <MapExplorerPage /> };
export const DocumentationPortal: Story = { render: () => <DocumentationPage /> };
