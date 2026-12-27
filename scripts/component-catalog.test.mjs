import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { parse } from "@babel/parser";
import { JSDOM } from "jsdom";
import { loadCsf } from "storybook/internal/csf-tools";
import { agentDocumentation } from "../packages/showcase/src/templates/agent-docs.mjs";
import { catalogCssImports } from "../packages/showcase/src/templates/css-imports.mjs";
import { documentationIdentity } from "../packages/showcase/src/templates/documentation-identity.mjs";
import {
  expandComponentReferences,
  referenceGuideLinks,
  referenceHtml,
  referenceMarkdown,
  replaceReferenceHtml,
} from "../packages/showcase/src/templates/component-reference.mjs";
import { referenceGuidance } from "../packages/showcase/src/templates/component-catalog-data.mjs";
import { renderPage } from "../packages/showcase/src/templates/layout.mjs";
import { site } from "../packages/showcase/src/site.config.mjs";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const catalog = (root) =>
  JSON.parse(
    agentDocumentation(root, root ? documentationIdentity(repositoryRoot) : undefined).get(
      "agent-docs/component-catalog.json",
    ),
  );
const component = (data, name) => data.components.find((entry) => entry.name === name);
const required = (data, name) => component(data, name).props.required.map((prop) => prop.name);

function fixture(t) {
  const root = mkdtempSync(resolve(tmpdir(), "wintermuted-catalog-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of [
    "docs/agent-usage.md",
    "docs/supported-platforms.md",
    "docs/migration-to-v1.md",
    "docs/recipes.md",
    "docs/customization.md",
    "docs/page-templates.md",
    "packages/showcase/src/examples/page-templates",
    "packages/showcase/src/examples/customization",
    "packages/showcase/src/examples/recipes",
    "packages/showcase/src/examples/reference",
    "packages/ui-react/src",
    "packages/ui-react/package.json",
    "packages/ui-react/README.md",
    "packages/ui-react-select/src",
    "packages/ui-react-select/package.json",
    "packages/ui-react-select/README.md",
    "packages/ui-lucide/README.md",
    "packages/ui-prism/README.md",
    "packages/ui-mermaid/README.md",
    "packages/ui-react-lucide/README.md",
    "packages/ui-react-prism/README.md",
    "packages/ui-react-mermaid/README.md",
    "packages/ui-theme/styles",
    "packages/ui-theme/index.css",
    "packages/ui-theme/package.json",
    "packages/ui-theme/README.md",
    "packages/storybook/src/stories",
  ]) {
    const target = resolve(root, path);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(resolve(repositoryRoot, path), target, { recursive: true });
  }
  return root;
}

function change(root, path, before, after) {
  const target = resolve(root, path);
  const original = readFileSync(target, "utf8").replace(/\r\n/g, "\n");
  assert.ok(original.includes(before), `Missing fixture text: ${before}`);
  writeFileSync(target, original.replace(before, after));
}

test("catalog distinguishes package boundaries, required props, stylesheet dependencies, and selection alternatives", () => {
  const data = catalog();
  assert.deepEqual(required(data, "ActionDisclosure"), ["title", "children"]);
  assert.deepEqual(required(data, "Accordion"), ["title"]);
  assert.deepEqual(required(data, "RefreshAction"), ["loading", "error", "onRefresh", "labels"]);
  assert.deepEqual(required(data, "FieldGroup"), ["label", "children"]);
  assert.deepEqual(required(data, "PreviewImage"), ["src", "alt", "fallbackLabel", "fallback"]);
  assert.deepEqual(required(data, "Pagination"), [
    "currentPage",
    "totalPages",
    "onPageChange",
    "label",
    "previousLabel",
    "nextLabel",
    "pageLabel",
  ]);
  assert.deepEqual(required(data, "Select"), []);
  assert.match(component(data, "Select").props.note, /chosen element\/component/);
  assert.equal(component(data, "Select").importPath, "@wintermuted/ui-react");
  assert.equal(component(data, "Select").peers["react-select"], undefined);
  const multi = component(data, "MultiSelect");
  assert.equal(multi.importPath, "@wintermuted/ui-react-select");
  assert.ok(multi.peers["react-select"]);
  assert.deepEqual(multi.props.inherited, ["react-select Props<Option, IsMulti, Group>"]);
  assert.match(multi.props.note, /not inferred here/);
  for (const [name, sheets] of [
    ["NumberStepper", ["number-stepper", "button", "tooltip"]],
    ["FilterPanel", ["filter-panel", "view-header", "button"]],
    ["ActionDisclosure", ["action-disclosure", "button"]],
    ["LoadStatus", ["load-status", "button"]],
    ["ThemeSelect", ["field"]],
    ["Pagination", ["pagination"]],
  ]) {
    assert.deepEqual(component(data, name).css.modular, [
      "@wintermuted/ui-theme/styles/tokens.css",
      ...sheets.map((sheet) => `@wintermuted/ui-theme/styles/components/${sheet}.css`),
    ]);
  }
  assert.deepEqual(component(data, "ThemeProvider").css.modular, []);
  assert.deepEqual(component(data, "LoadStatus").css.transitive, [
    "@wintermuted/ui-theme/styles/components/spinner.css",
  ]);
  assert.ok(component(data, "Select").alternatives.includes("MultiSelect"));
  assert.ok(component(data, "Accordion").alternatives.includes("ActionDisclosure"));
});

