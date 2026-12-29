import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { checkStorybook, siteRootDir, stagePages } from "./stage-pages.mjs";
import { site } from "../packages/showcase/src/site.config.mjs";
import { renderPage } from "../packages/showcase/src/templates/layout.mjs";

function fixture(t) {
  const root = mkdtempSync(resolve(tmpdir(), "wintermuted-pages-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const options = {
    showcaseDir: resolve(root, "showcase-output"),
    storybookDir: resolve(root, "storybook-output"),
    siteDir: resolve(root, "site"),
  };
  const write = (path, content = "existing") => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  };
  write(resolve(options.showcaseDir, "showcase/index.html"), "showcase");
  write(
    resolve(options.storybookDir, "index.html"),
    '<script src="./assets/manager.js"></script><link href="./assets/style.css" rel="stylesheet">',
  );
  write(
    resolve(options.storybookDir, "iframe.html"),
    '<script src="./assets/preview.js"></script>',
  );
  write(resolve(options.storybookDir, "assets/manager.js"), "manager");
  write(resolve(options.storybookDir, "assets/preview.js"), "preview");
  write(resolve(options.storybookDir, "assets/style.css"), "body {}");
  write(
    resolve(options.storybookDir, "index.json"),
    JSON.stringify({ entries: { "components-button--playground": { type: "story" } } }),
  );
  return { ...options, write };
}

test("staging replaces the whole site with both validated sites, the root pages and the Worker's headers", (t) => {
  const options = fixture(t);
  for (const stale of [
    "obsolete.html",
    "previews/pr-7/storybook/index.html",
    "releases/showcase-1.0.0/showcase/llms.txt",
    ".nojekyll",
  ])
    options.write(resolve(options.siteDir, stale));
  stagePages(options);
  // The deploy adds coverage/, badges/ and releases/ afterwards. Nothing else is in the site.
  assert.deepEqual(readdirSync(options.siteDir).sort(), [
    "404.html",
    "_headers",
    "index.html",
    "showcase",
    "storybook",
  ]);
  assert.equal(readFileSync(resolve(options.siteDir, "showcase/index.html"), "utf8"), "showcase");
  assert.ok(existsSync(resolve(options.siteDir, "storybook/iframe.html")));
  assert.ok(existsSync(resolve(options.siteDir, "storybook/index.json")));
  // The Cloudflare Worker reads its headers only at the root of its assets directory.
  assert.equal(
    readFileSync(resolve(options.siteDir, "_headers"), "utf8"),
    readFileSync(resolve(siteRootDir, "_headers"), "utf8"),
  );
  assert.deepEqual(readdirSync(siteRootDir), ["_headers"]);
});

test("invalid or incomplete output fails before replacing published content", (t) => {
  const options = fixture(t);
  options.write(resolve(options.siteDir, "storybook/index.html"), "production");
  options.write(
    resolve(options.storybookDir, "iframe.html"),
    '<script src="/assets/preview.js"></script>',
  );
  assert.throws(() => stagePages(options), /root-relative asset/);
  options.write(
    resolve(options.storybookDir, "iframe.html"),
    '<script src="./missing.js"></script>',
  );
  assert.throws(() => stagePages(options), /missing output/);
  options.write(resolve(options.storybookDir, "iframe.html"), "");
  rmSync(resolve(options.storybookDir, "index.json"));
  assert.throws(() => stagePages(options), /ENOENT/);
  assert.equal(
    readFileSync(resolve(options.siteDir, "storybook/index.html"), "utf8"),
    "production",
  );
});

test("showcase Storybook links resolve to the validated sibling catalog, with nested manager, iframe and story links", (t) => {
  const options = fixture(t);
  options.write(
    resolve(options.showcaseDir, "showcase/index.html"),
    '<a href="../storybook/">Storybook</a>',
  );
  stagePages(options);
  const dom = new JSDOM(readFileSync(resolve(options.siteDir, "showcase/index.html"), "utf8"));
  const href = dom.window.document.querySelector("a").getAttribute("href");
  assert.ok(existsSync(resolve(options.siteDir, "showcase", href, "index.html")));
  dom.window.close();
  checkStorybook(resolve(options.siteDir, "storybook"));
  for (const base of ["https://example.test/storybook/", "https://example.test/repo/storybook/"]) {
    const deepLink = new URL("?path=/story/components-button--playground", base);
    assert.equal(
      new URL("./iframe.html?id=components-button--playground&viewMode=story", deepLink).pathname,
      `${new URL(base).pathname}iframe.html`,
    );
    assert.equal(
      new URL("./assets/preview.js", deepLink).pathname,
      `${new URL(base).pathname}assets/preview.js`,
    );
  }
});

