// Writes the files search engines read at the site's root, robots.txt and sitemap.xml, following the
// search standard in wintermuted/corpo (search/STANDARD.md).
//
// SITE_URL=https://wintermuted-ui.jnyeholt.io/ node scripts/search-files.mjs dist/site
//
// The deploy workflow's site job runs it on the assembled site, once releases/ is in it. It reads
// every page in the site, so what each page says about itself decides whether the sitemap lists it.
// A page is left out when it has noindex, names another page as its canonical URL, or gets
// X-Robots-Tag: noindex from _headers. A registered showcase page without a canonical URL is listed
// at the address it's served at. Any other page without one stops the script, so no page is listed
// or left out by accident.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { site as showcaseSite } from "../packages/showcase/src/site.config.mjs";
import { deploymentUrl } from "../packages/showcase/src/templates/hosting.mjs";

const repo = fileURLToPath(new URL("../", import.meta.url));

// The showcase's folder in the site, which site.config.mjs's url names.
const SHOWCASE = "showcase/";

// What the component catalog builds the reference sections from: the React packages' public
// contracts, READMEs and versions, the theme's styles, the examples and stories, and the catalog's
// own templates. Every page with a component-reference marker shows those sections.
export const CATALOG_SOURCES = [
  "packages/ui-react/package.json",
  "packages/ui-react/README.md",
  "packages/ui-react/src",
  "packages/ui-react-select/package.json",
  "packages/ui-react-select/README.md",
  "packages/ui-react-select/src",
  "packages/ui-theme/package.json",
  "packages/ui-theme/styles",
  "packages/storybook/src/stories",
  "packages/showcase/src/examples/reference",
  "packages/showcase/src/templates/component-catalog-data.mjs",
  "packages/showcase/src/templates/component-catalog.mjs",
  "packages/showcase/src/templates/component-reference.mjs",
  "packages/showcase/src/templates/css-imports.mjs",
];

// Where links to the other Wintermuted apps, `href="app:<id>"`, get their addresses.
export const APPS_SOURCE = "packages/showcase/src/apps.json";

