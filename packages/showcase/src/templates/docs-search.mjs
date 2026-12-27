import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { JSDOM } from "jsdom";
import { pageNavigation } from "./layout.mjs";
import { agentDocumentation } from "./agent-docs.mjs";
import { expandComponentReferences } from "./component-reference.mjs";
import { navigationIcons } from "../navigation-icons.mjs";

export const searchIndexBudgets = Object.freeze({ raw: 640 * 1024, gzip: 128 * 1024 });
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const compact = (text) => text.replace(/\s+/g, " ").trim();

export function validateSearchRecords(records, destinations) {
  const ids = new Set(),
    urls = new Set();
  for (const record of records) {
    for (const field of ["id", "url", "title", "section", "icon", "headings", "text", "source"]) {
      assert.ok(
        typeof record[field] === "string" && record[field].trim(),
        `Showcase search: Missing ${field}: ${record.url}`,
      );
    }
    assert.ok(
      ["page", "component", "recipe", "guide"].includes(record.kind),
      `Showcase search: Invalid kind: ${record.url}`,
    );
    assert.ok(
      Object.hasOwn(navigationIcons, record.icon),
      `Showcase search: Invalid icon: ${record.url}`,
    );
    assert.ok(
      !ids.has(record.id) && !urls.has(record.url),
      `Showcase search: Duplicate record: ${record.url}`,
    );
    ids.add(record.id);
    urls.add(record.url);
    assert.match(
      record.url,
      /^\.\/(?:[\w-]+\/)*[\w-]+\.(?:html|md)(?:#[\w-]+)?$/,
      "Showcase search: Non-local destination",
    );
    const [file, fragment] = record.url.slice(2).split("#");
    assert.ok(destinations.has(file), `Showcase search: Missing destination: ${record.url}`);
    if (fragment)
      assert.ok(
        destinations.get(file).has(fragment),
        `Showcase search: Missing fragment: ${record.url}`,
      );
    if (record.kind === "component") {
      for (const field of ["name", "package", "importPath"]) {
        assert.ok(
          typeof record.component?.[field] === "string" && record.component[field].trim(),
          `Showcase search: Missing component ${field}: ${record.url}`,
        );
      }
    }
  }
}

function articleTopic(site, page) {
  for (const section of pageNavigation(site, page)) {
    for (const item of section.items) {
      const group = typeof item === "object" && item.items ? item : undefined;
      if (
        (group?.items ?? [item]).some(
          (child) => (typeof child === "string" ? child : child.page) === page.file,
        )
      ) {
        return group?.icon ? group : section;
      }
    }
  }
  throw new Error(`Showcase search: Missing navigation section for ${page.file}`);
}

function articleContent(element) {
  const headings = [...element.querySelectorAll("h1, h2, h3, h4, h5, h6")]
    .map((node) => node.textContent.trim())
    .join(" ");
  const walker = element.ownerDocument.createTreeWalker(
    element,
    element.ownerDocument.defaultView.NodeFilter.SHOW_TEXT,
  );
  const text = [];
  while (walker.nextNode()) text.push(walker.currentNode.textContent);
  return { headings: compact(headings), text: compact(text.join(" ")) };
}

export function documentationSearchIndex(
  site,
  pagesRoot,
  documents = agentDocumentation(resolve(pagesRoot, "../../../..")),
) {
  const catalog = JSON.parse(documents.get("agent-docs/component-catalog.json"));
  const destinations = new Map();
  const componentRecords = [];
  const records = site.pages
    .filter(
      (page) =>
        !["home", "standalone"].includes(page.layout) && !page.file.startsWith("reference-"),
    )
    .map((page) => {
      assert.match(page.file, /^[\w-]+\.html$/, "Showcase search: Invalid registered filename");
      assert.match(
        page.source,
        /^(?:[\w-]+\/)*[\w-]+\.html$/,
        "Showcase search: Invalid registered source",
      );
      let html = readFileSync(resolve(pagesRoot, ...page.source.split("/")), "utf8");
      if (
        html.includes("<!-- component-reference:") ||
        html.includes("<!-- component-reference-links -->")
      ) {
        html = expandComponentReferences(html, page, catalog);
      }
      const dom = new JSDOM(html);
      try {
        const main = dom.window.document.querySelector(".docs-main");
        if (!main) throw new Error(`Showcase search: Missing article content in ${page.source}`);
        destinations.set(
          page.file,
          new Set([...main.querySelectorAll("[id]")].map((node) => node.id)),
        );
        main
          .querySelectorAll("script, style, template, noscript, nav, .component-source")
          .forEach((node) => node.remove());
        const topic = articleTopic(site, page);
        const source = `packages/showcase/src/pages/${page.source}`;
        for (const article of main.querySelectorAll("[data-component-reference]")) {
          const entry = catalog.components.find(
            (entry) => entry.name === article.dataset.componentReference,
          );
          assert.ok(
            entry?.reference?.guideFile === page.file,
            `Showcase search: Invalid component destination: ${article.dataset.componentReference}`,
          );
          componentRecords.push({
            id: `component:${entry.name}`,
            kind: "component",
            source,
            url: `./${page.file}#${entry.reference.anchor}`,
            title: entry.name,
            section: topic.label,
            icon: topic.icon,
            ...articleContent(article),
            component: { name: entry.name, package: entry.package, importPath: entry.importPath },
          });
        }
        main.querySelectorAll(".react-component-docs").forEach((node) => node.remove());
        return {
          id: `page:${page.file}`,
          kind: "page",
          source,
          url: `./${page.file}`,
          title: page.label,
          section: topic.label,
          icon: topic.icon,
          ...articleContent(main),
        };
      } finally {
        dom.window.close();
      }
    });
  records.push(...componentRecords);
  for (const entry of catalog.components) {
    assert.ok(
      records.some((record) => record.component?.name === entry.name),
      `Showcase search: Missing component destination: ${entry.name}`,
    );
  }
  const documentTitles = new Map(
    [...documents.get("llms.txt").matchAll(/\[([^\]]+)\]\(\.\/(agent-docs\/[\w/-]+\.md)\)/g)].map(
      (match) => [match[2], match[1]],
    ),
  );
  const recipes = new Set(
    [...documentTitles.keys()].filter((file) => /^agent-docs\/recipes\/[\w-]+\.md$/.test(file)),
  );
  assert.ok(recipes.size, "Showcase search: Missing generated recipe links");
  for (const file of recipes)
    assert.ok(documents.has(file), `Showcase search: Missing generated recipe: ${file}`);
  // Index leaf recipes, not their aggregate copy or the component Markdown twins.
  for (const [file, markdown] of documents) {
    const recipe = recipes.has(file);
    if (!recipe && !["agent-docs/theme.md", "agent-docs/customization.md"].includes(file)) continue;
    const body = markdown
      .replace(/^> Safety:.*$/gm, "")
      .split("\n## References\n")[0]
      .replace(/^> Release snapshot:.*$/gm, "");
    const headings = [...body.matchAll(/^#{1,6} (.+)$/gm)].map((match) => match[1]);
    destinations.set(file, new Set());
    const tokens =
      file === "agent-docs/theme.md"
        ? [
            ...new Set(
              [
                ...readFileSync(resolve(pagesRoot, "../../../ui-theme/styles/tokens.css"), "utf8")
                  .replace(/\/\*[\s\S]*?\*\//g, "")
                  .matchAll(/(--wm-[\w-]+)\s*:/g),
              ].map((match) => match[1]),
            ),
          ].sort(compare)
        : [];
    if (file === "agent-docs/theme.md")
      assert.ok(tokens.length, "Showcase search: No canonical token declarations");
    records.push({
      id: `${recipe ? "recipe" : "guide"}:${file}`,
      kind: recipe ? "recipe" : "guide",
      source: file,
      url: `./${file}`,
      title: documentTitles.get(file),
      section: recipe ? "Recipes" : "Foundations",
      icon: recipe ? "panels" : "book",
      headings: compact(headings.join(" ")),
      text: compact(
        `${body.replace(/<!--[\s\S]*?-->/g, " ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")} ${tokens.join(" ")}`,
      ),
      ...(tokens.length ? { tokenNames: tokens } : {}),
    });
  }
  for (const file of ["agent-docs/theme.md", "agent-docs/customization.md"]) {
    assert.ok(destinations.has(file), `Showcase search: Missing generated guide: ${file}`);
  }
  validateSearchRecords(records, destinations);
  return records.sort((a, b) => compare(a.url, b.url));
}

export function documentationSearchAssets(
  site,
  pagesRoot,
  documents = agentDocumentation(resolve(pagesRoot, "../../../..")),
) {
  const records = documentationSearchIndex(site, pagesRoot, documents);
  const source = JSON.stringify(records);
  const sizes = { raw: Buffer.byteLength(source), gzip: gzipSync(source).length };
  for (const [encoding, size] of Object.entries(sizes)) {
    assert.ok(
      size <= searchIndexBudgets[encoding],
      `Showcase search: ${encoding} index ${(size / 1024).toFixed(2)} KB exceeds ${(searchIndexBudgets[encoding] / 1024).toFixed(2)} KB budget`,
    );
  }
  const documentation = JSON.parse(documents.get("agent-docs/documentation.json"));
  assert.ok(
    ["source", "release"].includes(documentation.kind),
    "Showcase search: Invalid documentation kind",
  );
  assert.match(
    documentation.sourceRevision,
    /^[a-f0-9]{40,64}$/,
    "Showcase search: Invalid source revision",
  );
  assert.ok(
    documentation.packages && Object.keys(documentation.packages).length,
    "Showcase search: Missing package identity",
  );
  assert.deepEqual(
    documentation,
    JSON.parse(documents.get("agent-docs/component-catalog.json")).documentation,
    "Showcase search: Catalog identity mismatch",
  );
  return new Map([
    ["search-index.json", source],
    [
      "search-index.meta.json",
      JSON.stringify({
        schemaVersion: 1,
        documentation,
        index: {
          url: "./search-index.json",
          sha256: createHash("sha256").update(source).digest("hex"),
          records: records.length,
          sizes,
          budgets: searchIndexBudgets,
        },
      }),
    ],
  ]);
}

export function docsSearchPlugin(site, pagesRoot) {
  return {
    name: "showcase-docs-search",
    configureServer(server) {
      let cached;
      for (const event of ["change", "add", "unlink"])
        server.watcher.on(event, () => {
          cached = undefined;
        });
      const root = resolve(pagesRoot, "../../../..");
      server.watcher.add(
        [resolve(root, "docs"), resolve(root, "packages")].map((path) =>
          path.replaceAll("\\", "/"),
        ),
      );
      server.middlewares.use((request, response, next) => {
        if (!request.url || !["GET", "HEAD"].includes(request.method ?? "GET")) return next();
        const pathname = new URL(request.url, "http://localhost").pathname;
        const filename = ["search-index.json", "search-index.meta.json"].find(
          (file) => pathname === `${server.config.base}${file}`,
        );
        if (!filename) return next();
        try {
          cached ??= documentationSearchAssets(site, pagesRoot);
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.setHeader("Cache-Control", "no-cache");
          response.end(request.method === "HEAD" ? undefined : cached.get(filename));
        } catch (error) {
          next(error);
        }
      });
    },
    generateBundle() {
      for (const [fileName, source] of documentationSearchAssets(site, pagesRoot)) {
        this.emitFile({ type: "asset", fileName, source });
      }
    },
  };
}
