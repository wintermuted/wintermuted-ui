import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { agentDocumentation } from "../packages/showcase/src/templates/agent-docs.mjs";
import { site } from "../packages/showcase/src/site.config.mjs";
import { renderPage } from "../packages/showcase/src/templates/layout.mjs";
import {
  initializeComponentDiscovery,
  searchComponents,
} from "../packages/showcase/src/examples/component-discovery.js";

const catalog = JSON.parse(agentDocumentation().get("agent-docs/component-catalog.json"));
const source = readFileSync(
  new URL("../packages/showcase/src/pages/foundations/components.html", import.meta.url),
  "utf8",
);
function fixture(t, path = "/repo/showcase/components.html") {
  const dom = new JSDOM(renderPage(source, "components.html", site), {
    url: `https://example.test${path}`,
  });
  t.after(() => dom.window.close());
  const document = dom.window.document;
  return {
    window: dom.window,
    document,
    input: document.getElementById("component-query"),
    status: document.getElementById("component-search-status"),
    results: document.getElementById("component-search-results"),
    retry: document.getElementById("component-search-retry"),
  };
}
const ready = (ui) => initializeComponentDiscovery(ui.window, async () => Response.json(catalog));
const enter = (ui, value) => {
  ui.input.value = value;
  ui.input.dispatchEvent(new ui.window.Event("input", { bubbles: true }));
};
const settled = () => new Promise((resolve) => setImmediate(resolve));

test("canonical intent and exact-name searches rank relevant components without substituting native Select", () => {
  for (const [query, expected] of [
    ["searchable selection", "MultiSelect"],
    ["destructive confirmation", "Dialog"],
    ["loading recovery", "LoadStatus"],
    ["Select", "Select"],
    ["multi SELECT", "MultiSelect"],
    ["multiselect", "MultiSelect"],
    ["LOADSTATUS", "LoadStatus"],
    ["Field Group", "FieldGroup"],
    ["  DESTRUCTIVE-confirmation  ", "Dialog"],
    ["loading loading recovery", "LoadStatus"],
  ]) {
    assert.equal(searchComponents(catalog.components, query)[0]?.name, expected, query);
  }
  assert.deepEqual(searchComponents(catalog.components, "  "), []);
  assert.deepEqual(searchComponents(catalog.components, "?!"), []);
  assert.deepEqual(searchComponents(catalog.components, "nonexistent quantum widget"), []);
  assert.equal(
    searchComponents(catalog.components, "searchable selection").some(
      (entry) => entry.name === "Select",
    ),
    false,
  );
});

test("intent controls expose generated imports, peer requirements, alternatives, contracts and runnable examples", async (t) => {
  const ui = fixture(t);
  await ready(ui);
  assert.match(ui.status.textContent, /Enter a component name/);
  const button = ui.document.querySelector('[data-component-intent="searchable selection"]');
  button.click();
  assert.equal(ui.document.activeElement, ui.input);
  assert.equal(ui.results.querySelector("h3").textContent, "MultiSelect");
  assert.match(
    ui.results.querySelector("code").textContent,
    /import "@wintermuted\/ui-theme\/index.css";\nimport \{ MultiSelect \} from "@wintermuted\/ui-react-select";/,
  );
  assert.match(ui.results.textContent, /Peer dependencies:.*react-select/);
  assert.match(ui.results.textContent, /Supply aria-label/);
  assert.ok(ui.results.querySelector('a[href$="components.html?q=Select"]'));
  assert.ok(ui.results.querySelector('a[href$="/agent-docs/components/MultiSelect.md"]'));
  assert.ok(ui.results.querySelector('a[href$="/react.html#searchable-selection"]'));
  assert.ok(ui.results.querySelector('a[href*="/storybook/?path=/story/"]'));
  assert.equal(new URL(ui.window.location.href).searchParams.get("q"), "searchable selection");
  ui.document.getElementById("component-search-clear").click();
  assert.equal(ui.input.value, "");
  assert.equal(ui.document.activeElement, ui.input);
  assert.equal(ui.results.children.length, 0);
  assert.equal(new URL(ui.window.location.href).searchParams.has("q"), false);
});

test("components absent from the shared React page link to their dedicated runnable examples", async (t) => {
  const ui = fixture(t);
  await ready(ui);
  for (const [name, file] of [
    ["Popover", "popover.html"],
    ["Skeleton", "loading-continuity.html"],
  ]) {
    enter(ui, name);
    const result = ui.results.querySelector("article");
    assert.equal(result.querySelector("h3").textContent, name);
    const example = [...result.querySelectorAll("a")].find((link) =>
      link.textContent.startsWith("Run example:"),
    );
    assert.equal(example.href, `https://example.test/repo/showcase/${file}`);
  }
});

