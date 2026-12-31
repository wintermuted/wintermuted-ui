import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer as createHttpServer } from "node:http";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { site } from "../packages/showcase/src/site.config.mjs";
import {
  documentationSearchAssets,
  documentationSearchIndex,
  docsSearchPlugin,
  searchIndexBudgets,
  validateSearchRecords,
} from "../packages/showcase/src/templates/docs-search.mjs";
import { agentDocumentation } from "../packages/showcase/src/templates/agent-docs.mjs";
import {
  initDocsSearch,
  prepareArticles,
  searchArticles,
} from "../packages/showcase/src/examples/docs-search.js";
import { navigationIcons } from "../packages/showcase/src/navigation-icons.mjs";
import { renderPage } from "../packages/showcase/src/templates/layout.mjs";
import { JSDOM } from "jsdom";

const pagesRoot = fileURLToPath(new URL("../packages/showcase/src/pages/", import.meta.url));
const index = documentationSearchIndex(site, pagesRoot);
const articles = prepareArticles(index);

test("search indexes every registered article's full text without shared navigation or executable content", () => {
  const expected = site.pages.filter(
    (page) => !["home", "standalone"].includes(page.layout) && !page.file.startsWith("reference-"),
  );
  assert.deepEqual(
    index.filter((article) => article.kind === "page").map((article) => article.url),
    expected.map((page) => `./${page.file}`).sort(),
  );
  const buttons = index.find((article) => article.title === "Buttons");
  assert.match(buttons.text, /Danger text on a soft danger surface/);
  assert.match(buttons.headings, /Variants/);
  assert.doesNotMatch(
    buttons.text,
    /Toggle page navigation|Filter pages|Source file:|Prism\.highlight/,
  );
  assert.ok(index.every((article) => article.text.length > 0));
  const previewReference = index.find((article) => article.id === "component:CodePreview");
  assert.match(previewReference.text, /CodePreview does not generate matching source/);
  assert.match(previewReference.headings, /Keyboard and accessibility/);
  assert.doesNotMatch(previewReference.text, /Toggle page navigation|Filter pages/);
  assert.doesNotMatch(
    index.find((article) => article.url === "./code-block.html").text,
    /CodePreview does not generate matching source/,
  );
  assert.ok(
    index.every((article) => article.section && Object.hasOwn(navigationIcons, article.icon)),
  );
  assert.deepEqual([buttons.section, buttons.icon], ["Inputs and Actions", "sliders"]);
  const layout = index.find((article) => article.url === "./layout-topnav.html");
  assert.deepEqual([layout.section, layout.icon], ["Layout", "layout"]);
  const recipes = index.find((article) => article.url === "./recipes.html");
  assert.deepEqual([recipes.section, recipes.icon], ["Examples", "panels"]);
  const blog = index.find((article) => article.url === "./blog.html");
  assert.deepEqual([blog.section, blog.icon], ["Blog", "newspaper"]);
  const about = index.find((article) => article.url === "./about.html");
  assert.deepEqual([about.section, about.icon], ["About", "book"]);
  assert.match(about.headings, /The library.*Design philosophy.*Architecture/);
  assert.equal(searchArticles(articles, "framework-independent")[0].url, "./about.html");
  const architecture = index.find((article) => article.url === "./architecture.html");
  assert.deepEqual([architecture.section, architecture.icon], ["About", "book"]);
  assert.match(architecture.headings, /Package boundaries.*Theme initialization/);
  for (const prefix of [
    "/showcase/",
    "/repo/previews/pr-47/showcase/",
    "/repo/releases/showcase-1.0.0/showcase/",
  ]) {
    for (const article of index) {
      const target = new URL(article.url, `https://example.test${prefix}cards.html`);
      assert.equal(`${target.pathname}${target.hash}`, `${prefix}${article.url.slice(2)}`);
    }
  }
});

