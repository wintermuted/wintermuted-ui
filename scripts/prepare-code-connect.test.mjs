import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { parse } from "@babel/parser";
import { transformWithOxc } from "vite";
import { React, render, screen, userEvent } from "../tests/react/setup.js";
import { codeConnectFiles, checkCodeConnect, assertCodeConnectReady, inactiveGuard } from "./prepare-code-connect.mjs";
import { figmaPilotFiles } from "./export-figma-pilot.mjs";

const components = await import("../packages/ui-react/src/index.js");
const files = codeConnectFiles();
const prepared = JSON.parse(files.get("preparation.json"));
const source = name => files.get(`templates/${name}.figma.js.template`);
const content = { kind: "slot", code: "<p>Body content</p>" };

// Model documented section composition, not the CLI or Figma's execution engine.
function snippet(name, properties, { activate = true } = {}) {
  const read = (key, type) => {
    assert.equal(typeof properties[key], type, `Invalid or absent Figma property: ${key}`);
    return properties[key];
  };
  const sections = value => {
    if (Array.isArray(value)) return value.map(sections).join("");
    if (value?.kind === "slot") return value.code;
    return value == null ? "" : String(value);
  };
  const figma = {
    selectedInstance: {
      getString: key => read(key, "string"),
      getBoolean: key => read(key, "boolean"),
      getEnum: (key, options) => options[read(key, "string")],
      getSlot: key => properties[key],
    },
    helpers: { react: {
      renderProp: (key, value) => value === undefined ? "" : ` ${key}={${JSON.stringify(value)}}`,
      renderChildren: value => `{${JSON.stringify(value)}}`,
    } },
    code: (parts, ...values) => parts.flatMap((part, index) => [part, sections(values[index])]),
  };
  const context = { figma };
  let script = source(name).replace('import figma from "figma";', "");
  if (activate) script = script.replace(inactiveGuard, "");
  runInNewContext(script.replace("export default", "globalThis.result ="), context);
  return { ...context.result, example: sections(context.result.example) };
}

async function renderSnippet(example) {
  parse(example, { sourceType: "module", plugins: ["jsx"] });
  const { code } = await transformWithOxc(
    example.startsWith("function ") ? `${example}\nconst result = <DialogExample />;` : `const result = (${example});`,
    "code-connect-example.jsx",
    { jsx: { runtime: "classic" } },
  );
  const context = { ...components, React, useState: React.useState };
  runInNewContext(`${code}\nglobalThis.output = result;`, context);
  return render(context.output);
}