const HTML_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };
const XML_ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
const xml = (text) => text.replace(/[&<>"']/g, (character) => XML_ENTITIES[character]);

/**
 * Returns robots.txt for the site at `site`. Every crawler may read every page, for search results
 * and for AI answers. It says nothing about AI training, which neither grants nor refuses permission
 * (corpo ADR 0010), and names the sitemap at the site's address, on previews too.
 */
export function renderRobots(site) {
  return [
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes",
    "Allow: /",
    "",
    `Sitemap: ${new URL("sitemap.xml", site).href}`,
    "",
  ].join("\n");
}

/** Returns the attributes of an HTML start tag, with lowercase names and decoded values. */
function attributes(tag) {
  const values = {};
  for (const [, name, ...quoted] of tag.matchAll(
    /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g,
  )) {
    const value = quoted.find((part) => part !== undefined);
    values[name.toLowerCase()] = value.replace(
      /&(amp|lt|gt|quot|apos|#39);/g,
      (_, entity) => HTML_ENTITIES[entity],
    );
  }
  return values;
}

/** Returns what a page's head says about indexing it: whether it has noindex, and its canonicals. */
function readHead(html) {
  const head = html.split(/<\/head\s*>/i)[0];
  const tags = (name) =>
    [...head.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map(([tag]) => attributes(tag));
  return {
    noindex: tags("meta").some(
      (meta) =>
        meta.name?.toLowerCase() === "robots" && /\b(?:noindex|none)\b/i.test(meta.content ?? ""),
    ),
    canonicals: tags("link")
      .filter((link) => (link.rel ?? "").toLowerCase().split(/\s+/).includes("canonical"))
      .map((link) => link.href),
  };
}

/** Returns a regular expression source for part of a _headers URL pattern. */
function patternSource(pattern, placeholder) {
  return pattern
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/:[A-Za-z]\w*/g, placeholder);
}

/**
 * Returns each rule in a _headers file that sends X-Robots-Tag: noindex, with a test for the
 * addresses it applies to. A pattern that's a path, such as `/storybook/*`, applies at every host;
 * one with a host, such as the rule for workers.dev previews, only there. `*` matches anything, and
 * each `:placeholder` one part of the address, as Cloudflare matches them: up to the next `.` or `/`
 * in the host, and up to the next `/` in the path.
 */
export function noindexRules(headers) {
  const patterns = new Set();
  let pattern;
  for (const line of headers.split(/\r?\n/).map((text) => text.trim())) {
    if (!line || line.startsWith("#")) continue;
    if (/^(?:\/|[a-z]+:\/\/)/i.test(line)) pattern = line;
    else if (pattern && /^x-robots-tag\s*:.*\b(?:noindex|none)\b/i.test(line))
      patterns.add(pattern);
  }
  return [...patterns].map((rule) => {
    const path = rule.startsWith("/");
    const [, origin, host, rest] = path
      ? [rule, "", "", rule]
      : rule.match(/^([a-z]+:\/\/)([^/]*)(.*)$/i);
    // Hosts are case-insensitive, and URL writes them in lowercase. Paths are case-sensitive.
    const regex = new RegExp(
      `^${patternSource(`${origin}${host}`.toLowerCase(), "[^./]+")}${patternSource(rest, "[^/]+")}$`,
    );
    return {
      pattern: rule,
      matches: (address) => {
        const url = new URL(address);
        return regex.test(path ? url.pathname : `${url.protocol}//${url.host}${url.pathname}`);
      },
    };
  });
}

/** Returns a path or URL without a trailing index.html or .html, as the Worker serves it. */
function withoutHtml(path) {
  return path.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
}

/** Returns the address the Worker serves a file at: index.html at its folder, others without .html. */
function servedUrl(file, site) {
  return new URL(withoutHtml(file), site).href;
}

/** Returns a canonical URL from a page. @throws `Error` if it isn't absolute. */
function absolute(value, file) {
  if (!/^https?:\/\//i.test(value ?? "")) {
    throw new Error(`${file} has "${value}": canonical URLs must be absolute.`);
  }
  return new URL(value).href;
}

/**
 * Returns the pages in `siteDir`, the site as it's served at `site`, that search engines may index,
 * each with its file and address, and the pages left out, each with the reason. `registered` holds
 * the files, such as `showcase/buttons.html`, that are listed at their own address when they name
 * no canonical URL. Defaults to the showcase's registered pages.
 * @throws `Error` if a page names more than one canonical URL, a relative one or one that redirects,
 *   or neither names one nor is registered or left out.
 */
export function indexablePages(
  siteDir,
  site,
  registered = new Set(showcaseSite.pages.map((page) => `${SHOWCASE}${page.file}`)),
) {
  const headersFile = join(siteDir, "_headers");
  const rules = existsSync(headersFile) ? noindexRules(readFileSync(headersFile, "utf8")) : [];
  const listed = [];
  const leftOut = [];
  const files = readdirSync(siteDir, { recursive: true })
    .map((file) => String(file).replaceAll("\\", "/"))
    .filter((file) => file.endsWith(".html"))
    .sort();
  for (const file of files) {
    const url = servedUrl(file, site);
    const head = readHead(readFileSync(join(siteDir, file), "utf8"));
    const rule = rules.find(({ matches }) => matches(url));
    if (head.noindex) {
      leftOut.push({ file, reason: "noindex" });
    } else if (rule) {
      leftOut.push({ file, reason: `X-Robots-Tag: noindex from ${rule.pattern} in _headers` });
    } else if (head.canonicals.length > 1) {
      throw new Error(`${file} names ${head.canonicals.length} canonical URLs; name one.`);
    } else if (head.canonicals.length === 1) {
      const canonical = absolute(head.canonicals[0], file);
      if (canonical === url) {
        listed.push({ file, url });
      } else if (new URL(withoutHtml(canonical)).href === url) {
        throw new Error(
          `${file}'s canonical URL, ${canonical}, redirects to ${url}. Name ${url} instead.`,
        );
      } else {
        leftOut.push({ file, reason: `its canonical URL is ${canonical}` });
      }
    } else if (registered.has(file)) {
      listed.push({ file, url });
    } else {
      throw new Error(
        `${file} needs a canonical URL, its own to be in the sitemap or another page's to stay out of it, or noindex.`,
      );
    }
  }
  listed.sort((a, b) => (a.url < b.url ? -1 : 1));
  return { listed, leftOut };
}

/**
 * Returns the files a showcase page's content comes from, which date its lastmod: its source, the
 * component catalog when it shows reference sections, and apps.json when it links to other apps.
 * Navigation and the shared layout aren't the page's own content, so they don't date it.
 */
export function pageSources(page, root = repo) {
  const source = `packages/showcase/src/pages/${page.source}`;
  const html = readFileSync(resolve(root, source), "utf8");
  return [
    source,
    ...(html.includes("<!-- component-reference") ? CATALOG_SOURCES : []),
    ...(html.includes('href="app:') ? [APPS_SOURCE] : []),
  ];
}

const shallowClones = new Map();
const changes = new Map();

/**
 * Returns when any of `files` last changed, the date of the newest commit to them, or `undefined`
 * when Git can't say. A shallow clone, such as actions/checkout's default, can't: it dates every
 * file to the newest commit. It asks Git once for each set of files.
 */
export function lastChange(files, cwd = repo) {
  const git = (...args) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  const key = JSON.stringify([cwd, files]);
  if (!changes.has(key)) {
    let date;
    try {
      if (!shallowClones.has(cwd))
        shallowClones.set(cwd, git("rev-parse", "--is-shallow-repository") !== "false");
      if (!shallowClones.get(cwd))
        date = git("log", "-1", "--format=%cI", "--", ...files) || undefined;
    } catch {
      date = undefined;
    }
    changes.set(key, date);
  }
  return changes.get(key);
}

/**
 * Returns when a file in the site last changed, from the sources of the showcase page it is, or
 * `undefined` for any other file or when Git can't date every source. The catalog's sources are
 * dated once, for every page that shows reference sections.
 */
export function showcaseLastChange(file) {
  const page = showcaseSite.pages.find((page) => `${SHOWCASE}${page.file}` === file);
  if (!page) return undefined;
  const sources = pageSources(page);
  const own = sources.filter((source) => !CATALOG_SOURCES.includes(source));
  const dates = [lastChange(own)];
  if (sources.length - own.length) dates.push(lastChange(CATALOG_SOURCES));
  if (dates.includes(undefined)) return undefined;
  return dates.reduce((newest, date) => (Date.parse(date) > Date.parse(newest) ? date : newest));
}

/**
 * Returns sitemap.xml listing `pages`. A page without a known `lastmod` gets none, because search
 * engines stop trusting dates that are wrong.
 */
export function renderSitemap(pages) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...pages.flatMap(({ url, lastmod }) => [
      "  <url>",
      `    <loc>${xml(url)}</loc>`,
      ...(lastmod ? [`    <lastmod>${xml(lastmod)}</lastmod>`] : []),
      "  </url>",
    ]),
    "</urlset>",
    "",
  ].join("\n");
}

/**
 * Writes robots.txt and sitemap.xml into `siteDir`, the site as it's served at `site`. `lastmod`
 * returns when a listed page, given by its file, last changed. Defaults to
 * {@link showcaseLastChange}.
 * @returns The listed pages, with their `lastmod`, and the pages left out.
 */
export function writeSearchFiles(siteDir, site, lastmod = showcaseLastChange, registered) {
  const { listed, leftOut } = indexablePages(siteDir, site, registered);
  const pages = listed.map((page) => ({ ...page, lastmod: lastmod(page.file) || undefined }));
  writeFileSync(join(siteDir, "robots.txt"), renderRobots(site));
  writeFileSync(join(siteDir, "sitemap.xml"), renderSitemap(pages));
  return { pages, leftOut };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const site = deploymentUrl();
  const [dir] = process.argv.slice(2);
  if (!dir || !site) {
    throw new Error(
      "Usage: SITE_URL=<the site's address> node scripts/search-files.mjs <site folder>",
    );
  }
  const { pages, leftOut } = writeSearchFiles(resolve(dir), site);
  for (const { url, lastmod } of pages) {
    console.log(`Listed ${url}, ${lastmod ? `last changed ${lastmod}` : "without lastmod"}`);
  }
  const reasons = Map.groupBy(leftOut, ({ reason }) => reason);
  for (const [reason, files] of reasons) {
    const shown = files.slice(0, 3).map(({ file }) => file);
    const more = files.length > shown.length ? `, and ${files.length - shown.length} more` : "";
    console.log(`Left out ${files.length} for ${reason}: ${shown.join(", ")}${more}`);
  }
  console.log(`Listed ${pages.length} pages and left out ${leftOut.length}.`);
}
