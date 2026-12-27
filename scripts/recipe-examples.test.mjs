import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseSync } from "oxc-parser";
import { transformWithOxc } from "vite";
import { act, dom, fireEvent, h, render, screen } from "../tests/react/setup.js";

const markdown = readFileSync(new URL("../docs/recipes.md", import.meta.url), "utf8");
const blocks = [...markdown.matchAll(/```(?:tsx|ts)\r?\n([\s\S]*?)```/g)].map((match) => match[1]);
const runnableSource = (name) =>
  readFileSync(
    new URL(`../packages/showcase/src/examples/recipes/${name}.tsx`, import.meta.url),
    "utf8",
  );
const allowedImports = new Set([
  "react",
  "react-dom/server",
  "react-dom/client",
  "@wintermuted/ui-react",
  "@wintermuted/ui-react/theme",
  "@wintermuted/ui-theme/index.css",
  "./App",
  "./theme-config",
]);
const forbiddenNames = new Set([
  "require",
  "process",
  "globalThis",
  "global",
  "Function",
  "eval",
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "Worker",
  "SharedWorker",
  "constructor",
  "__proto__",
  "prototype",
]);

function validateExample(source, filename) {
  const parsed = parseSync(filename, source);
  assert.equal(parsed.errors.length, 0, `Invalid recipe syntax in ${filename}`);
  function visit(node) {
    if (!node || typeof node !== "object") return;
    if (node.type === "ImportDeclaration") {
      assert.ok(
        allowedImports.has(node.source.value),
        `Disallowed recipe import: ${node.source.value}`,
      );
    }
    assert.ok(
      !["ImportExpression", "TSImportEqualsDeclaration", "MetaProperty"].includes(node.type),
      `Disallowed recipe syntax: ${node.type}`,
    );
    if (node.type === "ExportAllDeclaration" || node.type === "ExportNamedDeclaration") {
      assert.ok(!node.source, "Recipe re-exports are not allowed");
    }
    if (node.type === "Identifier" || node.type === "JSXIdentifier") {
      assert.ok(!forbiddenNames.has(node.name), `Disallowed recipe identifier: ${node.name}`);
    }
    if (node.type === "MemberExpression") {
      assert.ok(!node.computed, "Computed recipe property access is not allowed");
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === "object") visit(value);
    }
  }
  visit(parsed.program);
}

async function example(source, filename, modules = {}) {
  validateExample(source, filename);
  // Execute the documented code against real source exports; CSS is checked by asset tests.
  const { code } = await transformWithOxc(
    source.replace(/^import "@wintermuted\/ui-theme\/index.css";\r?\n/m, ""),
    filename,
    {
      jsx: { runtime: "automatic" },
    },
  );
  const resolved = code.replace(
    /from "([^"]+)"/g,
    (_, specifier) => `from "${modules[specifier] ?? import.meta.resolve(specifier)}"`,
  );
  const url = `data:text/javascript;base64,${Buffer.from(resolved).toString("base64")}`;
  return { url, exports: await import(url) };
}

test("recipe validation rejects unsafe source before transforming or executing it", async () => {
  for (const source of [
    'import fs from "node:fs";',
    'import "node:fs";',
    'import helper from "./unreviewed";',
    'import helper from "@wintermuted/ui-react/internal";',
    'export * from "node:fs";',
    'export { readFile } from "node:fs";',
    'import("node:fs");',
    'import /* comment */ ("node:fs");',
    'import fs = require("node:fs");',
    'require("fs");',
    "process.env;",
    "pr\\u006fcess.env;",
    "globalThis.secret = true;",
    "global.secret = true;",
    'Function("return this")();',
    'eval("process.env");',
    'fetch("https://example.test");',
    "new XMLHttpRequest();",
    'new WebSocket("https://example.test");',
    'window["fetch"]("https://example.test");',
    "const run = (() => {}).constructor;",
    "import.meta;",
    "export function {",
  ]) {
    await assert.rejects(example(source, "unsafe.tsx"), /recipe/i, source);
  }
  for (const [index, source] of blocks.entries()) {
    assert.doesNotThrow(() => validateExample(source, `recipe-${index}.tsx`));
  }
  for (const name of [
    "SettingsForm",
    "DestructiveConfirmation",
    "DocumentFilters",
    "InvoiceTable",
  ]) {
    assert.doesNotThrow(() => validateExample(runnableSource(name), `${name}.tsx`));
  }
});

