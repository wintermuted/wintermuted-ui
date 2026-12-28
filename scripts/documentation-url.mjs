// The published documentation's root URL, set once in scripts/documentation-url.json. The showcase,
// Storybook and released snapshots live under it at showcase/, storybook/ and releases/. Generated
// files and the published-consumer check read it from here; Markdown, which can't read a setting,
// is checked against it and rewritten by `node scripts/documentation-url.mjs <new-url>`.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
export const settingFile = "scripts/documentation-url.json";

// Paths that only the documentation deployment serves, after its root.
const documentationPath =
  /^(https:\/\/\S*?\/)(?:showcase\/|releases\/(?:llms\.txt|index\.json|showcase-)|badges\/accessibility\.json|coverage\/[a-z]+\.json)/;
// Hosts whose URLs are never the documentation, even when their paths look like it.
const otherHosts = new Set([
  "github.com",
  "raw.githubusercontent.com",
  "www.npmjs.com",
  "img.shields.io",
]);
const reservedHost = /(^|\.)(localhost|test|example|invalid|example\.(com|net|org))$/;

// An https directory URL with a trailing slash, without credentials, query or fragment.
export function directoryUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`The documentation URL must be an absolute https URL: ${value}`);
  }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash)
    throw new Error(
      `The documentation URL must be https without credentials, query or fragment: ${value}`,
    );
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url.href;
}

export function readDocumentationUrl(root = repositoryRoot) {
  const { url } = JSON.parse(readFileSync(join(root, settingFile), "utf8"));
  if (directoryUrl(url) !== url)
    throw new Error(`${settingFile} needs a directory URL ending in a slash: ${url}`);
  return url;
}

export const documentationUrl = readDocumentationUrl();

// Tracked text files that a move rewrites: every link to the old root, as written. Changelogs and
// ADRs are history, so they keep the address they were written with.
export function movableFiles(root = repositoryRoot) {
  return execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
    .split("\0")
    .filter((file) => /\.(md|html|mjs|js|cjs|ts|tsx|json|ya?ml|txt)$/.test(file))
    .filter(
      (file) =>
        file !== settingFile &&
        file !== "package-lock.json" &&
        !/(^|\/)CHANGELOG\.md$/.test(file) &&
        !file.startsWith("docs/adr/"),
    );
}

// The movable files whose documentation links must all use the setting. Tests are left out: they
// also link to example hosts and preview paths, which aren't the documentation's root.
export function documentationFiles(root = repositoryRoot) {
  return movableFiles(root).filter(
    (file) =>
      !file.startsWith("browser-tests/") &&
      !(file.startsWith("tests/") && !file.startsWith("tests/fixtures/")) &&
      !/\.test\.[cm]?[jt]sx?$/.test(file),
  );
}

// The documentation roots that a text links to, including through shields.io endpoint badges.
export function documentationRoots(text) {
  const roots = new Set();
  for (const [link] of text.matchAll(/https:\/\/[^\s"'<>()[\]`]+/g)) {
    const candidates = [link];
    try {
      const url = new URL(link);
      if (url.hostname === "img.shields.io" && url.searchParams.has("url"))
        candidates.push(url.searchParams.get("url"));
    } catch {
      continue;
    }
    for (const candidate of candidates) {
      let host;
      try {
        host = new URL(candidate).hostname;
      } catch {
        continue;
      }
      if (otherHosts.has(host) || reservedHost.test(host)) continue;
      const match = documentationPath.exec(candidate);
      if (match) roots.add(match[1]);
    }
  }
  return roots;
}

// Replaces one documentation root with another, as written and as percent-encoded in badge URLs.
export function moveDocumentationUrl(text, from, to) {
  return text.replaceAll(from, to).replaceAll(encodeURIComponent(from), encodeURIComponent(to));
}

// Points every documentation link, and the setting, at a new root. Returns the files it changed.
export function setDocumentationUrl(value, root = repositoryRoot) {
  const to = directoryUrl(value);
  const from = readDocumentationUrl(root);
  const changed = [];
  for (const file of movableFiles(root)) {
    const path = join(root, file);
    const text = readFileSync(path, "utf8");
    const moved = moveDocumentationUrl(text, from, to);
    if (moved === text) continue;
    writeFileSync(path, moved);
    changed.push(file);
  }
  writeFileSync(join(root, settingFile), `${JSON.stringify({ url: to }, null, 2)}\n`);
  return changed;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [value] = process.argv.slice(2);
  if (!value) {
    console.error("Usage: node scripts/documentation-url.mjs <new-documentation-url>");
    process.exit(1);
  }
  const changed = setDocumentationUrl(value);
  console.log(`Moved documentation links in ${changed.length} files to ${directoryUrl(value)}`);
  for (const file of changed) console.log(`  ${file}`);
}