test("story links match the official CSF index and retain the deployment at production and preview depths", () => {
  const data = catalog();
  const indexed = new Map();
  for (const entry of data.components) {
    const source = entry.stories.source.split(`/blob/${data.documentation.sourceRevision}/`)[1];
    if (!indexed.has(source)) {
      const csf = loadCsf(readFileSync(resolve(repositoryRoot, source), "utf8"), {
        makeTitle: (title) => title,
      }).parse();
      indexed.set(source, new Set(csf.stories.map((story) => story.id)));
    }
    for (const story of entry.stories.examples) {
      for (const prefix of ["/repo/", "/repo/previews/pr-7/"]) {
        const url = new URL(
          story.url,
          `https://example.test${prefix}showcase/agent-docs/component-catalog.json`,
        );
        assert.equal(url.pathname, `${prefix}storybook/`);
        assert.ok(
          indexed.get(source).has(url.searchParams.get("path").replace("/story/", "")),
          `${entry.name}: ${story.url}`,
        );
      }
    }
  }
  assert.equal(component(data, "CardTitle").stories.source, component(data, "Card").stories.source);
  assert.equal(
    component(data, "ListItem").stories.source,
    component(data, "ListGroup").stories.source,
  );
});

test("catalog showcase destinations use registered runnable pages and existing anchors", () => {
  for (const entry of catalog().components) {
    const url = new URL(
      entry.showcase.url,
      "https://example.test/repo/showcase/agent-docs/component-catalog.json",
    );
    const page = site.pages.find((page) => `/repo/showcase/${page.file}` === url.pathname);
    assert.ok(page, `${entry.name}: ${entry.showcase.url}`);
    assert.ok(entry.showcase.name);
    if (url.hash) {
      const source = readFileSync(
        resolve(repositoryRoot, "packages/showcase/src/pages", page.source),
        "utf8",
      );
      const react =
        page.file === "react.html"
          ? readFileSync(resolve(repositoryRoot, "packages/showcase/src/examples/react.js"), "utf8")
          : "";
      assert.ok(
        source.includes(`id="${url.hash.slice(1)}"`) ||
          react.includes(`id: "${url.hash.slice(1)}"`),
        `${entry.name}: ${url.hash}`,
      );
    }
  }
});