test("fuzzy article search prioritizes titles and handles typos, prefixes and full-content queries", () => {
  for (const query of ["buttons", "BUTONS", "butotns"]) {
    assert.equal(searchArticles(articles, query)[0].title, "Buttons", query);
  }
  for (const query of ["butt", "butttons"]) {
    assert.equal(searchArticles(articles, query)[0].title, "Button", query);
    assert.equal(searchArticles(articles, query)[0].url, "./buttons.html#react-button", query);
  }
  assert.equal(searchArticles(articles, "instalation")[0].title, "Installation");
  assert.equal(searchArticles(articles, "soft danger surface")[0].title, "Buttons");
  assert.equal(searchArticles(articles, "destructive zzzxxyqq").length, 0);
  assert.equal(searchArticles(articles, "zzzxxyqq").length, 0);
  assert.deepEqual(searchArticles(articles, "  --  "), []);
  assert.deepEqual(searchArticles(articles, ""), []);
  const sample = prepareArticles([
    {
      title: "Caf\u00e9",
      headings: "Guide",
      text: "R\u00e9sum\u00e9 integration",
      url: "./cafe.html",
    },
    { title: "Other", headings: "Buttons", text: "A cafe guide", url: "./other.html" },
  ]);
  assert.equal(searchArticles(sample, "cafe CAFE")[0].title, "Caf\u00e9");
  assert.equal(searchArticles(sample, "resume")[0].title, "Caf\u00e9");
  assert.equal(searchArticles(sample, "butons")[0].title, "Other");
});

test("exact canonical names outrank title and content hits without dropping fuzzy discovery", () => {
  for (const name of ["Button", "FieldGroup", "MultiSelect"]) {
    assert.equal(searchArticles(articles, name)[0].component.name, name);
  }
  assert.equal(searchArticles(articles, "--wm-layer-tooltip")[0].url, "./agent-docs/theme.md");
  assert.ok(
    searchArticles(articles, "SSR").some((article) => article.url === "./installation.html"),
  );
  assert.ok(
    searchArticles(articles, "hydration mismatch").some(
      (article) => article.url === "./agent-docs/recipes/dark-mode-ssr.md",
    ),
  );
  assert.ok(
    searchArticles(articles, "Build a complete settings form").some(
      (article) => article.kind === "recipe",
    ),
  );
  const fixtures = prepareArticles([
    {
      title: "Other",
      component: { name: "FieldGroup" },
      headings: "",
      text: "",
      url: "./reference-field-group.html",
    },
    { title: "FieldGroup", headings: "", text: "FieldGroup", url: "./forms.html" },
  ]);
  assert.equal(searchArticles(fixtures, "FieldGroup")[0].url, "./reference-field-group.html");
  assert.deepEqual(
    searchArticles(fixtures, "FieldGroup"),
    searchArticles([...fixtures].reverse(), "FieldGroup"),
  );
});

test("dedicated and popover search share one form while static navigation remains available", () => {
  const render = (file) =>
    new JSDOM(
      renderPage(
        readFileSync(
          resolve(pagesRoot, site.pages.find((page) => page.file === file).source),
          "utf8",
        ),
        file,
        site,
      ),
    );
  const page = render("search.html"),
    docs = render("cards.html");
  try {
    for (const dom of [page, docs]) {
      const document = dom.window.document;
      assert.equal(document.querySelectorAll("#docs-search-panel").length, 1);
      assert.equal(
        document.querySelector("#docs-search-form").getAttribute("action"),
        "./search.html",
      );
      assert.equal(document.querySelector("#docs-search-query").name, "q");
      assert.equal(
        document.querySelector("#docs-search-status").getAttribute("aria-live"),
        "polite",
      );
      assert.equal(
        document.querySelector("#docs-search-fallback").getAttribute("href"),
        "./search.html",
      );
      assert.equal(document.querySelector("#docs-search-fallback").hidden, false);
      for (const selector of ["#docs-search-fallback", "#docs-search-trigger"]) {
        const control = document.querySelector(selector);
        assert.equal(control.getAttribute("aria-label"), control.querySelector("span").textContent);
      }
    }
    assert.equal(
      page.window.document.querySelector("#docs-search-panel").hasAttribute("popover"),
      false,
    );
    assert.equal(
      docs.window.document.querySelector("#docs-search-panel").hasAttribute("popover"),
      true,
    );
    assert.ok(page.window.document.querySelector('a[href="./components.html"]'));
    assert.ok(page.window.document.querySelector('a[href="./llms.txt"]'));
  } finally {
    page.window.close();
    docs.window.close();
  }
});