test("query links and references remain in their production, preview or released documentation copy", async (t) => {
  for (const prefix of ["/repo/", "/repo/previews/pr-9/", "/repo/releases/showcase-1.0.0/"]) {
    const ui = fixture(t, `${prefix}showcase/components.html?q=destructive+confirmation#usage`);
    const requests = [];
    await initializeComponentDiscovery(ui.window, async (url) => {
      requests.push(url);
      return Response.json(catalog);
    });
    assert.deepEqual(requests, [
      `https://example.test${prefix}showcase/agent-docs/component-catalog.json`,
    ]);
    assert.equal(ui.results.querySelector("h3").textContent, "Dialog");
    const links = [...ui.results.querySelectorAll("a")];
    assert.ok(
      links.some(
        (link) => link.href === `https://example.test${prefix}showcase/recipes.html#confirmation`,
      ),
    );
    assert.ok(
      links.some((link) => link.href.startsWith(`https://example.test${prefix}storybook/`)),
    );
    enter(ui, "FilterPanel");
    assert.equal(ui.window.location.hash, "#usage");
    assert.equal(ui.results.querySelector("h3").textContent, "FilterPanel");
    const alternative = [...ui.results.querySelectorAll("a")].find(
      (link) => link.textContent === "Dialog",
    );
    assert.equal(alternative.pathname, `${prefix}showcase/components.html`);
    assert.equal(new URL(alternative.href).searchParams.get("q"), "Dialog");
  }
});

test("empty results and hostile query text remain readable text, with ordinary page links intact", async (t) => {
  const ui = fixture(t);
  await ready(ui);
  enter(ui, '<img src=x onerror="alert(1)">');
  assert.equal(ui.results.children.length, 0);
  assert.equal(ui.status.querySelector("img"), null);
  assert.match(ui.status.textContent, /No components match "<img/);
  assert.match(ui.status.textContent, /Try fewer words/);
  assert.ok(ui.document.querySelector('.component-index a[href="./forms.html"]'));
  assert.equal(ui.status.getAttribute("role"), "status");
  ui.document
    .getElementById("component-search")
    .dispatchEvent(new ui.window.Event("submit", { cancelable: true }));
  assert.equal(ui.results.children.length, 0);
});

test("failed, malformed and incomplete catalogs report a retryable failure and can recover", async (t) => {
  for (const response of [
    new Response("", { status: 503 }),
    new Response("{invalid", { headers: { "Content-Type": "application/json" } }),
    Response.json({ schemaVersion: 99, components: [] }),
    Response.json({ ...catalog, components: [{ name: "Incomplete" }] }),
  ]) {
    const ui = fixture(t);
    let recovered = false;
    await initializeComponentDiscovery(ui.window, async () =>
      recovered ? Response.json(catalog) : response.clone(),
    );
    assert.match(ui.status.textContent, /Component search is unavailable/);
    assert.equal(ui.retry.hidden, false);
    assert.equal(ui.input.disabled, true);
    recovered = true;
    ui.retry.focus();
    ui.retry.click();
    await settled();
    assert.equal(ui.input.disabled, false);
    assert.equal(ui.retry.hidden, true);
    assert.equal(ui.document.activeElement, ui.input);
    enter(ui, "loading recovery");
    assert.equal(ui.results.querySelector("h3").textContent, "LoadStatus");
  }
});

test("sealed catalogs expose pinned Storybook sources rather than claiming archived live stories", async (t) => {
  const ui = fixture(t);
  const released = structuredClone(catalog);
  released.documentation.kind = "release";
  await initializeComponentDiscovery(ui.window, async () => Response.json(released));
  enter(ui, "Dialog");
  assert.match(
    ui.results.querySelector("summary").textContent,
    /Storybook source \(not archived\)/,
  );
  assert.equal(
    ui.results.querySelector("details a").href,
    catalog.components.find((entry) => entry.name === "Dialog").stories.source,
  );
  assert.equal(ui.results.querySelector('a[href*="?path=/story/"]'), null);
});

test("the chooser is discoverable in existing navigation and keeps a no-JavaScript browsing path", (t) => {
  const ui = fixture(t);
  assert.equal(
    ui.document.querySelector('.docs-sidebar [aria-current="page"]').getAttribute("href"),
    "./components.html",
  );
  assert.ok(ui.document.querySelector("noscript"));
  assert.ok(ui.document.querySelector('a[href="./agent-docs/component-catalog.md"]'));
  assert.ok(ui.document.querySelector('label[for="component-query"]'));
  assert.ok(ui.document.querySelector('.component-index a[href="./react.html"]'));
  const home = readFileSync(
    new URL("../packages/showcase/src/pages/foundations/docs.html", import.meta.url),
    "utf8",
  );
  assert.match(home, /href="\.\/components\.html"/);
});
