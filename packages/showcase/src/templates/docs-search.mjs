import { readFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { JSDOM } from "jsdom";
import { pageNavigation } from "./layout.mjs";

function articleTopic(site, page) {
  for (const section of pageNavigation(site, page)) {
    for (const item of section.items) {
      const group = typeof item === "object" && item.items ? item : undefined;
      if ((group?.items ?? [item]).some(child => (typeof child === "string" ? child : child.page) === page.file)) {
        return group?.icon ? group : section;
      }
    }
  }
  throw new Error(`Showcase search: Missing navigation section for ${page.file}`);
}

export function documentationSearchIndex(site, pagesRoot) {
  return site.pages.filter(page => !["home", "standalone"].includes(page.layout)).map(page => {
    const dom = new JSDOM(readFileSync(resolve(pagesRoot, ...page.source.split("/")), "utf8"));
    try {
      const main = dom.window.document.querySelector(".docs-main");
      if (!main) throw new Error(`Showcase search: Missing article content in ${page.source}`);
      main.querySelectorAll("script, style, template, noscript, nav, .component-source").forEach(node => node.remove());
      const headings = [...main.querySelectorAll("h1, h2, h3, h4, h5, h6")].map(node => node.textContent.trim()).join(" ");
      const walker = dom.window.document.createTreeWalker(main, dom.window.NodeFilter.SHOW_TEXT);
      const text = [];
      while (walker.nextNode()) text.push(walker.currentNode.textContent);
      const topic = articleTopic(site, page);
      return {
        url: `./${page.file}`, title: page.label, section: topic.label, icon: topic.icon,
        headings, text: text.join(" ").replace(/\s+/g, " ").trim(),
      };
    } finally {
      dom.window.close();
    }
  });
}

export function docsSearchPlugin(site, pagesRoot) {
  return {
    name: "showcase-docs-search",
    configureServer(server) {
      let cached;
      server.watcher.on("change", file => {
        if (resolve(file).startsWith(`${resolve(pagesRoot)}${sep}`)) cached = undefined;
      });
      server.middlewares.use((request, response, next) => {
        if (!request.url || new URL(request.url, "http://localhost").pathname !== `${server.config.base}search-index.json`) return next();
        try {
          cached ??= JSON.stringify(documentationSearchIndex(site, pagesRoot));
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.setHeader("Cache-Control", "no-cache");
          response.end(cached);
        } catch (error) {
          next(error);
        }
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "search-index.json",
        source: JSON.stringify(documentationSearchIndex(site, pagesRoot)),
      });
    },
  };
}
