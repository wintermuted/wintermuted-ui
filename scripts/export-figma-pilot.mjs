import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "@babel/parser";
import { componentCatalog, componentContracts } from "../packages/showcase/src/templates/component-catalog.mjs";
import { designTokenFiles } from "./export-design-tokens.mjs";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const extension = "io.github.wintermuted";
const names = ["Button", "Input", "FieldGroup", "Card", "CardHeader", "CardBody", "CardTitle", "CardText", "CardFooter", "Dialog"];
const json = value => `${JSON.stringify(value, null, 2)}\n`;
const cssProperties = css => [...new Set(css.replace(/\/\*[\s\S]*?\*\//g, "")
  .match(/--wm-[a-z0-9-]+/g) ?? [])].sort();
const sourcePath = url => {
  const prefix = "https://github.com/wintermuted/wintermuted-ui/blob/main/";
  assert.ok(url.startsWith(prefix), `Unsupported catalog source: ${url}`);
  return url.slice(prefix.length);
};

function ownProps(source, type) {
  if (!type) return [];
  const program = parse(source, { sourceType: "module", plugins: ["typescript"] }).program;
  const definition = program.body.map(node => node.declaration ?? node)
    .find(node => node.type === "TSInterfaceDeclaration" && node.id.name === type);
  assert.ok(definition, `Missing pilot interface: ${type}`);
  return definition.body.body.map(member => {
    assert.equal(member.type, "TSPropertySignature", `Unsupported pilot prop in ${type}`);
    const annotation = member.typeAnnotation.typeAnnotation;
    const alternatives = annotation.type === "TSUnionType" ? annotation.types : [annotation];
    const values = alternatives.every(node => node.type === "TSLiteralType" && node.literal.type === "StringLiteral")
      ? alternatives.map(node => node.literal.value) : undefined;
    return { name: member.key.name, optional: Boolean(member.optional),
      type: source.slice(annotation.start, annotation.end), ...(values ? { values } : {}) };
  });
}

export function pilotTokenFiles(css, properties) {
  const selected = new Set(properties);
  const files = new Map();
  const known = new Set();
  for (const [filename, content] of designTokenFiles(css)) {
    const document = JSON.parse(content);
    document.$description = "Generated pilot subset from canonical CSS by npm run figma:export. Do not edit.";
    document.wm = Object.fromEntries(Object.entries(document.wm).filter(([, token]) => {
      const property = token.$extensions[extension].cssProperty;
      known.add(property);
      return selected.has(property);
    }));
    const metadata = document.$extensions[extension];
    metadata.source = "packages/ui-theme/styles/tokens.css";
    metadata.cssResets = Object.fromEntries(Object.entries(metadata.cssResets).filter(([property]) => selected.has(property)));
    files.set(`tokens/${filename}`, json(document));
  }
  for (const property of selected) assert.ok(known.has(property), `Unknown pilot CSS token: ${property}`);
  return files;
}

export function figmaPilotFiles(root = repositoryRoot) {
  const read = path => readFileSync(resolve(root, ...path.split("/")), "utf8").replace(/\r\n?/g, "\n");
  const catalog = componentCatalog(root, componentContracts(read("packages/ui-react/README.md")));
  const interfaces = read("packages/ui-react/src/interfaces.ts");
  const components = names.map(name => {
    const entry = catalog.components.find(component => component.name === name);
    assert.ok(entry, `Missing pilot component: ${name}`);
    return {
      name, package: entry.package, importPath: entry.importPath, purpose: entry.purpose,
      source: sourcePath(entry.implementation),
      props: { ...entry.props, source: sourcePath(entry.props.source), own: ownProps(interfaces, entry.props.type) },
      contract: entry.contract, accessibility: entry.accessibility,
      css: Object.fromEntries(Object.entries(entry.css).filter(([key]) => key !== "packageVersion")),
      stories: { source: sourcePath(entry.stories.source), examples: entry.stories.examples.map(story => ({
        name: story.name, path: story.url.slice(story.url.indexOf("?")),
      })) },
    };
  });
  const paths = new Set(["packages/ui-theme/styles/base.css"]);
  for (const component of components) {
    for (const sheet of [...component.css.modular, ...component.css.transitive]) {
      if (sheet.endsWith("/styles/tokens.css")) continue;
      assert.ok(sheet.startsWith("@wintermuted/ui-theme/"), `Unexpected pilot stylesheet: ${sheet}`);
      paths.add(sheet.replace("@wintermuted/ui-theme/", "packages/ui-theme/"));
    }
  }
  const stylesheets = [...paths].sort().map(source => {
    const css = read(source);
    return { source, sha256: createHash("sha256").update(css).digest("hex"), tokens: cssProperties(css) };
  });
  const properties = [...new Set(stylesheets.flatMap(sheet => sheet.tokens))].sort();
  const files = pilotTokenFiles(read("packages/ui-theme/styles/tokens.css"), properties);
  files.set("pilot.spec.json", json({
    schemaVersion: 1,
    description: "Descriptive component-building reference, NOT a native Figma component import format. Generated by npm run figma:export.",
    pathsRelativeTo: "repository root; Storybook paths are query strings appended to the matching checkout's Storybook URL",
    guide: "design/figma/README.md",
    families: {
      Button: ["Button"], "Input/FieldGroup": ["Input", "FieldGroup"],
      Card: names.filter(name => name.startsWith("Card")), Dialog: ["Dialog"],
    },
    modes: { appearance: ["light", "dark"], density: ["default", "compact", "comfortable"], independent: true },
    tokenImports: [...files.keys()].map(file => `design/figma/${file}`),
    tokenFormat: "DTCG 2025.10; requires a compatible importer, not Figma's native component import",
    tokenCoverage: "References from complete pilot-owned stylesheets plus base.css; includes shared selectors, not just individual pilot rules.",
    stylesheets,
    components,
  }));
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length, 2, "Usage: node scripts/export-figma-pilot.mjs");
  const files = figmaPilotFiles();
  const output = resolve(repositoryRoot, "design", "figma");
  for (const [name, content] of files) {
    const destination = resolve(output, ...name.split("/"));
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, content);
  }
  console.log(`Exported pilot specifications and ${files.size - 1} DTCG import assets to design/figma.`);
}
