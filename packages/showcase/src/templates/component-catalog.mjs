import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "@babel/parser";
import { componentGuidance, referenceGuidance } from "./component-catalog-data.mjs";
import { stylesheetImports, themeStylesheets } from "./css-imports.mjs";

const repositoryUrl = "https://github.com/wintermuted/wintermuted-ui/blob/main/";
const packages = ["ui-react", "ui-react-select"];
const text = (root, path) =>
  readFileSync(resolve(root, ...path.split("/")), "utf8").replace(/\r\n/g, "\n");
const syntax = (source) =>
  parse(source, { sourceType: "module", plugins: ["typescript", "jsx"] }).program;
const unwrap = (node) =>
  ["TSSatisfiesExpression", "TSAsExpression"].includes(node?.type) ? unwrap(node.expression) : node;
/**
 * Returns a type's source on one line, without the line breaks, leading `|` and trailing commas
 * that the formatter gives a long type, so the catalog reads the same however the source wraps.
 */
const code = (node, source) =>
  source
    .slice(node.start, node.end)
    .replace(/\s+/g, " ")
    .replace(/([<([]) (?:\| )?/g, "$1")
    .replace(/,? ([>)\]])/g, "$1");

function declarations(program) {
  return program.body
    .map((node) => (node.type === "ExportNamedDeclaration" ? node.declaration : node))
    .filter(Boolean);
}

function propsFor(name, source, interfaces, interfaceSource) {
  const declaration = declarations(syntax(source)).find(
    (node) => node.id?.name === name || node.declarations?.some((item) => item.id.name === name),
  );
  assert.ok(declaration, `Missing component declaration: ${name}`);
  let annotation;
  if (declaration.type === "FunctionDeclaration")
    annotation = declaration.params[0]?.typeAnnotation?.typeAnnotation;
  else {
    const init = declaration.declarations.find((item) => item.id.name === name).init;
    assert.equal(init?.type, "CallExpression", `Unsupported component signature: ${name}`);
    if (init.callee.name === "primitive") {
      const tag = init.arguments[0];
      assert.equal(tag.type, "StringLiteral", `Nonliteral primitive element: ${name}`);
      const signature = interfaces.get("Primitive")?.body.body[0];
      assert.equal(
        signature?.type,
        "TSCallSignatureDeclaration",
        "Unsupported Primitive signature",
      );
      const props = signature.parameters[0]?.typeAnnotation?.typeAnnotation;
      assert.equal(props?.type, "TSIntersectionType", "Unsupported Primitive props");
      assert.equal(props.types.length, 2, "Unsupported Primitive prop intersection");
      assert.equal(props.types[0].type, "TSTypeLiteral", "Unsupported Primitive own props");
      assert.equal(
        code(props.types[1], interfaceSource),
        "React.ComponentPropsWithRef<Default>",
        "Unsupported Primitive inherited props",
      );
      return {
        explicit: explicitFields(props.types[0].members, interfaceSource).map((prop) => ({
          ...prop,
          type: prop.type.replace(/\bDefault\b/g, JSON.stringify(tag.value)),
        })),
        required: requiredFields(props.types[0].members, interfaceSource).map((prop) => ({
          ...prop,
          type: prop.type.replace(/\bDefault\b/g, JSON.stringify(tag.value)),
        })),
        source: `${repositoryUrl}packages/ui-react/src/interfaces.ts`,
        inherited: [`React.ComponentPropsWithRef<"${tag.value}">`],
        note: "Required library props for the default element are generated from Primitive's first signature. When overriding as, the chosen element/component determines its required props.",
      };
    }
    assert.equal(init.callee.name, "forwardRef", `Unsupported component factory: ${name}`);
    annotation = init.typeParameters?.params[1];
  }
  assert.equal(annotation?.type, "TSTypeReference", `Unsupported props annotation: ${name}`);
  return interfaceProps(annotation.typeName.name, interfaces, interfaceSource);
}

