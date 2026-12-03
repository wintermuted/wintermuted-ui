import assert from "node:assert/strict";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { site } from "../packages/showcase/src/site.config.mjs";
import { documentationSearchIndex, docsSearchPlugin } from "../packages/showcase/src/templates/docs-search.mjs";
import { prepareArticles, searchArticles } from "../packages/showcase/src/examples/docs-search.js";
import { navigationIcons } from "../packages/showcase/src/navigation-icons.mjs";

const pagesRoot = fileURLToPath(new URL("../packages/showcase/src/pages/", import.meta.url));
const index = documentationSearchIndex(site, pagesRoot);
const articles = prepareArticles(index);

test("search indexes every registered article's full text without shared navigation or executable content", () => {
  const expected = site.pages.filter(page => !["home", "standalone"].includes(page.layout));
  assert.deepEqual(index.map(article => article.url), expected.map(page => `./${page.file}`));
  const buttons = index.find(article => article.title === "Buttons");
  assert.match(buttons.text, /Danger text on a soft danger surface/);
  assert.match(buttons.headings, /Variants/);
  assert.doesNotMatch(buttons.text, /Toggle page navigation|Filter pages|Source file:|Prism\.highlight/);
  assert.ok(index.every(article => article.text.length > 0));
  const previewReference = index.find(article => article.url === "./reference-code-preview.html");
  assert.match(previewReference.text, /CodePreview does not generate matching source/);
  assert.match(previewReference.headings, /Keyboard and accessibility/);
  assert.doesNotMatch(previewReference.text, /Toggle page navigation|Filter pages/);
  assert.ok(index.every(article => article.section && Object.hasOwn(navigationIcons, article.icon)));
  assert.deepEqual([buttons.section, buttons.icon], ["Inputs and Actions", "sliders"]);
  const layout = index.find(article => article.url === "./layout-topnav.html");
  assert.deepEqual([layout.section, layout.icon], ["Layout", "layout"]);
  const recipes = index.find(article => article.url === "./recipes.html");
  assert.deepEqual([recipes.section, recipes.icon], ["Examples", "panels"]);
  const blog = index.find(article => article.url === "./blog.html");
  assert.deepEqual([blog.section, blog.icon], ["Blog", "newspaper"]);
  const about = index.find(article => article.url === "./about.html");
  assert.deepEqual([about.section, about.icon], ["About", "book"]);
  assert.match(about.headings, /The library.*Design philosophy.*Architecture/);
  assert.equal(searchArticles(articles, "framework-independent")[0].url, "./about.html");
  const architecture = index.find(article => article.url === "./architecture.html");
  assert.deepEqual([architecture.section, architecture.icon], ["About", "book"]);
  assert.match(architecture.headings, /Package boundaries.*Theme initialization/);
  for (const prefix of ["/showcase/", "/repo/previews/pr-47/showcase/", "/repo/releases/showcase-1.0.0/showcase/"]) {
    for (const article of index) {
      assert.equal(new URL(article.url, `https://example.test${prefix}cards.html`).pathname, `${prefix}${article.url.slice(2)}`);
    }
  }
});

test("fuzzy article search prioritizes titles and handles typos, prefixes and full-content queries", () => {
  for (const query of ["buttons", "BUTONS", "butotns"]) {
    assert.equal(searchArticles(articles, query)[0].title, "Buttons", query);
  }
  for (const query of ["butt", "butttons"]) {
    assert.equal(searchArticles(articles, query)[0].title, "Button Reference", query);
    assert.ok(searchArticles(articles, query).slice(0, 2).some(article => article.title === "Buttons"), query);
  }
  assert.equal(searchArticles(articles, "instalation")[0].title, "Installation");
  assert.equal(searchArticles(articles, "soft danger surface")[0].title, "Buttons");
  assert.equal(searchArticles(articles, "destructive zzzxxyqq").length, 0);
  assert.equal(searchArticles(articles, "zzzxxyqq").length, 0);
  assert.deepEqual(searchArticles(articles, "  --  "), []);
  assert.deepEqual(searchArticles(articles, ""), []);
  const sample = prepareArticles([
    { title: "Caf\u00e9", headings: "Guide", text: "R\u00e9sum\u00e9 integration", url: "./cafe.html" },
    { title: "Other", headings: "Buttons", text: "A cafe guide", url: "./other.html" },
  ]);
  assert.equal(searchArticles(sample, "cafe CAFE")[0].title, "Caf\u00e9");
  assert.equal(searchArticles(sample, "resume")[0].title, "Caf\u00e9");
  assert.equal(searchArticles(sample, "butons")[0].title, "Other");
});

test("the development endpoint and static output share an automatically generated index", () => {
  const plugin = docsSearchPlugin(site, pagesRoot);
  let middleware;
  let invalidate;
  plugin.configureServer({
    config: { base: "/preview/showcase/" },
    watcher: { on(event, handler) { assert.equal(event, "change"); invalidate = handler; } },
    middlewares: { use(handler) { middleware = handler; } },
  });
  let nextCalled = false;
  middleware({ url: "/other.json" }, {}, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  const response = {
    setHeader() {},
    end(value) { this.body = value; },
  };
  middleware({ url: "/preview/showcase/search-index.json" }, response, error => { throw error; });
  assert.deepEqual(JSON.parse(response.body), index);
  invalidate(join(pagesRoot, "inputs", "buttons.html"));
  const emitted = [];
  plugin.generateBundle.call({ emitFile(asset) { emitted.push(asset); } });
  assert.equal(emitted[0].fileName, "search-index.json");
  assert.deepEqual(JSON.parse(emitted[0].source), index);
});
