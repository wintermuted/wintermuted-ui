import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { loadCsf } from "storybook/internal/csf-tools";
import { agentDocumentation } from "../packages/showcase/src/templates/agent-docs.mjs";
import { documentationIdentity } from "../packages/showcase/src/templates/documentation-identity.mjs";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const catalog = (root) => JSON.parse(agentDocumentation(root, root ? documentationIdentity(repositoryRoot) : undefined).get("agent-docs/component-catalog.json"));
const component = (data, name) => data.components.find((entry) => entry.name === name);
const required = (data, name) => component(data, name).props.required.map((prop) => prop.name);

function fixture(t) {
  const root = mkdtempSync(resolve(tmpdir(), "wintermuted-catalog-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of ["docs/agent-usage.md", "docs/migration-to-v1.md", "docs/recipes.md",
    "packages/ui-react/src", "packages/ui-react/package.json", "packages/ui-react/README.md",
    "packages/ui-react-select/src", "packages/ui-react-select/package.json", "packages/ui-react-select/README.md",
    "packages/ui-theme/styles", "packages/ui-theme/index.css", "packages/ui-theme/package.json", "packages/ui-theme/README.md",
    "packages/storybook/src/stories"]) {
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
  ]) {
    assert.deepEqual(component(data, name).css.modular, [
      "@wintermuted/ui-theme/styles/tokens.css",
      ...sheets.map((sheet) => `@wintermuted/ui-theme/styles/components/${sheet}.css`),
    ]);
  }
  assert.deepEqual(component(data, "ThemeProvider").css.modular, []);
  assert.deepEqual(component(data, "LoadStatus").css.transitive, ["@wintermuted/ui-theme/styles/components/spinner.css"]);
  assert.ok(component(data, "Select").alternatives.includes("MultiSelect"));
  assert.ok(component(data, "Accordion").alternatives.includes("ActionDisclosure"));
});

test("story links match the official CSF index and retain the deployment at production and preview depths", () => {
  const data = catalog();
  const indexed = new Map();
  for (const entry of data.components) {
    const source = entry.stories.source.split(`/blob/${data.documentation.sourceRevision}/`)[1];
    if (!indexed.has(source)) {
      const csf = loadCsf(readFileSync(resolve(repositoryRoot, source), "utf8"), { makeTitle: (title) => title }).parse();
      indexed.set(source, new Set(csf.stories.map((story) => story.id)));
    }
    for (const story of entry.stories.examples) {
      for (const prefix of ["/repo/", "/repo/previews/pr-7/"]) {
        const url = new URL(story.url, `https://example.test${prefix}showcase/agent-docs/component-catalog.json`);
        assert.equal(url.pathname, `${prefix}storybook/`);
        assert.ok(indexed.get(source).has(url.searchParams.get("path").replace("/story/", "")), `${entry.name}: ${story.url}`);
      }
    }
  }
  assert.equal(component(data, "CardTitle").stories.source, component(data, "Card").stories.source);
  assert.equal(component(data, "ListItem").stories.source, component(data, "ListGroup").stories.source);
});

test("TypeScript changes update required props including inherited and omitted local props", (t) => {
  const root = fixture(t);
  const path = "packages/ui-react/src/interfaces.ts";
  change(root, path, 'variant?: "primary"', 'newRequired: string; onClick: React.MouseEventHandler<HTMLButtonElement>; variant?: "primary"');
  change(root, path, "title: React.ReactNode;\n  children: React.ReactNode;", "title?: React.ReactNode;\n  children: React.ReactNode;");
  change(root, path, "{ as?: Default }", "{ as?: Default; primitiveRequired: string }");
  const data = catalog(root);
  assert.deepEqual(required(data, "Button"), ["newRequired", "onClick"]);
  assert.deepEqual(required(data, "RefreshAction"), ["loading", "error", "onRefresh", "labels", "newRequired"]);
  assert.deepEqual(required(data, "ActionDisclosure"), ["children"]);
  assert.deepEqual(required(data, "Select"), ["primitiveRequired"]);
  assert.equal(component(data, "Button").props.required[0].type, "string");
});

test("missing and stale canonical catalog sources fail explicitly instead of generating plausible data", (t) => {
  const root = fixture(t);
  const cases = [
    ["packages/ui-react/src/index.tsx", 'export { PreviewImage } from "./components/PreviewImage.js";', "", /Stale catalog guidance: PreviewImage/],
    ["packages/ui-react/src/components/PageHeader.tsx", ": PageHeaderProps)", ": UnknownProps)", /Missing props definition: UnknownProps/],
    ["packages/ui-react/src/interfaces.ts", "interface PageHeaderProps {", "interface PageHeaderProps extends UnknownProps {", /Unsupported props inheritance/],
    ["packages/storybook/src/stories/Select.stories.tsx", 'id: "components-select"', 'id: computeId()', /Missing explicit Storybook ID/],
    ["packages/ui-theme/package.json", '"./styles/components/button.css": "./styles/components/button.css",', "", /Unexported catalog stylesheet/],
    ["packages/ui-react/README.md", "| `Button` |", "| `RemovedComponent`, `Button` |", /Stale component contract: RemovedComponent/],
    ["packages/ui-react-select/src/components/MultiSelect.tsx", "= Props<Option, IsMulti, Group>;", "= DifferentProps<Option>;", /MultiSelect props delegation changed/],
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
