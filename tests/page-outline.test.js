import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { updatePageOutline } from "../packages/showcase/src/examples/page-outline.js";
import { renderPage } from "../packages/showcase/src/templates/layout.mjs";
import { site } from "../packages/showcase/src/site.config.mjs";

test("outlines preserve authored fragments, reserve all IDs, and leave examples alone", () => {
  const dom = new JSDOM(`<div id="repeat"></div><div class="docs-shell"><main class="docs-main">
    <header class="page-header"><h1>Guide</h1></header>
    <h2>Repeat</h2><h2 id="custom / #">Repeat</h2><h2>Repeat</h2><h2 id="repeat-2">Authored later</h2>
    <section class="docs-section"><h3 class="section-title">Details &amp; setup</h3>
      <div class="component-demo"><h3>Not a section</h3></div></section>
    <section class="react-doc-section"><h2>React section</h2><div><h2>Demo heading</h2></div></section>
    <section hidden><h2 data-page-heading>Hidden section</h2></section>
    <div class="reference-example"><h2 data-page-heading>React specimen heading</h2></div>
    <h2>日本語</h2>
  </main></div>`);
  try {
    const { document } = dom.window;
    updatePageOutline(document);
    const headings = [...document.querySelectorAll("[data-docs-heading]")];
    assert.deepEqual(
      headings.map((node) => node.id),
      [
        "guide",
        "repeat-3",
        "custom / #",
        "repeat-4",
        "repeat-2",
        "details-setup",
        "react-section",
        "section-8",
      ],
    );
    assert.equal(document.querySelectorAll(".wm-heading-anchor").length, headings.length);
    const outline = document.querySelector('nav[aria-label="On this page"]');
    assert.equal(outline.querySelectorAll("li > a").length, headings.length);
    assert.equal(outline.querySelectorAll("a")[2].getAttribute("href"), "#custom%20%2F%20%23");
    assert.ok([...outline.querySelectorAll("a")].every((link) => !link.textContent.includes("#")));
    assert.equal(document.querySelector(".component-demo h3").hasAttribute("id"), false);
    assert.equal(document.querySelector(".react-doc-section div h2").hasAttribute("id"), false);
    assert.equal(document.querySelector("[hidden] h2").hasAttribute("id"), false);
    assert.equal(document.querySelector(".reference-example h2").hasAttribute("id"), false);
    const html = document.body.innerHTML,
      link = outline.querySelector("a");
    updatePageOutline(document);
    assert.equal(document.body.innerHTML, html);
    assert.equal(outline.querySelector("a"), link, "No-op refresh retains keyboard focus nodes");
    const added = document.createElement("section");
    added.className = "react-doc-section";
    added.innerHTML = "<h2>Repeat</h2>";
    document.querySelector("main").prepend(added);
    updatePageOutline(document);
    assert.equal(
      outline.querySelector('a[href="#guide"]'),
      link,
      "Adding sections retains existing link nodes",
    );
    assert.equal(added.querySelector("h2").id, "repeat-5");
    assert.deepEqual(
      headings.map((node) => node.id),
      [
        "guide",
        "repeat-3",
        "custom / #",
        "repeat-4",
        "repeat-2",
        "details-setup",
        "react-section",
        "section-8",
      ],
    );
    added.remove();
    updatePageOutline(document);
    assert.equal(document.querySelectorAll("[data-page-outline] a").length, headings.length);
  } finally {
    dom.window.close();
  }
});

test("outline indentation follows heading ancestry and refreshes without replacing links", () => {
  const dom = new JSDOM(`<div class="docs-shell"><main class="docs-main">
    <header class="page-header"><h1>Guide</h1></header>
    <h2>Section</h2><h3 data-page-heading>Subsection</h3>
    <h5 data-page-heading>Skipped level</h5><h3 data-page-heading>Peer subsection</h3>
    <h2>Next section</h2>
  </main></div>`);
  try {
    const { document } = dom.window;
    const depths = () =>
      [...document.querySelectorAll(".docs-outline-links > li")].map((item) =>
        item.style.getPropertyValue("--docs-outline-depth"),
      );
    updatePageOutline(document);
    assert.deepEqual(depths(), ["0", "1", "2", "3", "2", "1"]);
    const link = document.querySelector('.docs-outline-link[href="#subsection"]');
    link.focus();
    const section = document.querySelector("#section");
    const replacement = document.createElement("h3");
    replacement.id = section.id;
    replacement.dataset.pageHeading = "";
    replacement.textContent = "Section";
    section.replaceWith(replacement);
    updatePageOutline(document);
    assert.deepEqual(depths(), ["0", "1", "1", "2", "1", "1"]);
    assert.equal(document.querySelector('.docs-outline-link[href="#subsection"]'), link);
    assert.equal(document.activeElement, link);
    const html = document.body.innerHTML;
    updatePageOutline(document);
    assert.equal(document.body.innerHTML, html);
  } finally {
    dom.window.close();
  }
});

test("every documentation page ships static links without changing authored fragments or standalone pages", () => {
  for (const page of site.pages) {
    const html = readFileSync(
      new URL(`../packages/showcase/src/pages/${page.source}`, import.meta.url),
      "utf8",
    );
    const source = new JSDOM(html),
      output = new JSDOM(renderPage(html, page.file, site));
    try {
      const { document } = output.window;
      for (const node of source.window.document.querySelectorAll("[id]")) {
        assert.ok(document.getElementById(node.id), `${page.file}#${node.id}`);
      }
      const headings = document.querySelectorAll("[data-docs-heading]");
      if (page.layout === "standalone") {
        assert.equal(document.querySelector("[data-page-outline]"), null, page.file);
      } else {
        for (const link of document.querySelectorAll(
          "[data-page-outline] a, [data-docs-heading] > .wm-heading-anchor",
        )) {
          assert.ok(
            document.getElementById(decodeURIComponent(link.hash.slice(1))),
            `${page.file}: ${link.outerHTML}`,
          );
          for (const prefix of [
            "/showcase/",
            "/repo/previews/pr-5/showcase/",
            "/repo/releases/showcase-1.0.0/showcase/",
          ]) {
            const base = `https://example.test${prefix}${page.file}`;
            assert.equal(
              new URL(link.getAttribute("href"), base).pathname,
              `${prefix}${page.file}`,
            );
          }
        }
        assert.equal(
          document.querySelectorAll("[data-page-outline] a").length,
          headings.length,
          page.file,
        );
      }
    } finally {
      source.window.close();
      output.window.close();
    }
  }
});

test("heading names exclude permalink labels and retain authored accessibility overrides", () => {
  const dom = new JSDOM(`<div class="docs-shell"><main class="docs-main">
    <h2>Plain <code>heading</code></h2>
    <h2 aria-label="Authored name">Visible title</h2>
    <h2 aria-labelledby="name">Another title</h2><span id="name">Referenced name</span>
  </main></div>`);
  try {
    const { document } = dom.window;
    updatePageOutline(document);
    const [plain, labeled, referenced] = document.querySelectorAll("h2");
    assert.equal(plain.getAttribute("aria-label"), "Plain heading");
    assert.equal(labeled.getAttribute("aria-label"), "Authored name");
    assert.equal(referenced.getAttribute("aria-labelledby"), "name");
    assert.equal(referenced.hasAttribute("aria-label"), false);
    plain.lastChild.textContent = "changed";
    updatePageOutline(document);
    assert.equal(plain.getAttribute("aria-label"), "Plain changed");
    assert.equal(plain.querySelector("a").getAttribute("aria-label"), "Link to Plain changed");
  } finally {
    dom.window.close();
  }
});