test("missing showcase and empty Storybook indexes do not replace production", (t) => {
  const options = fixture(t);
  options.write(resolve(options.siteDir, "storybook/index.html"), "production");
  options.write(resolve(options.storybookDir, "index.json"), '{"entries":{}}');
  assert.throws(() => stagePages(options), /no published stories or docs/);
  rmSync(resolve(options.showcaseDir, "showcase/index.html"));
  assert.throws(() => stagePages(options), /Missing built showcase/);
  assert.equal(
    readFileSync(resolve(options.siteDir, "storybook/index.html"), "utf8"),
    "production",
  );
});

test("the site root links to the showcase without redirecting and previews like its homepage", (t) => {
  const options = fixture(t);
  const tags = (document) =>
    [
      ...document.head.querySelectorAll(
        'title, meta[name="description"], link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"]',
      ),
    ].map((element) => element.outerHTML);
  const home = site.pages.find((page) => page.file === "index.html");
  const source = readFileSync(
    new URL(`../packages/showcase/src/pages/${home.source}`, import.meta.url),
    "utf8",
  );
  const hosted = { ...site, url: "https://docs.example.test/ui/showcase/" };
  const showcase = new JSDOM(renderPage(source, "index.html", hosted));
  const expected = tags(showcase.window.document);
  showcase.window.close();
  assert.equal(expected.length, 11);
  stagePages({ ...options, siteConfig: hosted });
  const dom = new JSDOM(readFileSync(resolve(options.siteDir, "index.html"), "utf8"));
  const { document } = dom.window;
  assert.deepEqual(tags(document), expected);
  assert.equal(
    document.querySelector("meta[http-equiv]"),
    null,
    "The site root must not redirect with a meta refresh",
  );
  assert.equal(document.querySelector("script"), null, "The site root must not run scripts");
  assert.equal(document.querySelector("main a").getAttribute("href"), "./showcase/");
  assert.equal(document.querySelector("main a").textContent, "Open the Wintermuted UI showcase");
  assert.ok(existsSync(resolve(options.siteDir, "showcase/index.html")));
  assert.equal(document.querySelector("h1").textContent, "Wintermuted UI");
  assert.equal(document.querySelector("main p").textContent, home.description);
  dom.window.close();
});

test("the 404 page reaches the showcase from any unknown path, at a domain root or under one", (t) => {
  const options = fixture(t);
  const unhosted = { ...site };
  delete unhosted.url;
  for (const [url, root] of [
    ["https://docs.example.test/showcase/", "https://docs.example.test/"],
    ["https://docs.example.test/ui/showcase/", "https://docs.example.test/ui/"],
    [undefined, "https://docs.example.test/"],
  ]) {
    stagePages({ ...options, siteConfig: url ? { ...site, url } : unhosted });
    const dom = new JSDOM(readFileSync(resolve(options.siteDir, "404.html"), "utf8"));
    const { document } = dom.window;
    assert.equal(document.querySelector("h1").textContent, "Page not found");
    assert.equal(document.querySelector("main a").textContent, "Open the Wintermuted UI showcase");
    for (const unknown of ["no-such-page", "showcase/no-such-page.html", "releases/a/b/c/"]) {
      const at = new URL(unknown, root);
      for (const [selector, attribute, path] of [
        ["main a", "href", "showcase/"],
        ["main img", "src", "showcase/wintermuted-ui.svg"],
        ['link[rel="icon"]', "href", "showcase/logo.png"],
      ])
        assert.equal(
          new URL(document.querySelector(selector).getAttribute(attribute), at).href,
          new URL(path, root).href,
          `${selector} from ${at}`,
        );
    }
    // An error page isn't a page to share or index, and never sends readers elsewhere by itself.
    assert.equal(document.querySelector('link[rel="canonical"], meta[property^="og:"]'), null);
    assert.equal(document.querySelector("meta[http-equiv]"), null);
    assert.equal(document.querySelector("script"), null);
    dom.window.close();
  }
});
