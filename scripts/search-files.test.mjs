import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { site } from "../packages/showcase/src/site.config.mjs";
import { renderPage } from "../packages/showcase/src/templates/layout.mjs";
import {
  APPS_SOURCE,
  CATALOG_SOURCES,
  indexablePages,
  lastChange,
  noindexRules,
  pageSources,
  renderRobots,
  writeSearchFiles,
} from "./search-files.mjs";
import { siteRootDir, stagePages } from "./stage-pages.mjs";

const repo = fileURLToPath(new URL("../", import.meta.url));
const SITE = "https://docs.example.test/";

function folder(t, files) {
  const dir = mkdtempSync(join(tmpdir(), "search-files-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  }
  return dir;
}

const page = (...tags) => `<!doctype html>\n<html>\n<head>\n${tags.join("\n")}\n</head>\n</html>\n`;
const canonical = (href) => `<link rel="canonical" href="${href}" />`;
const noindex = '<meta name="robots" content="noindex" />';
const source = (page) =>
  readFileSync(resolve(repo, "packages/showcase/src/pages", page.source), "utf8");

test("robots.txt lets every crawler read every page, for search and AI answers, and names the sitemap", () => {
  assert.equal(
    renderRobots("https://wintermuted-ui.jnyeholt.io/"),
    "User-agent: *\nContent-Signal: search=yes, ai-input=yes\nAllow: /\n\nSitemap: https://wintermuted-ui.jnyeholt.io/sitemap.xml\n",
  );
});

test("the sitemap lists each page that names itself and each registered page that names no canonical URL", (t) => {
  const dir = folder(t, {
    "index.html": page(canonical(`${SITE}showcase/`)),
    "404.html": page(noindex),
    "showcase/index.html": page(canonical(`${SITE}showcase/`)),
    "showcase/buttons.html": page(),
    "showcase/search.html": page('<meta content="noindex, nofollow" name="Robots">'),
    "storybook/iframe.html": page(),
    "releases/showcase-0.1.0/showcase/index.html": page(),
    "showcase/logo.png": "",
    _headers: [
      "/*",
      "  X-Content-Type-Options: nosniff",
      "/storybook/*",
      "  X-Robots-Tag: noindex",
      "/releases/*",
      "  X-Robots-Tag: noindex",
    ].join("\n"),
  });
  const { leftOut } = writeSearchFiles(
    dir,
    SITE,
    (file) => (file === "showcase/buttons.html" ? "2026-12-29T11:01:03-08:00" : undefined),
    new Set(["showcase/index.html", "showcase/buttons.html", "showcase/search.html"]),
  );
  assert.deepEqual(leftOut, [
    { file: "404.html", reason: "noindex" },
    { file: "index.html", reason: `its canonical URL is ${SITE}showcase/` },
    {
      file: "releases/showcase-0.1.0/showcase/index.html",
      reason: "X-Robots-Tag: noindex from /releases/* in _headers",
    },
    { file: "showcase/search.html", reason: "noindex" },
    {
      file: "storybook/iframe.html",
      reason: "X-Robots-Tag: noindex from /storybook/* in _headers",
    },
  ]);
  assert.equal(
    readFileSync(join(dir, "sitemap.xml"), "utf8"),
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      "  <url>",
      `    <loc>${SITE}showcase/</loc>`,
      "  </url>",
      "  <url>",
      `    <loc>${SITE}showcase/buttons</loc>`,
      "    <lastmod>2026-12-29T11:01:03-08:00</lastmod>",
      "  </url>",
      "</urlset>",
      "",
    ].join("\n"),
  );
  assert.equal(readFileSync(join(dir, "robots.txt"), "utf8"), renderRobots(SITE));
});

test("a page that's neither listed nor left out, or names a canonical URL that redirects, stops the sitemap", (t) => {
  for (const [files, error] of [
    // Without the /releases/* rule, a release's pages are neither.
    [{ "releases/showcase-0.1.0/showcase/index.html": page() }, /^Error: releases\/.* needs a/],
    [{ "showcase/buttons.html": page(canonical(`${SITE}showcase/buttons.html`)) }, /redirects to/],
    [{ "showcase/buttons.html": page(canonical("buttons")) }, /canonical URLs must be absolute/],
    [
      { "showcase/buttons.html": page(canonical(`${SITE}a`), canonical(`${SITE}b`)) },
      /names 2 canonical URLs/,
    ],
  ]) {
    const dir = folder(t, files);
    assert.throws(() => indexablePages(dir, SITE, new Set(["showcase/buttons.html"])), error);
  }
});

test("_headers keeps workers.dev previews, Storybook and older releases out of search results, but not the site", () => {
  const rules = noindexRules(readFileSync(resolve(siteRootDir, "_headers"), "utf8"));
  const isNoindex = (url) => rules.some(({ matches }) => matches(url));
  assert.ok(isNoindex("https://pr-319-wintermuted-ui.wintermuted.workers.dev/showcase/"));
  assert.ok(isNoindex("https://0123abcd-wintermuted-ui.wintermuted.workers.dev/"));
  assert.ok(isNoindex("https://wintermuted-ui.jnyeholt.io/storybook/"));
  assert.ok(isNoindex("https://wintermuted-ui.jnyeholt.io/storybook/iframe"));
  assert.ok(isNoindex("https://wintermuted-ui.jnyeholt.io/releases/showcase-0.13.0/showcase/"));
  assert.ok(!isNoindex("https://wintermuted-ui.jnyeholt.io/"));
  assert.ok(!isNoindex("https://wintermuted-ui.jnyeholt.io/showcase/"));
  assert.ok(!isNoindex("https://wintermuted-ui.jnyeholt.io/showcase/buttons"));
});

test("_headers patterns match addresses the way Cloudflare matches them", () => {
  const [host, path] = noindexRules(
    "https://:version.:subdomain.Workers.dev/*\n  X-Robots-Tag: noindex\n/docs/:page\n  X-Robots-Tag: none\n",
  );
  assert.ok(host.matches("https://pr-1-app.someone.workers.dev/any/page"));
  assert.ok(!host.matches("https://pr-1-app.someone.example.workers.dev/"));
  assert.ok(path.matches("https://example.com/docs/intro"));
  assert.ok(!path.matches("https://example.com/docs/intro/more"));
  assert.ok(!path.matches("https://example.com/Docs/intro"));
});

test("the staged site lists every registered showcase page except search and the standalone previews", (t) => {
  const root = mkdtempSync(join(tmpdir(), "search-files-site-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const hosted = { ...site, url: `${SITE}showcase/` };
  const write = (path, text) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  for (const registered of site.pages)
    write(
      join(root, "showcase-output/showcase", registered.file),
      renderPage(source(registered), registered.file, hosted),
    );
  write(join(root, "storybook-output/index.html"), "<html></html>");
  write(join(root, "storybook-output/iframe.html"), "<html></html>");
  write(
    join(root, "storybook-output/index.json"),
    JSON.stringify({ entries: { "components-button--playground": { type: "story" } } }),
  );
  const siteDir = join(root, "site");
  stagePages({
    showcaseDir: join(root, "showcase-output"),
    storybookDir: join(root, "storybook-output"),
    siteDir,
    siteConfig: hosted,
  });
  write(join(siteDir, "releases/showcase-0.1.0/showcase/index.html"), page());
  const { listed, leftOut } = indexablePages(siteDir, SITE);
  const hidden = site.pages.filter((registered) => registered.noindex).map(({ file }) => file);
  assert.deepEqual(hidden.toSorted(), [
    "layout-example-app-shell.html",
    "layout-example-sidebar.html",
    "layout-example-topnav.html",
    "search.html",
    "template-preview-landing-react.html",
    "template-preview-landing.html",
    "template-preview.html",
    "theme-playground-preview.html",
  ]);
  assert.deepEqual(
    listed.map(({ file }) => file).toSorted(),
    site.pages
      .filter((registered) => !registered.noindex)
      .map(({ file }) => `showcase/${file}`)
      .toSorted(),
  );
  assert.ok(listed.some(({ url }) => url === `${SITE}showcase/`));
  assert.ok(listed.some(({ url }) => url === `${SITE}showcase/buttons`));
  assert.deepEqual(Object.fromEntries(leftOut.map(({ file, reason }) => [file, reason])), {
    "404.html": "noindex",
    "index.html": `its canonical URL is ${SITE}showcase/`,
    "releases/showcase-0.1.0/showcase/index.html":
      "X-Robots-Tag: noindex from /releases/* in _headers",
    ...Object.fromEntries(hidden.map((file) => [`showcase/${file}`, "noindex"])),
    "storybook/iframe.html": "X-Robots-Tag: noindex from /storybook/* in _headers",
    "storybook/index.html": "X-Robots-Tag: noindex from /storybook/* in _headers",
  });
});

test("lastmod is the newest commit to a page's own sources, and a shallow clone gives none", (t) => {
  const dir = folder(t, {});
  const origin = join(dir, "origin");
  const git = (cwd, date, ...args) =>
    execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], {
      cwd,
      stdio: "ignore",
      env: date ? { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : process.env,
    });
  const commit = (file, date) => {
    writeFileSync(join(origin, file), date);
    git(origin, date, "add", file);
    git(origin, date, "-c", "commit.gpgsign=false", "commit", "-q", "-m", file);
  };
  mkdirSync(origin);
  git(origin, "", "init", "-q");
  commit("page.html", "2026-01-02T03:04:05-08:00");
  commit("other.txt", "2026-02-03T04:05:06-08:00");
  assert.equal(lastChange(["page.html"], origin), "2026-01-02T03:04:05-08:00");
  git(dir, "", "clone", "-q", "--depth", "1", pathToFileURL(origin).href, "shallow");
  assert.equal(lastChange(["page.html"], join(dir, "shallow")), undefined);
});

test("each showcase page is dated by its source and the catalog or app addresses it shows, which exist", () => {
  for (const path of [...CATALOG_SOURCES, APPS_SOURCE])
    assert.ok(existsSync(resolve(repo, path)), path);
  const sources = (file) => pageSources(site.pages.find((registered) => registered.file === file));
  assert.deepEqual(sources("docs.html"), ["packages/showcase/src/pages/foundations/docs.html"]);
  assert.deepEqual(sources("projects.html"), [
    "packages/showcase/src/pages/foundations/projects.html",
    APPS_SOURCE,
  ]);
  for (const file of ["buttons.html", "reference-button.html"])
    assert.deepEqual(sources(file).slice(1), CATALOG_SOURCES, file);
});