test("generated modular snippets cover every component with exported closure and optional document defaults", () => {
  const data = catalog();
  const theme = JSON.parse(
    readFileSync(resolve(repositoryRoot, "packages/ui-theme/package.json"), "utf8"),
  );
  for (const entry of data.components) {
    const plan = entry.css.importPlan;
    assert.deepEqual(plan, catalogCssImports(data, [entry.name]));
    assert.equal(plan.snippet, plan.imports.map((path) => `import "${path}";`).join("\n"));
    assert.equal(new Set(plan.resolvedStylesheets).size, plan.resolvedStylesheets.length);
    assert.equal(plan.includesBase, false);
    assert.ok(!plan.imports.includes(data.css.base));
    const loaded = new Set();
    function load(path) {
      if (loaded.has(path)) return;
      loaded.add(path);
      const relative = path.slice("@wintermuted/ui-theme/".length);
      const source = readFileSync(resolve(repositoryRoot, "packages/ui-theme", relative), "utf8");
      for (const [, target] of source.matchAll(/@import url\("([^"]+)"\);/g)) {
        const dependency = new URL(target, `https://css.test/${relative}`).pathname.slice(1);
        load(`@wintermuted/ui-theme/${dependency}`);
      }
    }
    plan.imports.forEach(load);
    assert.deepEqual([...loaded].sort(), [...plan.resolvedStylesheets].sort(), entry.name);
    for (const path of entry.css.modular) assert.ok(loaded.has(path), `${entry.name}: ${path}`);
    for (const path of plan.resolvedStylesheets) {
      const relative = path.slice("@wintermuted/ui-theme/".length);
      assert.equal(theme.exports[`./${relative}`], `./${relative}`);
      assert.ok(readFileSync(resolve(repositoryRoot, "packages/ui-theme", relative), "utf8"));
    }
    if (entry.name === "ThemeProvider") assert.deepEqual(plan.imports, []);
    else assert.equal(plan.imports[0], data.css.tokens);
  }
  assert.deepEqual(component(data, "MultiSelect").css.importPlan.imports, [
    data.css.tokens,
    "@wintermuted/ui-theme/styles/components/search-select.css",
  ]);
  const base = catalogCssImports(data, ["Button"], { includeBase: true });
  assert.equal(base.includesBase, true);
  assert.deepEqual(base.imports, [
    data.css.tokens,
    data.css.base,
    "@wintermuted/ui-theme/styles/components/button.css",
  ]);
  assert.deepEqual(catalogCssImports(data, []).imports, []);
  assert.deepEqual(catalogCssImports(data, [], { includeBase: true }).imports, [
    data.css.tokens,
    data.css.base,
  ]);
  assert.throws(() => catalogCssImports(data, ["Unknown"]), /Unknown catalog component: Unknown/);
});

test("composed controls and compound slots deduplicate imports in canonical order, including CSS-owned dependencies", () => {
  const data = catalog();
  const names = ["CardFooter", "LoadStatus", "Spinner", "Button", "Card", "CardBody", "LoadStatus"];
  const plan = catalogCssImports(data, names);
  assert.deepEqual(plan, catalogCssImports(data, [...names].reverse()));
  assert.deepEqual(plan.imports, [
    data.css.tokens,
    "@wintermuted/ui-theme/styles/components/card.css",
    "@wintermuted/ui-theme/styles/components/button.css",
    "@wintermuted/ui-theme/styles/components/load-status.css",
  ]);
  assert.ok(
    plan.resolvedStylesheets.includes("@wintermuted/ui-theme/styles/components/spinner.css"),
  );
  const controls = catalogCssImports(data, [
    "NumberStepper",
    "FilterPanel",
    "FieldGroup",
    "MultiSelect",
  ]);
  for (const sheet of [
    "button",
    "tooltip",
    "view-header",
    "field",
    "search-select",
    "number-stepper",
    "filter-panel",
  ]) {
    assert.ok(
      controls.resolvedStylesheets.includes(`@wintermuted/ui-theme/styles/components/${sheet}.css`),
    );
  }
});

test("new nested imports update snippets and closure without another dependency list", (t) => {
  const root = fixture(t);
  change(
    root,
    "packages/ui-theme/styles/components/load-status.css",
    '@import url("./spinner.css");',
    "@import \"./spinner.css\";\n@import url('./tooltip.css');",
  );
  change(
    root,
    "packages/ui-theme/styles/components/tooltip.css",
    ".wm-tooltip-anchor {",
    '@import url("./button.css");\n.wm-tooltip-anchor {',
  );
  const data = catalog(root);
  const plan = catalogCssImports(data, ["LoadStatus", "Tooltip", "Button", "Spinner"]);
  assert.deepEqual(plan.imports, [
    data.css.tokens,
    "@wintermuted/ui-theme/styles/components/load-status.css",
  ]);
  for (const sheet of ["button", "tooltip", "spinner", "load-status"]) {
    assert.ok(
      plan.resolvedStylesheets.includes(`@wintermuted/ui-theme/styles/components/${sheet}.css`),
    );
  }
  assert.equal(new Set(plan.resolvedStylesheets).size, plan.resolvedStylesheets.length);
});