test("search rejects malformed kinds before caching and retries with legacy records", async () => {
  const page = site.pages.find((page) => page.file === "search.html");
  const html = renderPage(readFileSync(resolve(pagesRoot, page.source), "utf8"), page.file, site);
  for (const kind of [{ toString: null }, "toString", "unsupported", 42, null]) {
    const dom = new JSDOM(html, {
      url: "https://example.test/preview/showcase/search.html?q=Buttons",
    });
    try {
      let requests = 0;
      const legacy = {
        title: "Buttons",
        headings: "",
        text: "Buttons",
        section: "Inputs and Actions",
        icon: "sliders",
        url: "./buttons.html",
      };
      dom.window.fetch = async () => ({
        ok: true,
        json: async () => [requests++ ? legacy : { ...legacy, kind }],
      });
      initDocsSearch(dom.window.document, dom.window);
      await delay(0);
      assert.match(
        dom.window.document.querySelector("#docs-search-status").textContent,
        /Invalid documentation index/,
      );
      assert.equal(dom.window.document.querySelectorAll("#docs-search-results a").length, 0);
      dom.window.document.querySelector("#docs-search-retry").click();
      await delay(0);
      assert.equal(requests, 2);
      assert.match(
        dom.window.document.querySelector("#docs-search-results small").textContent,
        /^Article/,
      );
      assert.equal(dom.window.document.querySelector("#docs-search-query").value, "Buttons");
    } finally {
      dom.window.close();
    }
  }
});

