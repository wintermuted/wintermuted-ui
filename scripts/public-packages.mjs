export const runtimeProjects = ["ui-lucide", "ui-prism", "ui-mermaid"];
export const publicProjects = ["ui-theme", "ui-react", "ui-react-select", ...runtimeProjects];
export const releaseProjects = [...publicProjects, "showcase"];
export const packageRoots = Object.fromEntries(publicProjects.map(project =>
  [project, `${project === "ui-theme" ? "packages" : "dist/packages"}/${project}`]));
export const publicTagPattern = new RegExp(`^(${publicProjects.join("|")})@(\\d+\\.\\d+\\.\\d+)$`);
