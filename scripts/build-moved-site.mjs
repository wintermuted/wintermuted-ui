// Builds the notices that replace the documentation at its old address once it has moved (step 4 of
// corpo's hosting runbook). Each page the old site has outside releases/ becomes a page that says the
// documentation has moved and links to the same page at the new address. Each Markdown or text file,
// such as showcase/llms.txt, becomes a short text notice that names its new address, for agents.
// Nothing redirects. Every other file is left out, so its address gets the 404 notice. releases/ isn't
// built here: the publish workflow keeps it on gh-pages unchanged.
//
// Usage: SITE_URL=<old address> node scripts/build-moved-site.mjs <old site> <output folder>
// The old site is a checkout of gh-pages. The new address is scripts/documentation-url.json's. The
// output folder is emptied first.
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { directoryUrl, readDocumentationUrl } from "./documentation-url.mjs";

const brand = "Wintermuted UI";
const publicDir = fileURLToPath(new URL("../packages/showcase/public/", import.meta.url));
// The images the notices show, from the showcase's public folder, at the paths the old site had.
const images = ["showcase/logo.png", "showcase/wintermuted-ui.svg"];
// Top-level folders the notices leave alone: releases/ stays on gh-pages as it is, and old pull request
// previews get the 404 notice rather than a link to a page the new address doesn't have.
const skipped = new Set([".git", "releases", "previews", "pr-preview"]);

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character],
  );

// The page's canvas is painted, not left transparent, so axe measures text against the dark canvas
// that `color-scheme` draws, instead of assuming white.
const style = [
  ":root { background: Canvas; color: CanvasText; }",
  "body { max-inline-size: 40rem; margin-block: 4rem; margin-inline: auto; padding-inline: 1.5rem; font: 1.125rem/1.6 system-ui, sans-serif; }",
  "a { display: inline-block; padding-block: 0.5rem; font-weight: 600; }",
  "bdi { white-space: nowrap; }",
].join(" ");

// Adds the query and fragment the reader arrived with, such as a story in Storybook or a search, to
// the link. Setting them can't change the link's origin. It only changes the link, which the reader
// chooses to follow.
const carryQuery = `(() => {
        const link = document.getElementById("moved-link");
        const target = new URL(link.href);
        target.search = location.search;
        target.hash = location.hash;
        link.href = target.href;
      })();`;

// The address at the new root that serves the old site's file at `path`, relative to the root. The
// new host serves pages without .html, and folders at their index, so the link needs no redirect.
export function movedTarget(path, movedTo) {
  const page = path.split(sep).join("/");
  return new URL(page.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, ""), movedTo).href;
}

