import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { site } from "../packages/showcase/src/site.config.mjs";
import { agentDocumentation } from "../packages/showcase/src/templates/agent-docs.mjs";
import { expandComponentReferences } from "../packages/showcase/src/templates/component-reference.mjs";
import { renderPage } from "../packages/showcase/src/templates/layout.mjs";

// One shared window keeps memory flat across every registered page.
const { DOMParser } = new JSDOM().window;
const parser = new DOMParser();
const catalog = JSON.parse(agentDocumentation().get("agent-docs/component-catalog.json"));
/** Returns a page's HTML as the showcase build serves it, with its component references expanded. */
function build(page) {
  let html = readFileSync(
    new URL(`../packages/showcase/src/pages/${page.source}`, import.meta.url),
    "utf8",
  );
  if (
    html.includes("<!-- component-reference:") ||
    html.includes("<!-- component-reference-links -->")
  )
    html = expandComponentReferences(html, page, catalog);
  return renderPage(html, page.file, site);
}
const pages = site.pages
  .map((page) => ({ file: page.file, document: parser.parseFromString(build(page), "text/html") }))
  // Previews that mount their whole page at runtime are covered by the every-page axe test.
  .filter(({ document }) => document.querySelector("main, h1, h2, h3, h4, h5, h6"));

/** Returns an element's accessible name from `aria-labelledby` or `aria-label`. */
function nameOf(element) {
  const ids = element.getAttribute("aria-labelledby");
  if (ids)
    return ids
      .split(/\s+/)
      .map((id) => element.ownerDocument.getElementById(id)?.textContent.trim() ?? "")
      .join(" ");
  return element.getAttribute("aria-label")?.trim() ?? "";
}

test("every showcase page has one h1 and heading levels that don't skip", () => {
  const problems = [];
  for (const { file, document } of pages) {
    const headings = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter(
      (heading) => !["presentation", "none"].includes(heading.getAttribute("role")),
    );
    const h1s = headings.filter((heading) => heading.tagName === "H1").length;
    if (h1s !== 1) problems.push(`${file} has ${h1s} h1 elements`);
    let previous = 0;
    for (const heading of headings) {
      const level = Number(heading.tagName[1]);
      if (level > previous + 1)
        problems.push(
          `${file}: "${heading.textContent.trim()}" (h${level}) follows an h${previous}`,
        );
      previous = level;
    }
  }
  assert.deepEqual(problems, []);
});

test("every showcase page has one top-level main", () => {
  for (const { file, document } of pages) {
    const mains = document.querySelectorAll("main, [role=main]");
    assert.equal(mains.length, 1, `${file} has one main`);
    assert.equal(
      mains[0].parentElement.closest(
        "main, [role=main], aside, nav, header, footer, section[aria-label], section[aria-labelledby]",
      ),
      null,
      `${file}: main is top-level`,
    );
  }
});

test("named regions on each showcase page have distinct names", () => {
  for (const { file, document } of pages) {
    const seen = new Map();
    for (const region of document.querySelectorAll(
      "[role=region], section[aria-label], section[aria-labelledby]",
    )) {
      const name = nameOf(region);
      assert.ok(!seen.has(name), `${file} has two regions named "${name}"`);
      seen.set(name, region);
    }
  }
});