test("runnable table/list modules match the canonical copyable snippets without duplicate stylesheet loading", () => {
  for (const [name, index] of [
    ["InvoiceTable", 1],
    ["DocumentFilters", 2],
  ]) {
    assert.equal(
      runnableSource(name).trim(),
      blocks[index].replace(/^import "@wintermuted\/ui-theme\/index.css";\r?\n/m, "").trim(),
    );
  }
});

test("settings validate, retain disabled preferences, discard to last save, and preserve failed drafts", async () => {
  const {
    exports: { SettingsForm },
  } = await example(runnableSource("SettingsForm"), "SettingsForm.tsx");
  const saved = [];
  let finish;
  let fail = false;
  render(
    h(SettingsForm, {
      onSave: async (settings) => {
        saved.push(settings);
        if (fail) throw new Error("Private server diagnostics");
        await new Promise((resolve) => {
          finish = resolve;
        });
      },
    }),
  );
  assert.equal(screen.getByRole("button", { name: "Save settings" }).disabled, true);
  fireEvent.change(screen.getByLabelText("Workspace name"), { target: { value: " " } });
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  assert.equal(saved.length, 0);
  assert.equal(document.activeElement, screen.getByLabelText("Workspace name"));
  assert.equal(screen.getByLabelText("Workspace name").getAttribute("aria-invalid"), "true");
  fireEvent.change(screen.getByLabelText("Workspace name"), {
    target: { value: " Team library " },
  });
  fireEvent.change(screen.getByLabelText("Notification email"), { target: { value: "invalid" } });
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  assert.equal(document.activeElement, screen.getByLabelText("Notification email"));
  fireEvent.change(screen.getByLabelText("Notification email"), {
    target: { value: " team@example.test " },
  });
  fireEvent.change(screen.getByLabelText("Digest frequency"), { target: { value: "daily" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "Receive activity notifications" }));
  assert.equal(screen.getByLabelText("Digest frequency").disabled, true);
  assert.equal(screen.getByLabelText("Digest frequency").value, "daily");
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  fireEvent.submit(screen.getByLabelText("Workspace name").form);
  assert.equal(saved.length, 1);
  assert.equal(screen.getByLabelText("Workspace name").matches(":disabled"), true);
  await act(async () => finish());
  assert.deepEqual(saved[0], {
    workspace: "Team library",
    email: "team@example.test",
    digest: "daily",
    notifications: false,
  });
  assert.match(screen.getByRole("status").textContent, /Settings saved/);
  fireEvent.change(screen.getByLabelText("Workspace name"), { target: { value: "Unsaved" } });
  fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));
  assert.equal(screen.getByLabelText("Workspace name").value, "Team library");
  fail = true;
  fireEvent.change(screen.getByLabelText("Workspace name"), { target: { value: "Retry draft" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save settings" })));
  assert.equal(screen.getByLabelText("Workspace name").value, "Retry draft");
  assert.match(screen.getByRole("alert").textContent, /changes are retained/);
  assert.doesNotMatch(screen.getByRole("alert").textContent, /Private server/);
});

test("confirmation cancels, prevents repeated pending deletion, recovers failures, and focuses the surviving result", async () => {
  const {
    exports: { DestructiveConfirmation },
  } = await example(runnableSource("DestructiveConfirmation"), "DestructiveConfirmation.tsx");
  const deleted = [];
  let finish;
  let fail = true;
  render(
    h(DestructiveConfirmation, {
      onDelete: async (id) => {
        deleted.push(id);
        if (fail) throw new Error("Private server diagnostics");
        await new Promise((resolve) => {
          finish = resolve;
        });
      },
    }),
  );
  const trigger = screen.getByRole("button", { name: "Delete draft reading list" });
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog", { name: "Delete draft reading list?" });
  assert.match(
    document.getElementById(dialog.getAttribute("aria-describedby")).textContent,
    /cannot be undone/,
  );
  assert.equal(document.activeElement, screen.getByRole("button", { name: "Keep list" }));
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  await act(async () => {});
  assert.equal(dialog.open, false);
  assert.equal(document.activeElement, trigger);
  assert.deepEqual(deleted, []);
  fireEvent.click(trigger);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirm delete" })));
  assert.equal(dialog.open, true);
  assert.match(screen.getByRole("alert").textContent, /Try again or keep/);
  fail = false;
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  fireEvent.click(screen.getByRole("button", { name: "Deleting list..." }));
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  assert.equal(dialog.open, true);
  assert.equal(screen.getByRole("button", { name: "Keep list" }).disabled, true);
  assert.deepEqual(deleted, ["draft-reading-list", "draft-reading-list"]);
  await act(async () => finish());
  assert.equal(dialog.open, false);
  assert.equal(screen.queryByRole("button", { name: "Delete draft reading list" }), null);
  assert.equal(document.activeElement, screen.getByRole("status"));
  fireEvent.click(screen.getByRole("button", { name: "Reset demo" }));
  assert.ok(screen.getByRole("button", { name: "Delete draft reading list" }));
});

test("the documented form validates, submits trimmed values, and preserves drafts on failure", async () => {
  const {
    exports: { ContactForm },
  } = await example(blocks[0], "ContactForm.tsx");
  const saved = [];
  let finish;
  let fail = false;
  render(
    h(ContactForm, {
      onSave: async (contact) => {
        saved.push(contact);
        if (fail) throw new Error("Please retry saving.");
        await new Promise((resolve) => {
          finish = resolve;
        });
      },
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Save contact" }));
  assert.equal(saved.length, 0);
  assert.equal(document.activeElement, screen.getByLabelText("Name"));
  assert.equal(screen.getByLabelText("Name").getAttribute("aria-invalid"), "true");
  const descriptions = screen.getByLabelText("Name").getAttribute("aria-describedby").split(" ");
  assert.equal(descriptions.length, 2);
  assert.ok(descriptions.every((id) => document.getElementById(id)));
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: " Ada " } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: " ada@example.test " } });
  fireEvent.click(screen.getByRole("button", { name: "Save contact" }));
  assert.equal(
    screen.getByRole("button", { name: "Saving contact..." }).matches(":disabled"),
    true,
  );
  await act(async () => finish());
  assert.deepEqual(saved, [{ name: "Ada", email: "ada@example.test" }]);
  assert.equal(screen.getByRole("status").textContent, "Contact saved.");
  fail = true;
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save contact" })));
  assert.equal(screen.getByRole("alert").textContent, "Please retry saving.");
  assert.equal(screen.getByLabelText("Name").value, " Ada ");
});