test("the development endpoint and static output share an automatically generated index", () => {
  const plugin = docsSearchPlugin(site, pagesRoot);
  let middleware;
  let invalidate;
  plugin.configureServer({
    config: { base: "/preview/showcase/" },
    watcher: {
      on(event, handler) {
        assert.ok(["change", "add", "unlink"].includes(event));
        invalidate = handler;
      },
      add(paths) {
        assert.deepEqual(
          paths,
          [resolve(pagesRoot, "../../../../docs"), resolve(pagesRoot, "../../../../packages")].map(
            (path) => path.replaceAll("\\", "/"),
          ),
        );
      },
    },
    middlewares: {
      use(handler) {
        middleware = handler;
      },
    },
  });
  let nextCalled = false;
  middleware({ url: "/other.json" }, {}, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  const response = {
    setHeader() {},
    end(value) {
      this.body = value;
    },
  };
  middleware({ url: "/preview/showcase/search-index.json" }, response, (error) => {
    throw error;
  });
  assert.deepEqual(JSON.parse(response.body), index);
  invalidate(join(pagesRoot, "inputs", "buttons.html"));
  const emitted = [];
  plugin.generateBundle.call({
    emitFile(asset) {
      emitted.push(asset);
    },
  });
  assert.equal(emitted[0].fileName, "search-index.json");
  assert.deepEqual(JSON.parse(emitted[0].source), index);
  middleware({ url: "/preview/showcase/search-index.meta.json" }, response, (error) => {
    throw error;
  });
  assert.equal(response.body, emitted[1].source);
  middleware({ method: "HEAD", url: "/preview/showcase/search-index.json" }, response, (error) => {
    throw error;
  });
  assert.equal(response.body, undefined);
});

test(
  "external Markdown and token edits invalidate both cached assets in a real Vite watcher",
  { timeout: 120000 },
  async (t) => {
    const { createServer } = await import("vite");
    const root = mkdtempSync(join(tmpdir(), "wm-search-watch-"));
    let server, http;
    t.after(async () => {
      if (http) await new Promise((resolve) => http.close(resolve));
      await server?.close();
      rmSync(root, { recursive: true, force: true });
    });
    const repository = resolve(pagesRoot, "../../../..");
    for (const path of [
      "docs",
      "packages/ui-theme",
      "packages/ui-react",
      "packages/ui-react-select",
      "packages/ui-lucide",
      "packages/ui-prism",
      "packages/ui-mermaid",
      "packages/ui-react-lucide",
      "packages/ui-react-prism",
      "packages/ui-react-mermaid",
      "packages/ui-app-switcher",
      "packages/showcase/package.json",
      "packages/showcase/src/pages",
      "packages/showcase/src/examples",
      "packages/storybook/src/stories",
    ]) {
      cpSync(resolve(repository, path), resolve(root, path), { recursive: true });
    }
    execFileSync("git", ["init", "--quiet"], { cwd: root });
    execFileSync(
      "git",
      [
        "-c",
        "user.name=Test",
        "-c",
        "user.email=test@example.invalid",
        "commit",
        "--allow-empty",
        "--quiet",
        "-m",
        "fixture",
      ],
      { cwd: root },
    );
    server = await createServer({
      configFile: false,
      root: resolve(root, "packages/showcase/src"),
      base: "/preview/showcase/",
      plugins: [docsSearchPlugin(site, resolve(root, "packages/showcase/src/pages"))],
      server: { middlewareMode: true, watch: { usePolling: true, interval: 50 } },
      optimizeDeps: { noDiscovery: true },
    });
    const sources = [
      ["docs/recipes.md", "externalrecipewatchmarker"],
      ["docs/customization.md", "externalcustomizationwatchmarker"],
      ["packages/ui-theme/README.md", "externalthemewatchmarker"],
      ["packages/ui-theme/styles/tokens.css", "--wm-external-watch-marker"],
    ];
    const registered = (file) =>
      Object.entries(server.watcher.getWatched()).some(
        ([directory, files]) =>
          resolve(directory) === dirname(resolve(root, file)) && files.includes(basename(file)),
      );
    const deadline = Date.now() + 10000;
    while (!sources.every(([file]) => registered(file))) {
      assert.ok(Date.now() < deadline, "External search sources must be registered before edits");
      await delay(25);
    }
    http = createHttpServer(server.middlewares);
    http.listen(0, "127.0.0.1");
    await once(http, "listening");
    const request = async (filename) => {
      const response = await fetch(
        `http://127.0.0.1:${http.address().port}/preview/showcase/${filename}`,
      );
      assert.equal(response.status, 200);
      return response.text();
    };
    let previous = await request("search-index.json");
    let metadata = JSON.parse(await request("search-index.meta.json"));
    assert.equal(metadata.index.sha256, createHash("sha256").update(previous).digest("hex"));
    for (const [file, marker] of sources) {
      const path = resolve(root, file);
      const changed = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          server.watcher.off("change", handler);
          reject(new Error(`No watcher change: ${file}`));
        }, 10000);
        function handler(changedPath) {
          if (changedPath.replaceAll("\\", "/") !== path.replaceAll("\\", "/")) return;
          clearTimeout(timeout);
          server.watcher.off("change", handler);
          resolve();
        }
        server.watcher.on("change", handler);
      });
      const original = readFileSync(path, "utf8");
      const content = file.endsWith(".css")
        ? `${original}\n:root { ${marker}: red; }\n`
        : file === "docs/recipes.md"
          ? original.replace(
              "## Build a complete settings form",
              `## Build a complete settings form\n\n${marker}`,
            )
          : original.replace(/^(# .+)$/m, `$1 ${marker}`);
      assert.notEqual(content, original, file);
      writeFileSync(path, content);
      await changed;
      const current = await request("search-index.json");
      assert.ok(current.includes(marker), file);
      assert.notEqual(current, previous, file);
      const refreshed = JSON.parse(await request("search-index.meta.json"));
      assert.notEqual(refreshed.index.sha256, metadata.index.sha256, file);
      assert.equal(refreshed.index.sha256, createHash("sha256").update(current).digest("hex"));
      previous = current;
      metadata = refreshed;
    }
  },
);