// A notice page. `oldRoot` is the old address's path, such as /wintermuted-ui/: the 404 notice is
// served at any depth, so its images are root-absolute. The 404 notice names no canonical page and
// links to the showcase.
export function renderMovedNotice({ target, oldRoot, movedTo, notFound = false }) {
  const host = new URL(movedTo).host;
  const root = escapeHtml(oldRoot);
  const lede = notFound
    ? `There's no page at this address. The documentation, showcase and Storybook are now at <bdi translate="no">${escapeHtml(host)}</bdi>.`
    : `Its documentation, showcase and Storybook are now at <bdi translate="no">${escapeHtml(host)}</bdi>. Update your bookmarks and links.`;
  const link = notFound
    ? `<a href="${escapeHtml(new URL("showcase/", movedTo).href)}">Open the showcase at the new address</a>`
    : `<a id="moved-link" href="${escapeHtml(target)}">Open this page at the new address</a>`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <title>${notFound ? "Page not found | " : ""}${brand} has moved</title>
${notFound ? "" : `    <link rel="canonical" href="${escapeHtml(target)}" />\n`}    <link rel="icon" type="image/png" sizes="32x32" href="${root}showcase/logo.png" />
    <style>${style}</style>
  </head>
  <body>
    <main>
      <img src="${root}showcase/wintermuted-ui.svg" alt="" width="64" height="64" />
      <h1>${brand} has moved</h1>
      <p>${lede}</p>
      <p>${link}</p>
    </main>
${notFound ? "" : `    <script>\n      ${carryQuery}\n    </script>\n`}  </body>
</html>
`;
}

// A Markdown notice for an agent that reads one of the old site's Markdown or text files.
export function renderMovedText({ target, movedTo }) {
  return `# ${brand} has moved

The ${brand} documentation is now at <${movedTo}>.

This file is now at <${target}>.

Released versions' documentation is listed at <${new URL("releases/llms.txt", movedTo).href}>.
`;
}

function* files(directory, base = directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (directory === base && skipped.has(entry.name)) continue;
    if (entry.isDirectory()) yield* files(path, base);
    else if (entry.isFile()) yield relative(base, path);
  }
}

// Writes the notices for the old site in `oldSiteDir`, published at `siteUrl`, into an emptied
// `outDir`: one for each page and Markdown or text file outside releases/ and the previews, the 404
// notice, the images they show and .nojekyll. Returns the number of pages and text notices.
export function buildMovedSite({ oldSiteDir, outDir, siteUrl, movedTo }) {
  const oldSite = directoryUrl(siteUrl);
  const newSite = directoryUrl(movedTo);
  if (new URL(oldSite).origin === new URL(newSite).origin)
    throw new Error(`The new address must be on another host than the old one: ${newSite}`);
  const oldSiteRoot = resolve(oldSiteDir);
  const output = resolve(outDir);
  const fromOldSite = relative(oldSiteRoot, output);
  if (!fromOldSite.startsWith("..") && !isAbsolute(fromOldSite))
    throw new Error("Build the notices outside the old site.");

  const pages = [];
  const texts = [];
  for (const path of files(oldSiteRoot)) {
    if (path === "404.html") continue;
    if (/\.html$/.test(path)) pages.push(path);
    else if (/\.(md|txt)$/.test(path)) texts.push(path);
  }
  if (!pages.some((path) => path.split(sep).join("/") === "showcase/index.html"))
    throw new Error(`${oldSiteDir} has no showcase/index.html, so it isn't the old site.`);

  rmSync(output, { recursive: true, force: true });
  const write = (path, content) => {
    mkdirSync(dirname(join(output, path)), { recursive: true });
    writeFileSync(join(output, path), content);
  };
  const oldRoot = new URL(oldSite).pathname;
  for (const path of pages) {
    write(
      path,
      renderMovedNotice({ target: movedTarget(path, newSite), oldRoot, movedTo: newSite }),
    );
  }
  for (const path of texts) {
    write(path, renderMovedText({ target: movedTarget(path, newSite), movedTo: newSite }));
  }
  write("404.html", renderMovedNotice({ oldRoot, movedTo: newSite, notFound: true }));
  write(".nojekyll", "");
  for (const image of images) {
    mkdirSync(dirname(join(output, image)), { recursive: true });
    copyFileSync(join(publicDir, image.slice("showcase/".length)), join(output, image));
  }
  return { pages: pages.length, texts: texts.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [oldSiteDir, outDir, ...rest] = process.argv.slice(2);
  if (!oldSiteDir || !outDir || rest.length)
    throw new Error(
      "Usage: SITE_URL=<old address> node scripts/build-moved-site.mjs <old site> <output folder>",
    );
  if (!process.env.SITE_URL)
    throw new Error("Set SITE_URL to the old address, which the notices replace.");
  const movedTo = readDocumentationUrl();
  const { pages, texts } = buildMovedSite({
    oldSiteDir,
    outDir,
    siteUrl: process.env.SITE_URL,
    movedTo,
  });
  console.log(
    `Built ${pages} notice pages, ${texts} text notices and the 404 notice for ${directoryUrl(process.env.SITE_URL)}, linking to ${movedTo}, in ${outDir}.`,
  );
}
