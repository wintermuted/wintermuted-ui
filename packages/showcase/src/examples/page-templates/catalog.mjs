export const pageTemplates = [
  { id: "editorial", component: "EditorialPage", name: "Editorial article", purpose: "Blog posts, essays, and long-form guides.", origin: "Blog article layout", behaviors: [] },
  { id: "project", component: "ProjectPage", name: "Project showcase", purpose: "Portfolio entries and product or project detail pages.", origin: "Blog project detail layout", behaviors: [] },
  { id: "collection", component: "CollectionPage", name: "Searchable collection", purpose: "Catalogs, inventories, and searchable resource libraries.", origin: "Game of Life Explore and Inventory", behaviors: ["collection"] },
  { id: "dashboard", component: "DashboardPage", name: "Overview dashboard", purpose: "App homepages with summaries and items needing attention.", origin: "Inventory kitchen overview", behaviors: ["dashboard"] },
  { id: "workbench", component: "WorkbenchPage", name: "Interactive workbench", purpose: "Editors, simulation tools, and canvas-based workspaces.", origin: "Game of Life playground", behaviors: ["workbench"] },
  { id: "map-explorer", component: "MapExplorerPage", name: "Map and results explorer", purpose: "Location-based discovery with a map and selected-place details.", origin: "Overworld Nearby", behaviors: ["map-explorer"] },
  { id: "documentation", component: "DocumentationPage", name: "Documentation portal", purpose: "Technical documentation, help centers, and knowledge bases.", origin: "Wintermuted documentation shell", behaviors: [] },
];