test("the documented table sorts numbers, reverses direction, and does not mutate input", async () => {
  const {
    exports: { InvoiceTable },
  } = await example(runnableSource("InvoiceTable"), "InvoiceTable.tsx");
  const invoices = Object.freeze([
    Object.freeze({ id: "b", customer: "Zed", total: 2 }),
    Object.freeze({ id: "a", customer: "Ada", total: 10 }),
    Object.freeze({ id: "c", customer: "Zed", total: 2 }),
  ]);
  const view = render(h(InvoiceTable, { invoices, locale: "en-US" }));
  const customers = () =>
    [...view.container.querySelectorAll("tbody th")].map((th) => th.textContent);
  assert.deepEqual(customers(), ["Ada", "Zed", "Zed"]);
  fireEvent.click(screen.getByRole("button", { name: "Total" }));
  assert.deepEqual(customers(), ["Zed", "Zed", "Ada"]);
  assert.equal(
    screen.getByRole("columnheader", { name: /Total/ }).getAttribute("aria-sort"),
    "ascending",
  );
  fireEvent.click(screen.getByRole("button", { name: "Sort total descending" }));
  assert.deepEqual(customers(), ["Ada", "Zed", "Zed"]);
  fireEvent.click(screen.getByRole("button", { name: "Sort customer descending" }));
  assert.deepEqual(customers(), ["Zed", "Zed", "Ada"]);
  assert.equal(view.container.querySelectorAll("th th").length, 0);
  view.rerender(h(InvoiceTable, { invoices: [], locale: "en-US" }));
  assert.ok(screen.getByText("No invoices available."));
});

test("the documented table formats totals and orders customers in the application's locale", async () => {
  const {
    exports: { InvoiceTable },
  } = await example(runnableSource("InvoiceTable"), "InvoiceTable.tsx");
  const invoices = [
    { id: "a", customer: "Örjan", total: 1234.5 },
    { id: "b", customer: "Zed", total: 2 },
  ];
  const view = render(h(InvoiceTable, { invoices, locale: "sv-SE" }));
  const rows = () =>
    [...view.container.querySelectorAll("tbody tr")].map((row) => [
      row.querySelector("th").textContent,
      row.querySelector("td").textContent,
    ]);
  const swedish = new Intl.NumberFormat("sv-SE", { style: "currency", currency: "USD" });
  // Swedish orders Ö after Z; English orders it with O.
  assert.deepEqual(rows(), [
    ["Zed", swedish.format(2)],
    ["Örjan", swedish.format(1234.5)],
  ]);
  view.rerender(h(InvoiceTable, { invoices, locale: "en-US" }));
  assert.deepEqual(rows(), [
    ["Örjan", "$1,234.50"],
    ["Zed", "$2.00"],
  ]);
});