test("canonical component imports, leaf recipes and token declarations are included once", () => {
  const documents = agentDocumentation();
  const catalog = JSON.parse(documents.get("agent-docs/component-catalog.json"));
  for (const component of catalog.components) {
    const records = index.filter((record) => record.id === `component:${component.name}`);
    assert.equal(records.length, 1, component.name);
    assert.deepEqual(records[0].component, {
      name: component.name,
      package: component.package,
      importPath: component.importPath,
    });
    assert.equal(
      records[0].url,
      `./${component.reference.guideFile}#${component.reference.anchor}`,
    );
    assert.ok(!index.some((record) => record.url === `./${component.reference.file}`));
    assert.ok(
      !index.some((record) => record.url === `./agent-docs/components/${component.name}.md`),
    );
  }
  const recipes = [...documents.keys()].filter((file) => file.startsWith("agent-docs/recipes/"));
  assert.equal(index.filter((record) => record.kind === "recipe").length, recipes.length);
  assert.ok(recipes.every((file) => index.some((record) => record.url === `./${file}`)));
  assert.ok(!index.some((record) => record.url === "./agent-docs/recipes.md"));
  const theme = index.find((record) => record.url === "./agent-docs/theme.md");
  const tokens = readFileSync(
    resolve(pagesRoot, "../../../ui-theme/styles/tokens.css"),
    "utf8",
  ).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual(
    theme.tokenNames,
    [...new Set([...tokens.matchAll(/(--wm-[\w-]+)\s*:/g)].map((match) => match[1]))].sort(),
  );
  for (const [, token] of tokens.matchAll(/(--wm-[\w-]+)\s*:/g))
    assert.ok(theme.text.includes(token), token);
  assert.ok(
    index.every((record) => !/AGENTS\.md|docs\/adr|releases\.md|llms\.txt/.test(record.source)),
  );
});

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "wm-search-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const pages = join(root, "packages/showcase/src/pages");
  mkdirSync(pages, { recursive: true });
  mkdirSync(join(root, "packages/ui-theme/styles"), { recursive: true });
  writeFileSync(
    join(root, "packages/ui-theme/styles/tokens.css"),
    ":root { --wm-fixture-token: red; }",
  );
  writeFileSync(
    join(pages, "article.html"),
    `<main class="docs-main"><h1 id="intro">Fixture article</h1>
    <nav>Duplicate chrome</nav><script>secretScript()</script><p>Consumer instructions.</p></main>`,
  );
  const documentation = {
    kind: "source",
    sourceRevision: "a".repeat(40),
    sourceDirty: false,
    packages: { "@wintermuted/ui-theme": { version: "1.0.0" } },
  };
  const documents = new Map([
    ["agent-docs/documentation.json", JSON.stringify(documentation)],
    ["agent-docs/component-catalog.json", JSON.stringify({ documentation, components: [] })],
    ["agent-docs/recipes/fixture.md", "# Fixture recipe\n\nApplication-owned behavior."],
    ["agent-docs/theme.md", "# Theme\n\nSemantic tokens."],
    ["agent-docs/customization.md", "# Customization\n\nConsumer scope."],
    [
      "llms.txt",
      "[Recipe](./agent-docs/recipes/fixture.md)\n[Theme](./agent-docs/theme.md)\n[Customization](./agent-docs/customization.md)",
    ],
  ]);
  const config = {
    pages: [
      { file: "article.html", source: "article.html", label: "Fixture" },
      { file: "mock.html", source: "missing-mock.html", layout: "standalone" },
      { file: "home.html", source: "missing-home.html", layout: "home" },
    ],
    navigation: [{ label: "Guide", icon: "book", items: ["article.html"] }],
  };
  return { pages, config, documents };
}

test("Markdown comment removal preserves word boundaries without assembling new markup delimiters", (t) => {
  const { pages, config, documents } = fixture(t);
  documents.set(
    "agent-docs/recipes/fixture.md",
    "# Fixture recipe\n\nleft<!-- hidden -->right\n<!<!-- hidden -->--><b>literal</b>",
  );
  const recipe = documentationSearchIndex(config, pages, documents).find(
    (record) => record.kind === "recipe",
  );
  assert.match(recipe.text, /left right/);
  assert.match(recipe.text, /<! --><b>literal<\/b>/);
  assert.doesNotMatch(recipe.text, /hidden|<!--|leftright/);
});