function explicitFields(members, source) {
  return members.map((member) => {
    assert.equal(member.type, "TSPropertySignature", "Unsupported props member");
    assert.equal(member.key.type, "Identifier", "Unsupported props key");
    assert.ok(member.typeAnnotation, `Missing prop type: ${member.key.name}`);
    assert.ok(!member.computed, `Unsupported computed props key: ${member.key.name}`);
    const defaults = (member.leadingComments ?? []).flatMap((comment) =>
      [...comment.value.matchAll(/@default\s+([^\n*]+)/g)].map((match) => match[1].trim()),
    );
    assert.ok(defaults.length <= 1, `Duplicate default: ${member.key.name}`);
    return {
      name: member.key.name,
      type: code(member.typeAnnotation.typeAnnotation, source),
      required: !member.optional,
      default: defaults[0] ?? null,
      callback:
        member.typeAnnotation.typeAnnotation.type === "TSFunctionType" ||
        /(?:EventHandler|Callback)\b/.test(code(member.typeAnnotation.typeAnnotation, source)),
    };
  });
}

function requiredFields(members, source) {
  return explicitFields(members, source)
    .filter((prop) => prop.required)
    .map(({ name, type }) => ({ name, type }));
}

function interfaceProps(propsName, interfaces, interfaceSource, seen = new Set()) {
  assert.ok(!seen.has(propsName), `Circular props inheritance: ${propsName}`);
  const ancestors = new Set([...seen, propsName]);
  const definition = interfaces.get(propsName);
  assert.ok(definition, `Missing props definition: ${propsName}`);
  const explicit = explicitFields(definition.body.body, interfaceSource);
  const inherited = (definition.extends ?? []).flatMap((base) => {
    const value = code(base, interfaceSource);
    const localName =
      base.expression.name === "Omit"
        ? base.typeParameters?.params[0]?.typeName?.name
        : base.expression.name;
    if (interfaces.has(localName)) {
      const parent = interfaceProps(localName, interfaces, interfaceSource, ancestors);
      const keys = base.expression.name === "Omit" ? base.typeParameters.params[1] : undefined;
      const omitted = (keys ? (keys.type === "TSUnionType" ? keys.types : [keys]) : []).map(
        (key) => {
          assert.equal(key.type, "TSLiteralType", `Unsupported Omit keys: ${propsName}`);
          assert.equal(key.literal.type, "StringLiteral", `Unsupported Omit key: ${propsName}`);
          return key.literal.value;
        },
      );
      explicit.push(
        ...parent.explicit.filter(
          (prop) =>
            !omitted.includes(prop.name) &&
            !definition.body.body.some((item) => item.key.name === prop.name),
        ),
      );
      return [value, ...parent.inherited];
    }
    assert.match(
      value,
      /^(?:React\.\w+|Omit<React\.)/,
      `Unsupported props inheritance: ${propsName}: ${value}`,
    );
    return [value];
  });
  return {
    explicit,
    required: explicit.filter((prop) => prop.required).map(({ name, type }) => ({ name, type })),
    inherited,
    source: `${repositoryUrl}packages/ui-react/src/interfaces.ts`,
    type: propsName,
    note: "Required library-defined props, generated from TypeScript. Inherited native attributes and conditional runtime contracts still apply; see the contract and installed declarations.",
  };
}