test("invalid stylesheet graphs fail generation rather than emit incomplete imports", (t) => {
  const root = fixture(t);
  const cases = [
    [
      "packages/ui-theme/package.json",
      '"./styles/base.css": "./styles/base.css",',
      "",
      /Unexported catalog stylesheet/,
    ],
    [
      "packages/ui-theme/package.json",
      '"./styles/components/button.css": "./styles/components/button.css"',
      '"./styles/components/button.css": "./styles/components/badge.css"',
      /mismatched target: styles\/components\/button.css/,
    ],
    [
      "packages/ui-theme/styles/components.css",
      '@import url("./components/button.css");',
      "",
      /Missing aggregate stylesheet: styles\/components\/button.css/,
    ],
    [
      "packages/ui-theme/styles/components/load-status.css",
      '@import url("./spinner.css");',
      '@import url("./missing.css");',
      /Unexported catalog stylesheet/,
    ],
    [
      "packages/ui-theme/styles/components/load-status.css",
      '@import url("./spinner.css");',
      '@import url("./load-status.css");',
      /Circular stylesheet import/,
    ],
    [
      "packages/ui-theme/styles/components/load-status.css",
      '@import url("./spinner.css");',
      '@import url("./spinner.css") screen;',
      /Unsupported stylesheet import/,
    ],
    [
      "packages/ui-theme/styles/components/load-status.css",
      '@import url("./spinner.css");',
      '@import url("https://example.test/spinner.css");',
      /Nonlocal stylesheet import/,
    ],
    [
      "packages/ui-theme/styles/components/load-status.css",
      '@import url("./spinner.css");',
      '.fixture { color: red; }\n@import url("./spinner.css");',
      /Stylesheet import must precede style rules/,
    ],
    [
      "packages/ui-theme/styles/components/load-status.css",
      '@import url("./spinner.css");',
      '@import url("./spinner.css")',
      /Unsupported stylesheet import|Unterminated stylesheet import/,
    ],
    [
      "packages/ui-theme/index.css",
      '@import url("./styles/tokens.css");',
      "",
      /Theme foundation import contract changed/,
    ],
  ];
  for (const [path, before, after, expected] of cases) {
    const target = resolve(root, path);
    const original = readFileSync(target, "utf8");
    change(root, path, before, after);
    assert.throws(() => catalog(root), expected);
    writeFileSync(target, original);
  }
  rmSync(resolve(root, "packages/ui-theme/styles/components/spinner.css"));
  assert.throws(() => catalog(root), /ENOENT/);
});

test("TypeScript changes update required props including inherited and omitted local props", (t) => {
  const root = fixture(t);
  const path = "packages/ui-react/src/interfaces.ts";
  change(
    root,
    path,
    'variant?: "primary"',
    'newRequired: string; onClick: React.MouseEventHandler<HTMLButtonElement>; variant?: "primary"',
  );
  change(
    root,
    path,
    "toggles the section. */\n  title: React.ReactNode;",
    "toggles the section. */\n  title?: React.ReactNode;",
  );
  change(root, path, "{ as?: Default }", "{ as?: Default; primitiveRequired: string }");
  const data = catalog(root);
  assert.deepEqual(required(data, "Button"), ["newRequired", "onClick"]);
  assert.deepEqual(required(data, "RefreshAction"), [
    "loading",
    "error",
    "onRefresh",
    "labels",
    "newRequired",
  ]);
  assert.deepEqual(required(data, "ActionDisclosure"), ["children"]);
  assert.deepEqual(required(data, "Select"), ["primitiveRequired"]);
  assert.equal(component(data, "Button").props.required[0].type, "string");
});

