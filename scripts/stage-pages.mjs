import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { site } from "../packages/showcase/src/site.config.mjs";
import { renderNotFound, renderPagesRoot } from "../packages/showcase/src/templates/layout.mjs";

export function checkStorybook(directory) {
  for (const page of ["index.html", "iframe.html"]) {
    const document = new JSDOM(readFileSync(resolve(directory, page), "utf8"));
    try {
      for (const element of document.window.document.querySelectorAll(
        "script[src], link[href], img[src]",
      )) {
        const reference = element.getAttribute("src") ?? element.getAttribute("href");
        if (!reference || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(reference)) continue;
        assert.ok(
          !reference.startsWith("/"),
          `${page} has a root-relative asset that breaks previews: ${reference}`,
        );
        const local = decodeURIComponent(reference.split(/[?#]/)[0]);
        assert.ok(
          existsSync(resolve(directory, local)),
          `${page} references missing output: ${reference}`,
        );
      }
    } finally {
      document.window.close();
    }
  }
  const index = JSON.parse(readFileSync(resolve(directory, "index.json"), "utf8"));
  assert.ok(Object.keys(index.entries).length > 0, "Storybook has no published stories or docs");
}

// Files copied unchanged to the root of every staged site: the Cloudflare Worker's `_headers`, which
// Wrangler reads only at the root of its assets directory.
export const siteRootDir = fileURLToPath(
  new URL("../packages/showcase/site-root/", import.meta.url),
);

// Stages the whole site in a fresh `siteDir`, which is the Worker's assets directory: the root page,
// the 404 page, the showcase and Storybook. The deploy then adds coverage, the badge and releases/.
export function stagePages({
  showcaseDir,
  storybookDir,
  siteDir,
  siteConfig = site,
  siteRoot = siteRootDir,
}) {
  assert.ok(existsSync(resolve(showcaseDir, "showcase", "index.html")), "Missing built showcase");
  checkStorybook(storybookDir);

  rmSync(siteDir, { recursive: true, force: true });
  mkdirSync(siteDir, { recursive: true });
  cpSync(siteRoot, siteDir, { recursive: true });
  cpSync(showcaseDir, siteDir, { recursive: true });
  cpSync(storybookDir, resolve(siteDir, "storybook"), { recursive: true });
  // Generated here, not in the showcase build, so sealed release archives keep only `.nojekyll` and `showcase/`.
  writeFileSync(resolve(siteDir, "index.html"), renderPagesRoot(siteConfig));
  writeFileSync(resolve(siteDir, "404.html"), renderNotFound(siteConfig));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.ok(process.argv.length <= 2, "Usage: node scripts/stage-pages.mjs");
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  stagePages({
    showcaseDir: resolve(root, "dist/packages/showcase"),
    storybookDir: resolve(root, "dist/packages/storybook"),
    siteDir: resolve(root, "dist/site"),
  });
}
