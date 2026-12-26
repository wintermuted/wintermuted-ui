import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { site } from "../packages/showcase/src/site.config.mjs";

const root = new URL("../packages/showcase/src/pages/", import.meta.url);
const readPage = (file) =>
  readFileSync(new URL(site.pages.find((page) => page.file === file).source, root), "utf8");

test("Mermaid diagrams and their copyable samples carry accTitle and accDescr (#227)", () => {
  // WCAG 1.1.1: without them, a rendered diagram reads as unrelated box labels.
  const diagram =
    /^\s*(?:flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|pie|journey|mindmap|timeline|gitGraph)\b/;
  const check = (source, label) => {
    assert.match(source, /^\s*accTitle:\s*\S/m, `${label} has an accTitle`);
    assert.match(source, /^\s*accDescr(?::\s*\S|\s*\{)/m, `${label} has an accDescr`);
  };
  const { window } = new JSDOM();
  const parser = new window.DOMParser();
  const sample = window.document.createElement("template");
  let checked = 0;
  try {
    for (const page of site.pages) {
      const document = parser.parseFromString(readPage(page.file), "text/html");
      for (const node of document.querySelectorAll(".mermaid")) {
        if (node.closest("code")) continue;
        check(node.textContent, `${page.file} diagram`);
        checked += 1;
      }
      for (const code of document.querySelectorAll("pre code")) {
        sample.innerHTML = code.textContent;
        const blocks = [...sample.content.querySelectorAll(".mermaid")].map(
          (node) => node.textContent,
        );
        if (diagram.test(code.textContent)) blocks.push(code.textContent);
        for (const source of blocks) {
          check(source, `${page.file} sample`);
          checked += 1;
        }
      }
    }
  } finally {
    window.close();
  }
  assert.ok(checked >= 8, `checked ${checked} diagrams`);
});