test("preparation is reproducible, inactive, narrowly scoped and not publication-ready", () => {
  checkCodeConnect();
  assert.deepEqual(prepared.components.map(entry => entry.name),
    JSON.parse(figmaPilotFiles().get("pilot.spec.json")).components.map(entry => entry.name));
  assert.ok(prepared.components.every(entry => entry.componentUrl === null));
  assert.throws(() => assertCodeConnectReady(prepared), /INACTIVE/);
  assert.throws(() => assertCodeConnectReady({ ...prepared, status: "active" }), /outside this preparation tool/);
  const config = JSON.parse(files.get("figma.config.json.template"));
  assert.deepEqual(config.codeConnect.include, ["design/figma/code-connect/active/*.figma.js"]);
  for (const [name, text] of files) {
    if (!name.startsWith("templates/")) continue;
    assert.ok(name.endsWith(".figma.js.template"));
    assert.doesNotMatch(text, /^\/\/ url=/m);
    assert.match(text, /throw new Error\("Inactive Code Connect preparation/);
    assert.throws(() => snippet(name.split("/")[1].split(".")[0], {}, { activate: false }), /Inactive Code Connect/);
  }
  const result = spawnSync(process.execPath, ["scripts/prepare-code-connect.mjs", "--ready"], { encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /INACTIVE/);
});

test("stale, modified and accidentally active template assets fail preparation checks", () => {
  const temporary = mkdtempSync(join(tmpdir(), "wm-code-connect-"));
  try {
    for (const [name, text] of files) {
      const path = join(temporary, ...name.split("/"));
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }
    checkCodeConnect(temporary);
    const path = join(temporary, "templates", "Button.figma.js.template");
    writeFileSync(path, source("Button").replace(inactiveGuard, ""));
    assert.throws(() => checkCodeConnect(temporary), /stale or edited/);
    writeFileSync(path, source("Button"));
    mkdirSync(join(temporary, "active"));
    assert.throws(() => checkCodeConnect(temporary), /Unexpected active directory/);
    rmSync(join(temporary, "active"), { recursive: true });
    writeFileSync(join(temporary, "templates", "Button.figma.js"), "// accidentally activated");
    assert.throws(() => checkCodeConnect(temporary), /Unexpected or missing/);
  } finally {
    rmSync(temporary, { recursive: true });
  }
});

test("canonical prop changes propagate enum choices and incompatible contracts fail", () => {
  const pilot = JSON.parse(figmaPilotFiles().get("pilot.spec.json"));
  const button = pilot.components.find(entry => entry.name === "Button");
  button.props.own.find(entry => entry.name === "variant").values.push("future-source-variant");
  assert.match(codeConnectFiles(pilot).get("templates/Button.figma.js.template"), /future-source-variant/);
  button.props.own.find(entry => entry.name === "size").values.push("lg");
  assert.throws(() => codeConnectFiles(pilot), /Review Button size mapping/);
  button.props.own.find(entry => entry.name === "size").values.pop();
  pilot.components.find(entry => entry.name === "Dialog").props.own =
    pilot.components.find(entry => entry.name === "Dialog").props.own.filter(entry => entry.name !== "onClose");
  assert.throws(() => codeConnectFiles(pilot), /Missing public prop: Dialog.onClose/);
});

test("Button maps every real variant, default/small sizing and disabled state without invented props", async () => {
  const variants = prepared.components.find(entry => entry.name === "Button")
    .proposedProperties.find(entry => entry.name === "Variant").values;
  for (const Variant of variants) {
    const view = await renderSnippet(snippet("Button", { Label: "Save", Variant, Small: true, Disabled: true }).example);
    const button = screen.getByRole("button", { name: "Save" });
    assert.ok(button.classList.contains(`wm-btn-${Variant}`));
    assert.ok(button.classList.contains("wm-btn-sm"));
    assert.equal(button.disabled, true);
    view.unmount();
  }
  const example = snippet("Button", { Label: 'Save <item> {"quoted"}', Variant: "primary", Small: false, Disabled: false }).example;
  assert.doesNotMatch(example, /size=/);
  await renderSnippet(example);
  assert.ok(screen.getByRole("button", { name: 'Save <item> {"quoted"}' }));
  assert.throws(() => snippet("Button", { Label: "Save", Variant: "loading", Small: false, Disabled: false }), /Unsupported Button Variant/);
  assert.throws(() => snippet("Button", { Label: " ", Variant: "primary", Small: false, Disabled: false }), /Missing accessible text/);
});

test("Input and FieldGroup keep initial values editable, labels associated and hint/error independent", async () => {
  const user = userEvent.setup();
  const props = { Label: "Name", Value: "Ada", Placeholder: "Enter name", Disabled: false };
  const view = await renderSnippet(snippet("Input", props).example);
  const standalone = screen.getByRole("textbox", { name: "Name" });
  await user.type(standalone, " Lovelace");
  assert.equal(standalone.value, "Ada Lovelace");
  view.unmount();
  for (const [Hint, Error] of [["", ""], ["Helpful", ""], ["", "Required"], ["Helpful", "Required"]]) {
    const field = await renderSnippet(snippet("FieldGroup", { ...props, Hint, Error }).example);
    const control = screen.getByLabelText("Name");
    assert.equal(control.value, "Ada");
    assert.equal(control.getAttribute("aria-invalid"), Error ? "true" : null);
    const descriptions = (control.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean)
      .map(id => document.getElementById(id).textContent);
    assert.deepEqual(descriptions, [Hint, Error].filter(Boolean));
    field.unmount();
  }
  assert.throws(() => snippet("Input", { ...props, Label: "" }), /Missing accessible text/);
});

test("Card families preserve semantic slots, freeform content and safe text", async () => {
  for (const name of ["Card", "CardHeader", "CardBody", "CardFooter"]) {
    const view = await renderSnippet(snippet(name, { Content: content }).example);
    assert.equal(screen.getByText("Body content").tagName, "P");
    assert.ok(view.container.querySelector(`.wm-${name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}`));
    view.unmount();
    assert.throws(() => snippet(name, {}), /Missing required Figma slot/);
  }
  for (const [name, tag] of [["CardTitle", "H3"], ["CardText", "P"]]) {
    const view = await renderSnippet(snippet(name, { Content: "<NotMarkup>" }).example);
    assert.equal(screen.getByText("<NotMarkup>").tagName, tag);
    view.unmount();
  }
});

test("Dialog templates produce controlled state with working default close and require content", async () => {
  const user = userEvent.setup();
  const view = await renderSnippet(snippet("Dialog", { Open: true, Title: "Details", Content: content }).example);
  assert.ok(screen.getByRole("dialog", { name: "Details" }).open);
  await user.click(screen.getByRole("button", { name: "Close dialog" }));
  assert.equal(screen.queryByRole("dialog", { name: "Details" }), null);
  view.unmount();
  await renderSnippet(snippet("Dialog", { Open: false, Title: "Details", Content: content }).example);
  assert.equal(screen.queryByRole("dialog"), null);
  assert.throws(() => snippet("Dialog", { Open: true, Title: "Details" }), /Missing required Figma slot/);
});
