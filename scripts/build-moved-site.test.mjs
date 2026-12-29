import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildMovedSite, movedTarget } from "./build-moved-site.mjs";
import { readDocumentationUrl } from "./documentation-url.mjs";

const siteUrl = "https://wintermuted.github.io/wintermuted-ui";
const movedTo = "https://docs.example.test/";
const script = fileURLToPath(new URL("./build-moved-site.mjs", import.meta.url));
const publicDir = fileURLToPath(new URL("../packages/showcase/public/", import.meta.url));
const oldFiles = [
  ".nojekyll",
  "index.html",
  "404.html",
  "showcase/index.html",
  "showcase/buttons.html",
  "showcase/llms.txt",
  "showcase/agent-docs/react.md",
  "showcase/agent-docs/documentation.json",
  "showcase/assets/app.js",
  "showcase/logo.png",
  "storybook/index.html",
  "storybook/iframe.html",
  "storybook/index.json",
  "badges/accessibility.json",
  "coverage/lines.json",
  "releases/llms.txt",
  "releases/showcase-1.0.0/showcase/index.html",
  "previews/pr-7/showcase/index.html",
  "pr-preview/pr-8/index.html",
];

function oldSite(t, files = oldFiles) {
  const root = mkdtempSync(join(tmpdir(), "wm-moved-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const file of files) {
    mkdirSync(dirname(join(root, "old", file)), { recursive: true });
    writeFileSync(join(root, "old", file), `old ${file}`);
  }
  return { oldSiteDir: join(root, "old"), outDir: join(root, "out") };
}

function listFiles(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(directory, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .sort();
}

const linkOf = (html) => html.match(/<a (?:id="moved-link" )?href="([^"]+)"/)[1];

test("the old address's paths map to the pages the new address serves without a redirect", () => {
  for (const [path, target] of [
    ["index.html", movedTo],
    ["showcase/index.html", `${movedTo}showcase/`],
    ["showcase/buttons.html", `${movedTo}showcase/buttons`],
    ["storybook/iframe.html", `${movedTo}storybook/iframe`],
    ["showcase/agent-docs/react.md", `${movedTo}showcase/agent-docs/react.md`],
  ]) {
    assert.equal(movedTarget(path, movedTo), target, path);
  }
});

test("each old page and text file outside releases/ and the previews becomes a notice, and nothing else is kept", (t) => {
  const { oldSiteDir, outDir } = oldSite(t);
  mkdirSync(outDir);
  writeFileSync(join(outDir, "stale.html"), "stale");
  assert.deepEqual(buildMovedSite({ oldSiteDir, outDir, siteUrl, movedTo }), {
    pages: 5,
    texts: 2,
  });
  assert.deepEqual(listFiles(outDir), [
    ".nojekyll",
    "404.html",
    "index.html",
    "showcase/agent-docs/react.md",
    "showcase/buttons.html",
    "showcase/index.html",
    "showcase/llms.txt",
    "showcase/logo.png",
    "showcase/wintermuted-ui.svg",
    "storybook/iframe.html",
    "storybook/index.html",
  ]);
  for (const image of ["logo.png", "wintermuted-ui.svg"]) {
    assert.deepEqual(
      readFileSync(join(outDir, "showcase", image)),
      readFileSync(join(publicDir, image)),
      image,
    );
  }

  for (const [path, target] of [
    ["index.html", movedTo],
    ["showcase/index.html", `${movedTo}showcase/`],
    ["showcase/buttons.html", `${movedTo}showcase/buttons`],
    ["storybook/index.html", `${movedTo}storybook/`],
    ["storybook/iframe.html", `${movedTo}storybook/iframe`],
  ]) {
    const html = readFileSync(join(outDir, path), "utf8");
    assert.match(html, /<h1>Wintermuted UI has moved<\/h1>/, path);
    assert.equal(linkOf(html), target, path);
    assert.ok(html.includes(`<link rel="canonical" href="${target}" />`), path);
    assert.ok(html.includes('<bdi translate="no">docs.example.test</bdi>'), path);
    assert.ok(html.includes('src="/wintermuted-ui/showcase/wintermuted-ui.svg"'), path);
  }
  for (const [path, target] of [
    ["showcase/llms.txt", `${movedTo}showcase/llms.txt`],
    ["showcase/agent-docs/react.md", `${movedTo}showcase/agent-docs/react.md`],
  ]) {
    const text = readFileSync(join(outDir, path), "utf8");
    assert.match(text, /^# Wintermuted UI has moved\n/, path);
    assert.ok(text.includes(`This file is now at <${target}>.`), path);
    assert.ok(text.includes(`<${movedTo}releases/llms.txt>`), path);
  }

  // Served for any missing address at any depth, so it names no canonical page or address of its
  // own, and its images are root-absolute.
  const notFound = readFileSync(join(outDir, "404.html"), "utf8");
  assert.match(notFound, /<title>Page not found \| Wintermuted UI has moved<\/title>/);
  assert.equal(linkOf(notFound), `${movedTo}showcase/`);
  assert.doesNotMatch(notFound, /rel="canonical"|<script/);
  assert.ok(notFound.includes('href="/wintermuted-ui/showcase/logo.png"'));
});

test("the notices never navigate by themselves", (t) => {
  const { oldSiteDir, outDir } = oldSite(t);
  buildMovedSite({ oldSiteDir, outDir, siteUrl, movedTo });
  for (const path of listFiles(outDir).filter((file) => file.endsWith(".html"))) {
    const html = readFileSync(join(outDir, path), "utf8");
    assert.doesNotMatch(
      html,
      /http-equiv|refresh|setTimeout|setInterval|location\s*=|location\.(href\s*=|assign|replace)|\.click\(|\.submit\(/i,
      path,
    );
  }
});

test("the notices refuse a new address on the old host, an output inside the old site and a folder that isn't the old site", (t) => {
  const { oldSiteDir, outDir } = oldSite(t);
  assert.throws(
    () =>
      buildMovedSite({
        oldSiteDir,
        outDir,
        siteUrl,
        movedTo: "https://wintermuted.github.io/elsewhere/",
      }),
    /another host/,
  );
  for (const inside of [oldSiteDir, join(oldSiteDir, "moved")]) {
    assert.throws(
      () => buildMovedSite({ oldSiteDir, outDir: inside, siteUrl, movedTo }),
      /outside the old site/,
    );
  }
  assert.equal(readFileSync(join(oldSiteDir, "index.html"), "utf8"), "old index.html");
  const notSite = oldSite(t, ["index.html", "releases/showcase-1.0.0/showcase/index.html"]);
  assert.throws(() => buildMovedSite({ ...notSite, siteUrl, movedTo }), /no showcase\/index\.html/);
});

test("the command links to the documentation URL setting and needs the old address", (t) => {
  const { oldSiteDir, outDir } = oldSite(t);
  const run = (env) =>
    execFileSync(process.execPath, [script, oldSiteDir, outDir], {
      env: { ...process.env, SITE_URL: "", ...env },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  assert.throws(() => run({}), /Set SITE_URL/);
  assert.match(
    run({ SITE_URL: "https://old.example.test/docs" }),
    /^Built 5 notice pages, 2 text notices and the 404 notice for https:\/\/old\.example\.test\/docs\/, linking to /,
  );
  assert.equal(linkOf(readFileSync(join(outDir, "index.html"), "utf8")), readDocumentationUrl());
  assert.ok(
    readFileSync(join(outDir, "404.html"), "utf8").includes(
      'src="/docs/showcase/wintermuted-ui.svg"',
    ),
  );
});