test("missing and stale canonical catalog sources fail explicitly instead of generating plausible data", (t) => {
  const root = fixture(t);
  const cases = [
    [
      "packages/ui-react/src/index.tsx",
      'export { PreviewImage } from "./components/PreviewImage.js";',
      "",
      /Stale catalog guidance: PreviewImage/,
    ],
    [
      "packages/ui-react/src/components/PageHeader.tsx",
      ": PageHeaderProps)",
      ": UnknownProps)",
      /Missing props definition: UnknownProps/,
    ],
    [
      "packages/ui-react/src/interfaces.ts",
      "interface PageHeaderProps {",
      "interface PageHeaderProps extends UnknownProps {",
      /Unsupported props inheritance/,
    ],
    [
      "packages/storybook/src/stories/Select.stories.tsx",
      'id: "components-select"',
      "id: computeId()",
      /Missing explicit Storybook ID/,
    ],
    [
      "packages/ui-theme/package.json",
      '"./styles/components/button.css": "./styles/components/button.css",',
      "",
      /Unexported catalog stylesheet/,
    ],
    [
      "packages/ui-react/README.md",
      "| `Button` ",
      "| `RemovedComponent`, `Button` ",
      /Stale component contract: RemovedComponent/,
    ],
    [
      "packages/ui-react-select/src/components/MultiSelect.tsx",
      "= Props<Option, IsMulti, Group>;",
      "= DifferentProps<Option>;",
      /MultiSelect props delegation changed/,
    ],
  ];
  for (const [path, before, after, expected] of cases) {
    const target = resolve(root, path);
    const original = readFileSync(target, "utf8");
    change(root, path, before, after);
    assert.throws(() => catalog(root), expected);
    writeFileSync(target, original);
  }
  rmSync(resolve(root, "packages/storybook/src/stories/Select.stories.tsx"));
  assert.throws(() => catalog(root), /Missing story coverage: Select/);
});

test("explicit props retain optional fields, documented defaults, callbacks and local Omit inheritance", (t) => {
  const root = fixture(t);
  change(
    root,
    "packages/ui-react/src/interfaces.ts",
    'size?: "sm";',
    '/** @default "sm" */\n  size?: "sm";\n  onCommit?: (value: string) => void;',
  );
  const data = catalog(root);
  const button = component(data, "Button").props;
  assert.deepEqual(
    button.explicit.map((prop) => prop.name),
    ["variant", "size", "onCommit", "icon"],
  );
  assert.equal(button.explicit.find((prop) => prop.name === "variant").default, '"primary"');
  assert.equal(button.explicit.find((prop) => prop.name === "size").default, '"sm"');
  assert.equal(button.explicit.find((prop) => prop.name === "icon").default, null);
  assert.equal(button.explicit.find((prop) => prop.name === "onCommit").callback, true);
  assert.deepEqual(button.required, []);
  const refresh = component(data, "RefreshAction").props.explicit;
  assert.ok(refresh.some((prop) => prop.name === "size" && prop.default === '"sm"'));
  assert.ok(!refresh.some((prop) => prop.name === "onClick"));
  const dialog = component(data, "Dialog").props.explicit;
  assert.equal(dialog.find((prop) => prop.name === "onClose").required, true);
  assert.equal(dialog.find((prop) => prop.name === "onClose").callback, true);
  assert.equal(dialog.find((prop) => prop.name === "onClose").type, "() => void");
  assert.deepEqual(component(data, "MultiSelect").props.explicit, []);
});