function stories(root) {
  const result = new Map();
  const ids = new Set();
  for (const filename of readdirSync(resolve(root, "packages/storybook/src/stories"))
    .filter((name) => name.endsWith(".stories.tsx"))
    .sort()) {
    const source = text(root, `packages/storybook/src/stories/${filename}`);
    const program = syntax(source);
    const meta = declarations(program)
      .flatMap((node) => node.declarations ?? [])
      .find((node) => node.id.name === "meta");
    const object = unwrap(meta?.init);
    assert.equal(object?.type, "ObjectExpression", `Unsupported story metadata: ${filename}`);
    const id = object.properties.find((node) => node.key?.name === "id")?.value;
    assert.equal(id?.type, "StringLiteral", `Missing explicit Storybook ID: ${filename}`);
    assert.ok(!ids.has(id.value), `Duplicate Storybook ID: ${id.value}`);
    ids.add(id.value);
    assert.ok(
      !object.properties.some((node) =>
        ["includeStories", "excludeStories"].includes(node.key?.name),
      ),
      `Unsupported story export filtering: ${filename}`,
    );
    const primary = filename.replace(".stories.tsx", "");
    const subcomponents = object.properties.find(
      (node) => node.key?.name === "subcomponents",
    )?.value;
    const names = [primary, ...(subcomponents?.properties ?? []).map((node) => node.key.name)];
    const examples = program.body
      .filter(
        (node) =>
          node.type === "ExportNamedDeclaration" &&
          node.declaration?.type === "VariableDeclaration",
      )
      .flatMap((node) => node.declaration.declarations)
      .map((node) => {
        assert.equal(
          unwrap(node.init)?.type,
          "ObjectExpression",
          `Unsupported story export: ${filename}:${node.id.name}`,
        );
        assert.ok(
          !unwrap(node.init).properties.some((property) => property.key?.name === "__id"),
          `Unsupported story ID override: ${filename}:${node.id.name}`,
        );
        const storyName = node.id.name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
        return {
          name: node.id.name,
          url: `../../storybook/?path=/story/${id.value}--${storyName}`,
        };
      });
    assert.ok(examples.length, `Missing examples: ${filename}`);
    for (const name of names) {
      assert.ok(!result.has(name), `Duplicate story coverage: ${name}`);
      result.set(name, {
        source: `${repositoryUrl}packages/storybook/src/stories/${filename}`,
        examples,
      });
    }
  }
  return result;
}