test("generation is byte-deterministic across input ordering and enforces measured size limits", (t) => {
  const { pages, config, documents } = fixture(t);
  const first = documentationSearchAssets(config, pages, documents);
  const reversed = documentationSearchAssets(
    { ...config, pages: config.pages.toReversed() },
    pages,
    new Map([...documents].reverse()),
  );
  assert.deepEqual(first, reversed);
  const records = JSON.parse(first.get("search-index.json"));
  assert.doesNotMatch(
    records.find((record) => record.kind === "page").text,
    /Duplicate chrome|secretScript/,
  );
  assert.match(
    records.find((record) => record.url === "./agent-docs/theme.md").text,
    /--wm-fixture-token/,
  );
  const source = documentationSearchAssets(site, pagesRoot).get("search-index.json");
  assert.ok(Buffer.byteLength(source) <= searchIndexBudgets.raw);
  assert.ok(gzipSync(source).length <= searchIndexBudgets.gzip);
  const meta = JSON.parse(first.get("search-index.meta.json"));
  assert.equal(
    meta.index.sha256,
    createHash("sha256").update(first.get("search-index.json")).digest("hex"),
  );
  assert.equal(meta.documentation.sourceRevision, "a".repeat(40));
  writeFileSync(
    join(pages, "article.html"),
    `<main class="docs-main"><h1>Oversized</h1><p>${"large ".repeat(searchIndexBudgets.raw)}</p></main>`,
  );
  assert.throws(() => documentationSearchAssets(config, pages, documents), /raw index .* exceeds/);
  const noise = Array.from({ length: 6000 }, (_, i) =>
    createHash("sha256").update(String(i)).digest("hex"),
  ).join("");
  writeFileSync(
    join(pages, "article.html"),
    `<main class="docs-main"><h1>Incompressible</h1><p>${noise}</p></main>`,
  );
  assert.throws(() => documentationSearchAssets(config, pages, documents), /gzip index .* exceeds/);
});

test("malformed required content and missing canonical destinations fail generation explicitly", (t) => {
  const { pages, config, documents } = fixture(t);
  const missingRecipe = new Map(documents);
  missingRecipe.delete("agent-docs/recipes/fixture.md");
  assert.throws(
    () => documentationSearchIndex(config, pages, missingRecipe),
    /Missing generated recipe:/,
  );
  const wrongIdentity = new Map(documents);
  wrongIdentity.set(
    "agent-docs/documentation.json",
    JSON.stringify({ kind: "release", sourceRevision: "b".repeat(40), packages: { fixture: {} } }),
  );
  assert.throws(
    () => documentationSearchAssets(config, pages, wrongIdentity),
    /Catalog identity mismatch/,
  );
  const withMissingComponent = new Map(documents);
  withMissingComponent.set(
    "agent-docs/component-catalog.json",
    JSON.stringify({ components: [{ name: "Missing", reference: { file: "missing.html" } }] }),
  );
  assert.throws(
    () => documentationSearchIndex(config, pages, withMissingComponent),
    /Missing component destination/,
  );
  writeFileSync(join(pages, "article.html"), "<main><h1>Wrong container</h1></main>");
  assert.throws(
    () => documentationSearchIndex(config, pages, documents),
    /Missing article content/,
  );
  writeFileSync(join(pages, "article.html"), '<main class="docs-main"><p>No heading</p></main>');
  assert.throws(() => documentationSearchIndex(config, pages, documents), /Missing headings/);
});

test("record validation rejects escapes, duplicates and unresolved fragments within each docs copy", () => {
  const base = { ...index.find((record) => record.kind === "page"), url: "./article.html#intro" };
  const destinations = new Map([["article.html", new Set(["intro"])]]);
  validateSearchRecords([base], destinations);
  for (const [url, error] of [
    ["https://example.test/article.html", /Non-local/],
    ["../article.html", /Non-local/],
    ["./missing.html", /Missing destination/],
    ["./article.html#missing", /Missing fragment/],
    ["./article.html?remote=true", /Non-local/],
  ])
    assert.throws(() => validateSearchRecords([{ ...base, url }], destinations), error);
  assert.throws(() => validateSearchRecords([base, base], destinations), /Duplicate record/);
  assert.throws(
    () => validateSearchRecords([{ ...base, title: "" }], destinations),
    /Missing title/,
  );
  assert.throws(
    () => validateSearchRecords([{ ...base, kind: "component" }], destinations),
    /Missing component name/,
  );
});