test("every public component export has the shared reference, canonical examples and release-safe destinations", () => {
  const files = agentDocumentation();
  const data = JSON.parse(files.get("agent-docs/component-catalog.json"));
  const pilots = data.components.filter((entry) => entry.reference);
  const exports = ["ui-react", "ui-react-select"].flatMap((directory) =>
    parse(readFileSync(resolve(repositoryRoot, `packages/${directory}/src/index.tsx`), "utf8"), {
      sourceType: "module",
      plugins: ["typescript", "jsx"],
    })
      .program.body.filter(
        (node) =>
          node.type === "ExportNamedDeclaration" &&
          node.exportKind !== "type" &&
          node.source?.value.startsWith("./components/"),
      )
      .flatMap((node) => node.specifiers.map((specifier) => specifier.exported.name)),
  );
  assert.deepEqual(pilots.map((entry) => entry.name).sort(), exports.sort());
  assert.deepEqual(
    data.components.filter((entry) => entry.kind === "context").map((entry) => entry.name),
    ["ThemeProvider"],
  );
  assert.ok(!data.components.some((entry) => entry.name === "useTheme"));
  assert.match(files.get("llms.txt"), /useTheme is a hook/);
  const headings = pilots[0].reference.sections.map((section) => section.title);
  const examples = new Map();
  for (const entry of pilots) {
    assert.deepEqual(
      entry.reference.sections.map((section) => section.title),
      headings,
    );
    for (const block of entry.reference.sections.flatMap((section) => section.blocks)) {
      if (block.code !== undefined) assert.ok(block.code.trim(), `${entry.name}: empty code block`);
    }
    const markdown = files.get(`agent-docs/components/${entry.name}.md`);
    const source = readFileSync(
      resolve(
        repositoryRoot,
        `packages/showcase/src/examples/reference/${entry.reference.example}.tsx`,
      ),
      "utf8",
    )
      .replace(/\r\n/g, "\n")
      .trim();
    assert.ok(markdown.includes(source), entry.name);
    if (!examples.has(entry.reference.example))
      examples.set(
        entry.reference.example,
        parse(source, { sourceType: "module", plugins: ["typescript", "jsx"] }).program,
      );
    const example = examples.get(entry.reference.example);
    const imported = example.body
      .filter((node) => node.type === "ImportDeclaration" && node.source.value === entry.importPath)
      .flatMap((node) => node.specifiers)
      .find((node) => node.type === "ImportSpecifier" && node.imported.name === entry.name);
    assert.ok(imported, `${entry.name}: missing public import`);
    function renders(node) {
      if (!node || typeof node !== "object") return false;
      if (node.type === "JSXOpeningElement" && node.name.name === imported.local.name) return true;
      return Object.values(node).some((value) =>
        Array.isArray(value) ? value.some(renders) : renders(value),
      );
    }
    assert.ok(renders(example), `${entry.name}: imported but not rendered`);
    for (const heading of headings)
      assert.ok(markdown.includes(`## ${heading}\n`), `${entry.name}: ${heading}`);
    const shell = site.pages.find((page) => page.file === entry.reference.file);
    assert.ok(shell, entry.name);
    assert.match(
      readFileSync(resolve(repositoryRoot, "packages/showcase/src/pages", shell.source), "utf8"),
      new RegExp(`<!-- component-reference: ${entry.name} -->`),
    );
    const guideUrl = new URL(
      entry.reference.html[0],
      "https://example.test/showcase/agent-docs/component-catalog.json",
    );
    const guide = site.pages.find((page) => `/showcase/${page.file}` === guideUrl.pathname);
    assert.ok(guide, `${entry.name}: missing visual guide`);
    assert.ok(
      readFileSync(
        resolve(repositoryRoot, "packages/showcase/src/pages", guide.source),
        "utf8",
      ).includes("<!-- component-reference-links -->"),
      `${entry.name}: missing backlink marker`,
    );
    assert.ok(referenceGuideLinks(guide.file, data).includes(`href="#${entry.reference.anchor}"`));
    assert.equal(entry.reference.url, `../${guide.file}#${entry.reference.anchor}`);
    assert.ok(markdown.includes(entry.contract), entry.name);
    if (entry.props.explicit.length) assert.match(markdown, /Unknown \(not documented\)/);
    assert.doesNotMatch(markdown, /\/blob\/main\//);
  }
  const released = agentDocumentation(undefined, {
    ...data.documentation,
    kind: "release",
    sourceDirty: false,
    releaseTag: "showcase-9.0.0",
  });
  const releaseCatalog = JSON.parse(released.get("agent-docs/component-catalog.json"));
  for (const entry of releaseCatalog.components.filter((entry) => entry.reference)) {
    const markdown = released.get(`agent-docs/components/${entry.name}.md`);
    assert.doesNotMatch(markdown, /storybook\/\?path=/);
    assert.match(markdown, /Pinned Storybook source/);
    assert.ok(markdown.includes(`/blob/${data.documentation.sourceRevision}/packages/storybook/`));
    const source = component(data, entry.name);
    const sourceHtml = referenceHtml(source, source.reference.sections, data.documentation);
    const sealed = replaceReferenceHtml(sourceHtml, entry, releaseCatalog.documentation);
    assert.match(sealed, /Pinned Storybook source/);
    assert.doesNotMatch(sealed, /storybook\/\?path=/);
    assert.throws(
      () => replaceReferenceHtml("", entry, releaseCatalog.documentation),
      /Missing or duplicate built reference/,
    );
    assert.throws(
      () => replaceReferenceHtml(sourceHtml + sourceHtml, entry, releaseCatalog.documentation),
      /Missing or duplicate built reference/,
    );
  }
});

test("vanilla guides include every React contract with unique anchors and shared compositions", () => {
  const data = catalog();
  for (const file of new Set(data.components.map((entry) => entry.reference.guideFile))) {
    const page = site.pages.find((page) => page.file === file);
    const source = readFileSync(
      resolve(repositoryRoot, "packages/showcase/src/pages", page.source),
      "utf8",
    );
    const html = renderPage(expandComponentReferences(source, page, data), file, site);
    const dom = new JSDOM(html);
    try {
      const { document } = dom.window;
      const entries = data.components.filter((entry) => entry.reference.guideFile === file);
      assert.equal(
        document.querySelectorAll("[data-component-reference]").length,
        entries.length,
        file,
      );
      assert.equal(
        document.querySelectorAll('script[src="/examples/component-reference.tsx"]').length,
        1,
        file,
      );
      assert.equal(
        document.querySelectorAll(".reference-example").length,
        new Set(entries.map((entry) => entry.reference.example)).size,
        file,
      );
      const ids = [...document.querySelectorAll("[id]")].map((node) => node.id);
      assert.equal(ids.length, new Set(ids).size, `${file}: duplicate IDs`);
      for (const entry of entries) {
        const heading = document.getElementById(entry.reference.anchor);
        assert.equal(heading.tagName, "H3");
        const article = heading.closest("[data-component-reference]");
        assert.equal(article.dataset.componentReference, entry.name);
        assert.equal(article.querySelectorAll("section > h4").length, 9);
        const contractText = entry.contract
          .replace(/`/g, "")
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
        assert.ok(
          article.textContent.replace(/\s+/g, " ").includes(contractText.replace(/\s+/g, " ")),
          entry.name,
        );
        for (const prop of entry.props.explicit)
          assert.ok(article.textContent.includes(prop.name), prop.name);
        assert.ok(
          document.querySelector(`[data-page-outline] a[href="#${entry.reference.anchor}"]`),
        );
      }
      for (const link of document.querySelectorAll(
        '.react-component-docs a[href^="#"], [aria-label="React components on this page"] a',
      )) {
        assert.ok(document.getElementById(link.hash.slice(1)), `${file}: ${link.hash}`);
      }
      if (file === "react.html") {
        assert.equal(document.getElementById("react-components").tagName, "H1");
        assert.equal(document.getElementById("react-api-and-examples").tagName, "H2");
      }
    } finally {
      dom.window.close();
    }
  }
});

test("new exports and missing reference guidance cannot silently escape coverage", (t) => {
  const root = fixture(t);
  const barrel = "packages/ui-react/src/index.tsx";
  const original = readFileSync(resolve(root, barrel), "utf8");
  writeFileSync(
    resolve(root, barrel),
    `${original}\nexport { FutureControl } from "./components/FutureControl.js";\n`,
  );
  assert.throws(() => catalog(root), /Missing component contract: FutureControl/);
  writeFileSync(
    resolve(root, barrel),
    `${original}\nexport { FutureControl } from "./FutureControl.js";\n`,
  );
  assert.throws(() => catalog(root), /Unclassified public value export/);
  writeFileSync(resolve(root, barrel), `${original}\nexport * from "./components/Button.js";\n`);
  assert.throws(() => catalog(root), /Unsupported public value export/);
  writeFileSync(resolve(root, barrel), original);
  const reference = referenceGuidance.Input;
  try {
    delete referenceGuidance.Input;
    assert.throws(() => catalog(root), /Missing unified reference guidance: Input/);
  } finally {
    referenceGuidance.Input = reference;
  }
  change(
    root,
    "packages/ui-react/README.md",
    "<!-- reference: Native form controls -->",
    "<!-- removed notes -->",
  );
  assert.throws(() => catalog(root), /Missing or duplicate reference notes: Native form controls/);
});

test("reference outlines retain their destinations after release article replacement", () => {
  const data = catalog();
  const entry = component(data, "Button");
  const page = site.pages.find((page) => page.file === entry.reference.file);
  const shell = readFileSync(
    resolve(repositoryRoot, "packages/showcase/src/pages", page.source),
    "utf8",
  ).replace(
    "<!-- component-reference: Button -->",
    referenceHtml(entry, entry.reference.sections, data.documentation),
  );
  const html = renderPage(shell, page.file, site);
  const released = {
    ...data.documentation,
    kind: "release",
    sourceDirty: false,
    releaseTag: "showcase-9.0.0",
  };
  const sealedEntry = component(
    JSON.parse(agentDocumentation(undefined, released).get("agent-docs/component-catalog.json")),
    "Button",
  );
  const dom = new JSDOM(replaceReferenceHtml(html, sealedEntry, released));
  try {
    const { document } = dom.window;
    const links = [...document.querySelectorAll("[data-page-outline] a")];
    assert.equal(links.length, 10);
    for (const link of links) assert.ok(document.getElementById(link.hash.slice(1)), link.hash);
    assert.ok(document.getElementById("button"));
    assert.ok(document.getElementById("examples"));
  } finally {
    dom.window.close();
  }
});

test("reference Markdown cells preserve backslashes and encode table delimiters and HTML inside code", () => {
  const sections = [
    {
      title: "API",
      blocks: [
        {
          table: {
            headers: ["Type / callback", "Documented default"],
            rows: [
              [String.raw`source \| fallback`, '`"primary" | "secondary"`'],
              ["`" + String.raw`C:\cache\|draft` + "`", '`<value> & "name"`'],
            ],
          },
        },
      ],
    },
  ];
  const markdown = referenceMarkdown({ name: "Button" }, sections, {
    kind: "source",
    sourceRevision: "fixture",
    sourceDirty: false,
  });
  assert.ok(
    markdown.includes(
      "| source &#92;&#124; fallback | <code>&quot;primary&quot; &#124; &quot;secondary&quot;</code> |",
    ),
  );
  assert.ok(
    markdown.includes(
      "| <code>C:&#92;cache&#92;&#124;draft</code> | <code>&lt;value&gt; &amp; &quot;name&quot;</code> |",
    ),
  );
});

test("unsupported optional props and missing README reference sections fail visibly", (t) => {
  const root = fixture(t);
  const cases = [
    [
      "packages/ui-react/src/interfaces.ts",
      'size?: "sm";',
      "[key: string]: unknown;",
      /Unsupported props member/,
    ],
    [
      "packages/ui-react/src/interfaces.ts",
      'size?: "sm";',
      "[computed]?: string;",
      /Unsupported computed props key/,
    ],
    [
      "packages/ui-react/src/interfaces.ts",
      '@default "primary"',
      '@default "primary"\n   * @default "ghost"',
      /Duplicate default/,
    ],
    [
      "packages/ui-react/README.md",
      "<!-- reference: Button -->",
      "<!-- removed: Button -->",
      /Missing or duplicate reference notes: Button/,
    ],
    [
      "packages/ui-react-select/README.md",
      "### Styling hooks and states",
      "### Removed styling section",
      /Missing reference section: MultiSelect/,
    ],
    [
      "packages/ui-react-select/src/components/MultiSelect.tsx",
      "}: MultiSelectProps<Option, IsMulti, Group>)",
      "}: OtherProps<Option, IsMulti, Group>)",
      /MultiSelect props annotation changed/,
    ],
    [
      "packages/ui-react-select/src/components/MultiSelect.tsx",
      "{ GroupBase, Props, StylesConfig }",
      "{ GroupBase, OtherProps as Props, StylesConfig }",
      /MultiSelect vendor Props import changed/,
    ],
  ];
  for (const [path, before, after, expected] of cases) {
    const target = resolve(root, path),
      original = readFileSync(target, "utf8");
    change(root, path, before, after);
    assert.throws(() => catalog(root), expected);
    writeFileSync(target, original);
  }
});
