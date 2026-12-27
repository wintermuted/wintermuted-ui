import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { posix, resolve } from "node:path";

export function themeStylesheets(root, theme) {
  const graph = new Map();
  function visit(path, ancestors = new Set()) {
    assert.ok(!ancestors.has(path), `Circular stylesheet import: ${path}`);
    if (graph.has(path)) return;
    assert.equal(
      theme.exports[`./${path}`],
      `./${path}`,
      `Unexported catalog stylesheet or mismatched target: ${path}`,
    );
    const source = readFileSync(
      resolve(root, "packages/ui-theme", ...path.split("/")),
      "utf8",
    ).replace(/\/\*[\s\S]*?\*\//g, "");
    const rules = [...source.matchAll(/@import\b([^;]*);/g)];
    assert.equal(
      rules.length,
      [...source.matchAll(/@import\b/g)].length,
      `Unterminated stylesheet import: ${path}`,
    );
    const imports = rules.map((rule) => {
      const [, value] = rule;
      assert.equal(
        source
          .slice(0, rule.index)
          .replace(/@import\b[^;]*;/g, "")
          .trim(),
        "",
        `Stylesheet import must precede style rules: ${path}`,
      );
      const target = value
        .trim()
        .match(/^(?:url\(\s*(?:"([^"]+)"|'([^']+)')\s*\)|"([^"]+)"|'([^']+)')$/);
      assert.ok(target, `Unsupported stylesheet import: ${path}: ${value.trim()}`);
      const relative = target.slice(1).find(Boolean);
      assert.ok(
        !/^(?:[a-z][a-z\d+.-]*:|\/|\\)/i.test(relative),
        `Nonlocal stylesheet import: ${path}: ${relative}`,
      );
      const imported = posix.normalize(posix.join(posix.dirname(path), relative));
      assert.ok(
        !imported.startsWith("../") && imported.endsWith(".css"),
        `Invalid stylesheet import: ${path}: ${relative}`,
      );
      return imported;
    });
    for (const imported of imports) visit(imported, new Set([...ancestors, path]));
    graph.set(path, imports);
  }
  visit("index.css");
  assert.deepEqual(
    graph.get("index.css"),
    ["styles/tokens.css", "styles/base.css", "styles/components.css"],
    "Theme foundation import contract changed",
  );
  const registered = graph.get("styles/components.css");
  assert.ok(registered?.length, "Missing aggregate component stylesheets");
  for (const path of Object.keys(theme.exports).filter((path) =>
    path.startsWith("./styles/components/"),
  )) {
    assert.ok(registered.includes(path.slice(2)), `Missing aggregate stylesheet: ${path.slice(2)}`);
  }
  const publicPath = (path) => `${theme.name}/${path}`;
  return {
    aggregate: publicPath("index.css"),
    tokens: publicPath("styles/tokens.css"),
    base: publicPath("styles/base.css"),
    stylesheets: [...graph].map(([path, imports]) => ({
      importPath: publicPath(path),
      imports: imports.map(publicPath),
    })),
  };
}

export function stylesheetImports(css, requested, { includeBase = false } = {}) {
  const graph = new Map(css.stylesheets.map((sheet) => [sheet.importPath, sheet.imports]));
  const selected = new Set(requested);
  const dependencies = new Set();
  function visit(path, ancestors = new Set()) {
    assert.ok(!ancestors.has(path), `Circular stylesheet import: ${path}`);
    assert.ok(graph.has(path), `Unknown catalog stylesheet: ${path}`);
    if (dependencies.has(path)) return;
    for (const imported of graph.get(path)) visit(imported, new Set([...ancestors, path]));
    dependencies.add(path);
  }
  for (const path of selected) visit(path);
  if (selected.size || includeBase) visit(css.tokens);
  if (includeBase) visit(css.base);
  // Retain canonical cascade order, but let owning sheets load their own @imports.
  const ordered = css.stylesheets
    .map((sheet) => sheet.importPath)
    .filter((path) => dependencies.has(path));
  const loadedBySheets = new Set(ordered.flatMap((path) => graph.get(path)));
  const imports = ordered.filter((path) => !loadedBySheets.has(path));
  return {
    imports,
    resolvedStylesheets: ordered,
    includesBase: dependencies.has(css.base),
    snippet: imports.map((path) => `import "${path}";`).join("\n"),
  };
}

export function catalogCssImports(catalog, names, options) {
  const components = new Map(catalog.components.map((entry) => [entry.name, entry]));
  const requested = names.flatMap((name) => {
    assert.ok(components.has(name), `Unknown catalog component: ${name}`);
    return components.get(name).css.modular;
  });
  return stylesheetImports(catalog.css, requested, options);
}

export function cssImportsMarkdown(catalog) {
  const examples = [
    ["Labeled input and submit action", ["FieldGroup", "Input", "Button"]],
    [
      "Card slots with loading feedback",
      ["Card", "CardHeader", "CardBody", "CardFooter", "LoadStatus", "Spinner"],
    ],
    [
      "Responsive filters with standalone MultiSelect",
      ["FilterPanel", "FieldGroup", "MultiSelect"],
    ],
  ];
  return `# Modular CSS imports

React components do not inject CSS. The simpler safe alternative is to load the complete theme once:

\`\`\`js
import "${catalog.css.aggregate}";
\`\`\`

The aggregate includes tokens, document defaults, and all component styles. Do not combine it with modular imports.

For selected components, copy the generated snippet in their [catalog entry](./component-catalog.md) or component guide. [Structured JSON](./component-catalog.json) exposes \`css.importPlan.imports\`, the copyable \`snippet\`, and \`resolvedStylesheets\` (including transitive CSS @imports). Existing \`modular\` and \`transitive\` fields remain available. These plans come from curated component ownership and the validated public theme export/import graph, not a separate dependency list.

Tokens are included for every styled component. Base CSS is deliberately omitted: it changes document/native-element defaults, and applications must provide any omitted defaults. To opt in, place this import immediately after tokens, before component sheets:

\`\`\`js
import "${catalog.css.base}";
\`\`\`

ThemeProvider has no own CSS; styled descendants still need theirs. Plans cover library-owned controls, not arbitrary caller-supplied children, custom close actions, icons, or application classes. Select the components actually used in those slots too. No CSS-only API or class dependencies are inferred from component names.

## Combining components

Do not concatenate snippets blindly. Union the selected components' \`css.modular\` paths, add tokens (and optionally base), follow the top-level \`css.stylesheets[].imports\` graph, then retain graph order and omit explicit imports already loaded by another selected sheet. The graph is dependency-first in the theme's canonical aggregate order. Each generated plan lists every resolved sheet once; CSS @imports load their dependencies without extra explicit imports.

The following compositions are generated by the same resolver. They cover only the named components; add other rendered controls to your selection.

${examples
  .map(
    ([title, names]) => `### ${title}

Components: ${names.map((name) => `[${name}](./components/${name}.md)`).join(", ")}.

\`\`\`js
${catalogCssImports(catalog, names).snippet}
\`\`\`
`,
  )
  .join("\n")}`;
}
