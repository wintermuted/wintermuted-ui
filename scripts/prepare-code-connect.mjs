import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { figmaPilotFiles } from "./export-figma-pilot.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = "design/figma/code-connect";
export const inactiveGuard = 'throw new Error("Inactive Code Connect preparation: verify real Figma properties, component URL and publication permissions before activation.");';
const json = value => `${JSON.stringify(value, null, 2)}\n`;
const prop = (name, expression) => `\${react.renderProp(${JSON.stringify(name)}, ${expression})}`;
const child = expression => `\${react.renderChildren(${expression})}`;
const string = name => `${["Label", "Title"].includes(name) ? "requiredText" : "instance.getString"}(${JSON.stringify(name)})`;
const boolean = name => `instance.getBoolean(${JSON.stringify(name)})`;
const slot = name => `requiredSlot(${JSON.stringify(name)})`;
const property = (name, type, target, values) => ({ name, type, target, ...(values ? { values } : {}) });

export function codeConnectFiles(pilot = JSON.parse(figmaPilotFiles().get("pilot.spec.json"))) {
  const component = name => {
    const result = pilot.components.find(entry => entry.name === name);
    assert.ok(result, `Missing pilot component: ${name}`);
    return result;
  };
  const own = (name, field) => {
    const result = component(name).props.own.find(entry => entry.name === field);
    assert.ok(result, `Missing public prop: ${name}.${field}`);
    return result;
  };
  const variants = own("Button", "variant").values;
  assert.ok(variants?.length, "Button.variant must remain a string enum");
  assert.deepEqual(own("Button", "size").values, ["sm"], "Review Button size mapping");
  for (const field of ["label", "hint", "error", "children"]) own("FieldGroup", field);
  for (const field of ["open", "onClose", "title", "closeAction"]) own("Dialog", field);
  assert.deepEqual(component("Dialog").props.required.map(entry => entry.name), ["open", "onClose", "title"]);
  assert.ok(component("Input").props.inherited.includes('React.ComponentPropsWithRef<"input">'),
    "Review native Input mapping");

  const inputProperties = [
    property("Label", "string", "aria-label (standalone) / FieldGroup.label"),
    property("Value", "string", "Input.defaultValue"),
    property("Placeholder", "string", "Input.placeholder"),
    property("Disabled", "boolean", "Input.disabled"),
  ];
  const input = `<Input${prop("defaultValue", string("Value"))}${prop("placeholder", string("Placeholder"))}${prop("disabled", boolean("Disabled"))} />`;
  const definitions = [
    {
      name: "Button",
      properties: [property("Label", "string", "Button.children"),
        property("Variant", "enum", "Button.variant", variants),
        property("Small", "boolean", 'Button.size: true -> "sm"; false -> omitted'),
        property("Disabled", "boolean", "Button.disabled")],
      setup: `const variant = instance.getEnum("Variant", ${JSON.stringify(Object.fromEntries(variants.map(value => [value, value])))});
if (!${JSON.stringify(variants)}.includes(variant)) throw new Error("Unsupported Button Variant");
const size = instance.getBoolean("Small") ? "sm" : undefined;`,
      example: `<Button${prop("variant", "variant")}${prop("size", "size")}${prop("disabled", boolean("Disabled"))}>${child(string("Label"))}</Button>`,
    },
    {
      name: "Input", properties: inputProperties,
      example: `<Input${prop("aria-label", string("Label"))}${prop("defaultValue", string("Value"))}${prop("placeholder", string("Placeholder"))}${prop("disabled", boolean("Disabled"))} />`,
    },
    {
      name: "FieldGroup", imports: ["FieldGroup", "Input"],
      properties: [...inputProperties, property("Hint", "string", "FieldGroup.hint"),
        property("Error", "string", "FieldGroup.error")],
      example: `<FieldGroup${prop("label", string("Label"))}${prop("hint", string("Hint"))}${prop("error", string("Error"))}>
  ${input}
</FieldGroup>`,
    },
    ...["Card", "CardHeader", "CardBody", "CardTitle", "CardText", "CardFooter"].map(name => ({
      name,
      properties: [property("Content", ["CardTitle", "CardText"].includes(name) ? "string" : "slot", `${name}.children`)],
      example: `<${name}>${["CardTitle", "CardText"].includes(name) ? child(string("Content")) : `\${${slot("Content")}}`}</${name}>`,
    })),
    {
      name: "Dialog",
      properties: [property("Open", "boolean", "initial useState value; Dialog.open remains controlled"),
        property("Title", "string", "Dialog.title"), property("Content", "slot", "Dialog.children")],
      reactImport: 'import { useState } from "react";',
      example: `function DialogExample() {
  const [open, setOpen] = useState(\${instance.getBoolean("Open")});
  return (
    <Dialog open={open} onClose={() => setOpen(false)}${prop("title", string("Title"))}>
      \${${slot("Content")}}
    </Dialog>
  );
}`,
    },
  ];
  assert.deepEqual(definitions.map(entry => entry.name).sort(), pilot.components.map(entry => entry.name).sort(),
    "Code Connect preparation must cover exactly the pilot");
  const files = new Map();
  for (const definition of definitions) {
    const { name, setup = "", example } = definition;
    const entry = component(name);
    const imports = [
      ...(definition.reactImport ? [definition.reactImport] : []),
      `import { ${(definition.imports ?? [name]).join(", ")} } from "${entry.importPath}";`,
    ];
    const usesSlot = definition.properties.some(item => item.type === "slot");
    const source = `// INACTIVE, generated by npm run figma:code-connect:prepare. No Figma URL is known.
// Property names below are proposed authoring requirements, NOT inspected Figma properties.
import figma from "figma";

${inactiveGuard}

const instance = figma.selectedInstance;
const react = figma.helpers.react;
${definition.properties.some(item => ["Label", "Title"].includes(item.name)) ? `function requiredText(name) {
  const value = instance.getString(name);
  if (typeof value !== "string" || !value.trim()) throw new Error(\`Missing accessible text: \${name}\`);
  return value;
}
` : ""}${usesSlot ? `function requiredSlot(name) {
  const value = instance.getSlot(name);
  if (!value) throw new Error(\`Missing required Figma slot: \${name}\`);
  return value;
}
` : ""}${setup ? `${setup}\n` : ""}
export default {
  id: ${JSON.stringify(`wintermuted-${name}`)},
  example: figma.code\`${example}\`,
  imports: ${JSON.stringify(imports)},
};
`;
    files.set(`templates/${name}.figma.js.template`, source);
  }
  files.set("figma.config.json.template", json({
    codeConnect: {
      include: ["design/figma/code-connect/active/*.figma.js"],
      exclude: ["design/figma/code-connect/templates/**"],
      label: "React", language: "jsx",
    },
  }));
  files.set("preparation.json", json({
    schemaVersion: 1,
    status: "inactive",
    description: "Generated preparation only. No native Figma property names, component nodes or publication access have been verified.",
    pilot: "design/figma/pilot.spec.json",
    components: definitions.map(({ name, properties }) => ({
      name, componentUrl: null, template: `templates/${name}.figma.js.template`,
      source: component(name).source,
      proposedProperties: properties,
      stories: component(name).stories,
    })),
  }));
  return files;
}

export function checkCodeConnect(directory = resolve(root, output), files = codeConnectFiles()) {
  assert.ok(!existsSync(resolve(directory, "active")), "Unexpected active directory: this slice supports inactive preparation only");
  assert.deepEqual(readdirSync(resolve(directory, "templates")).sort(),
    [...files.keys()].filter(name => name.startsWith("templates/")).map(name => name.slice(10)).sort(),
    "Unexpected or missing inactive templates");
  for (const [name, content] of files) {
    assert.equal(readFileSync(resolve(directory, ...name.split("/")), "utf8").replace(/\r\n/g, "\n"), content,
      `${name} is stale or edited; run npm run figma:code-connect:prepare`);
  }
}

export function assertCodeConnectReady(preparation) {
  assert.equal(preparation.status, "active", "Code Connect is INACTIVE: real component URLs, property review, permissions and explicit activation are still required. Preparation checks are not publication approval.");
  assert.fail("Activation is outside this preparation tool; use a separately reviewed CLI setup, never relabel preparation.json as active.");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2] ?? "--write";
  assert.ok(process.argv.length <= 3 && ["--write", "--check", "--ready"].includes(mode),
    "Usage: node scripts/prepare-code-connect.mjs [--write|--check|--ready]");
  const files = codeConnectFiles();
  const directory = resolve(root, output);
  if (mode === "--write") {
    for (const [name, content] of files) {
      const path = resolve(directory, ...name.split("/"));
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
    }
  } else {
    checkCodeConnect(directory, files);
    if (mode === "--ready") assertCodeConnectReady(JSON.parse(files.get("preparation.json")));
  }
  console.log("Code Connect preparation is current and INACTIVE. No publishable mappings or Figma links were created.");
}