test("the documented filters compose search, removable zero counts, reset, and mounted disclosure state", async () => {
  const {
    exports: { DocumentFilters },
  } = await example(runnableSource("DocumentFilters"), "DocumentFilters.tsx");
  render(
    h(DocumentFilters, {
      documents: [
        { id: "g", title: "Getting started", category: "guide" },
        { id: "r", title: "API reference", category: "reference" },
      ],
    }),
  );
  fireEvent.click(screen.getByRole("checkbox", { name: /Guides/ }));
  assert.equal(screen.getByRole("status").textContent, "1 document found");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "API" } });
  const selected = screen.getByRole("checkbox", { name: /Guides/ });
  assert.equal(selected.checked, true);
  assert.equal(selected.disabled, false);
  assert.ok(screen.getByText("No matching documents."));
  fireEvent.click(screen.getByRole("button", { name: "Show filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Close filters" }));
  assert.equal(selected.checked, true);
  assert.equal(document.activeElement, screen.getByRole("button", { name: "Show filters" }));
  fireEvent.click(selected);
  assert.equal(screen.getByRole("status").textContent, "1 document found");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  fireEvent.click(screen.getByRole("checkbox", { name: /References/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /All categories/ }));
  assert.equal(screen.getByRole("status").textContent, "2 documents found");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "  API  " } });
  assert.equal(screen.getByRole("status").textContent, "1 document found");
  fireEvent.click(screen.getByRole("button", { name: "Clear search and filters" }));
  assert.equal(screen.getByRole("searchbox").value, "");
  assert.equal(screen.getByRole("status").textContent, "2 documents found");
});

test("the documented SSR entries bootstrap before CSS and hydrate a saved dark preference without errors", async () => {
  const config = await example(blocks[3], "theme-config.ts");
  const app = await example(blocks[4], "App.tsx", { "./theme-config": config.url });
  const server = await example(blocks[5], "server.tsx", {
    "./App": app.url,
    "./theme-config": config.url,
  });
  const originalWindow = globalThis.window;
  let html;
  try {
    delete globalThis.window;
    html = server.exports.renderDocument({
      nonce: "test-nonce",
      cssHref: "/assets/theme.css",
      clientSrc: "/assets/client.js",
    });
  } finally {
    globalThis.window = originalWindow;
  }
  const page = new dom.window.DOMParser().parseFromString(html, "text/html");
  assert.equal(page.querySelectorAll("#root select").length, 0);
  const bootstrap = page.querySelector("head script");
  assert.equal(bootstrap.getAttribute("nonce"), "test-nonce");
  assert.ok(html.indexOf(bootstrap.textContent) < html.indexOf('rel="stylesheet"'));
  document.body.innerHTML = page.body.innerHTML;
  window.localStorage.setItem(config.exports.storageKey, "dark");
  window.eval(bootstrap.textContent);
  assert.equal(document.documentElement.dataset.theme, "dark");
  const { hydrateRoot } = await import("react-dom/client");
  const errors = [];
  let root;
  await act(async () => {
    root = hydrateRoot(document.getElementById("root"), h(app.exports.App), {
      onRecoverableError: (error) => errors.push(error),
    });
  });
  assert.deepEqual(errors, []);
  assert.equal(screen.getByLabelText("Appearance").value, "dark");
  fireEvent.change(screen.getByLabelText("Appearance"), { target: { value: "light" } });
  assert.equal(window.localStorage.getItem(config.exports.storageKey), "light");
  assert.equal(document.documentElement.dataset.theme, "light");
  await act(async () => root.unmount());
  // Capture the real root so the documented client entry can be cleaned up.
  document.body.innerHTML = page.body.innerHTML;
  const clientWrapper = `import { hydrateRoot as hydrate } from "${import.meta.resolve("react-dom/client")}";
    export function hydrateRoot(...args) { return globalThis.__recipeRoot = hydrate(...args); }`;
  await act(async () =>
    example(blocks[6], "client.tsx", {
      "./App": app.url,
      "./theme-config": config.url,
      "react-dom/client": `data:text/javascript;base64,${Buffer.from(clientWrapper).toString("base64")}`,
    }),
  );
  assert.equal(screen.getByLabelText("Appearance").value, "light");
  await act(async () => globalThis.__recipeRoot.unmount());
  delete globalThis.__recipeRoot;
});