export function componentCatalog(root, contracts) {
  const interfaceSource = text(root, "packages/ui-react/src/interfaces.ts");
  const interfaces = new Map(
    declarations(syntax(interfaceSource))
      .filter((node) => node.type === "TSInterfaceDeclaration")
      .map((node) => [node.id.name, node]),
  );
  const storyMap = stories(root);
  const theme = JSON.parse(text(root, "packages/ui-theme/package.json"));
  const css = themeStylesheets(root, theme);
  const entries = [];
  for (const directory of packages) {
    const manifest = JSON.parse(text(root, `packages/${directory}/package.json`));
    const barrel = syntax(text(root, `packages/${directory}/src/index.tsx`));
    assert.ok(manifest.exports["."], `Missing package root export: ${manifest.name}`);
    for (const node of barrel.body.filter(
      (node) => node.type.startsWith("Export") && node.exportKind !== "type",
    )) {
      assert.equal(
        node.type,
        "ExportNamedDeclaration",
        `Unsupported public value export: ${directory}`,
      );
      assert.ok(node.source, `Unsupported public value export: ${directory}`);
      if (node.source.value.startsWith("./components/")) continue;
      assert.ok(
        directory === "ui-react" &&
          node.source.value === "./useTheme.js" &&
          node.specifiers.length === 1 &&
          node.specifiers[0].exported.name === "useTheme" &&
          node.specifiers[0].local.name === "useTheme",
        `Unclassified public value export: ${directory}: ${node.source.value}`,
      );
    }
    for (const node of barrel.body.filter(
      (node) =>
        node.type === "ExportNamedDeclaration" &&
        node.exportKind !== "type" &&
        node.source?.value.startsWith("./components/"),
    )) {
      assert.equal(node.specifiers.length, 1, `Unsupported component export: ${directory}`);
      const name = node.specifiers[0].exported.name;
      assert.equal(node.specifiers[0].local.name, name, `Unsupported aliased export: ${name}`);
      const guidance = componentGuidance[name];
      assert.ok(guidance, `Missing catalog guidance: ${name}`);
      assert.ok(storyMap.has(name), `Missing story coverage: ${name}`);
      const sourcePath = `packages/${directory}/src/${node.source.value.replace(/^\.\//, "").replace(/\.js$/, ".tsx")}`;
      const source = text(root, sourcePath);
      const [
        purpose,
        accessibility,
        sheets,
        alternatives,
        showcase = ["../react.html", "React examples"],
      ] = guidance;
      const transitive = new Set();
      const modular = sheets.map((sheet) => {
        const path = `styles/components/${sheet}.css`;
        const publicPath = `${theme.name}/${path}`;
        for (const imported of stylesheetImports(css, [publicPath]).resolvedStylesheets) {
          if (imported !== publicPath && imported !== css.tokens) transitive.add(imported);
        }
        return `${theme.name}/${path}`;
      });
      let props;
      let contract;
      if (directory === "ui-react-select") {
        assert.equal(name, "MultiSelect", `Unsupported adapter component: ${name}`);
        const program = syntax(source);
        const alias = declarations(program).find((node) => node.id?.name === "MultiSelectProps");
        assert.equal(
          alias?.type,
          "TSTypeAliasDeclaration",
          "MultiSelect props delegation changed; update catalog extraction",
        );
        assert.equal(
          code(alias.typeAnnotation, source),
          "Props<Option, IsMulti, Group>",
          "MultiSelect props delegation changed; update catalog extraction",
        );
        const implementation = declarations(program).find((node) => node.id?.name === name);
        assert.equal(
          implementation?.type,
          "FunctionDeclaration",
          "Unsupported MultiSelect component signature",
        );
        const annotation = implementation.params[0]?.typeAnnotation?.typeAnnotation;
        assert.ok(
          annotation && code(annotation, source) === "MultiSelectProps<Option, IsMulti, Group>",
          "MultiSelect props annotation changed; update catalog extraction",
        );
        assert.ok(
          program.body.some(
            (node) =>
              node.type === "ImportDeclaration" &&
              node.source.value === "react-select" &&
              node.specifiers.some(
                (specifier) =>
                  specifier.type === "ImportSpecifier" &&
                  specifier.imported.name === "Props" &&
                  specifier.local.name === "Props",
              ),
          ),
          "MultiSelect vendor Props import changed; update catalog extraction",
        );
        props = {
          delegated: true,
          explicit: [],
          required: [],
          inherited: ["react-select Props<Option, IsMulti, Group>"],
          type: "MultiSelectProps",
          source: `${repositoryUrl}${sourcePath}`,
          note: "No wrapper-required props. Required forwarded props are delegated to the installed react-select declarations, not inferred here. Supply options and an accessible label for a useful control.",
        };
        const readme = text(root, `packages/${directory}/README.md`);
        const start = readme.indexOf("## MultiSelect\n");
        assert.ok(start >= 0, "Missing MultiSelect contract");
        contract = readme
          .slice(start + "## MultiSelect\n".length, readme.indexOf("\n## ", start + 1))
          .trim();
      } else {
        assert.ok(contracts.has(name), `Missing component contract: ${name}`);
        contract = contracts.get(name);
        props = propsFor(name, source, interfaces, interfaceSource);
      }
      const reference = referenceGuidance[name];
      assert.ok(reference, `Missing unified reference guidance: ${name}`);
      entries.push({
        name,
        package: manifest.name,
        packageVersion: manifest.version,
        importPath: manifest.name,
        purpose,
        props,
        kind: name === "ThemeProvider" ? "context" : "component",
        ...(reference ? { reference: { ...reference } } : {}),
        css: {
          package: theme.name,
          packageVersion: theme.version,
          aggregate: `${theme.name}/index.css`,
          modular: modular.length ? [`${theme.name}/styles/tokens.css`, ...modular] : [],
          transitive: [...transitive],
          importPlan: stylesheetImports(css, modular),
          note:
            name === "ThemeProvider"
              ? "Context-only; no own CSS. Styled descendants still require their styles."
              : "Load the aggregate once, or tokens plus the listed sheets. Base CSS is optional for document defaults. Styles for caller-supplied children are additional; CSS @imports load transitive sheets.",
        },
        accessibility,
        alternatives,
        contract,
        showcase: { url: showcase[0], name: showcase[1] },
        documentation: `./components/${name}.md`,
        implementation: `${repositoryUrl}${sourcePath}`,
        peers: manifest.peerDependencies,
        stories: storyMap.get(name),
      });
    }
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  const names = new Set(entries.map((entry) => entry.name));
  assert.equal(names.size, entries.length, "Duplicate component catalog export");
  for (const name of Object.keys(componentGuidance))
    assert.ok(names.has(name), `Stale catalog guidance: ${name}`);
  for (const name of Object.keys(referenceGuidance))
    assert.ok(names.has(name), `Stale reference guidance: ${name}`);
  for (const name of contracts.keys())
    assert.ok(names.has(name) || name === "useTheme", `Stale component contract: ${name}`);
  for (const name of storyMap.keys()) assert.ok(names.has(name), `Stale story coverage: ${name}`);
  for (const entry of entries)
    for (const other of entry.alternatives)
      assert.ok(names.has(other), `Unknown catalog alternative: ${entry.name}: ${other}`);
  return {
    schemaVersion: 1,
    description:
      "Component selection catalog for this deployment's source, not a guarantee of published npm availability. Relative URLs resolve from this catalog under agent-docs/.",
    css,
    components: entries,
  };
}

export function catalogMarkdown(catalog) {
  return `# Component catalog

Choose a component before following its contract or examples. [Structured JSON](./component-catalog.json) contains generated package/import paths, TypeScript required props, peer dependencies, contracts, and actual Storybook exports. Check installed declarations and package versions before using an API.

Select is a native control in \`@wintermuted/ui-react\`; MultiSelect is a searchable adapter in \`@wintermuted/ui-react-select\` with a required react-select peer. Accordion uses native details/summary; ActionDisclosure allows an independent sibling header action. FilterPanel is non-modal; Dialog and its logical-edge Drawer composition are modal, unlike persistent sidebars.

Load \`@wintermuted/ui-theme/index.css\` once for the simpler safe aggregate option. Copyable modular snippets below include tokens and dependencies of library-composed controls; base.css is optional. See [modular CSS imports](./css-imports.md) for document-default requirements and deduplicated compound/control compositions. Caller-supplied content may need additional sheets. Storybook links target the sibling deployment (not included in standalone showcase archives); local Storybook runs separately on port 6006.

${catalog.components
  .map(
    (entry) => `## ${entry.name}

${entry.purpose}

Import \`${entry.name}\` from \`${entry.importPath}\` (version \`${entry.packageVersion}\`); CSS package version: \`${entry.css.packageVersion}\`.

**Required library props:** ${entry.props.required.length ? entry.props.required.map((prop) => `\`${prop.name}: ${prop.type}\``).join("; ") : "None."}

${entry.props.note} [Prop source](${entry.props.source}).

**Modular CSS:** ${entry.css.modular.length ? entry.css.modular.map((path) => `\`${path}\``).join(", ") : "None for this context-only component."}
${entry.css.transitive.length ? `\nAutomatically imported by these sheets: ${entry.css.transitive.map((path) => `\`${path}\``).join(", ")}.\n` : ""}

${entry.css.importPlan.snippet ? `\`\`\`js\n${entry.css.importPlan.snippet}\n\`\`\`\n` : ""}${entry.css.note}

**Accessibility:** ${entry.accessibility}

**Alternatives:** ${entry.alternatives.length ? entry.alternatives.map((name) => `[${name}](./components/${name}.md)`).join(", ") : "No direct component alternative"}.

[Contract](${entry.documentation})${entry.reference ? ` | [Unified reference](${entry.reference.url})` : ""} | [${entry.showcase.name}](${entry.showcase.url}) | ${entry.stories.examples.map((story) => `[${story.name}](${story.url})`).join(" | ")}
`,
  )
  .join("\n")}`;
}
