import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { site } from "../packages/showcase/src/site.config.mjs";

const root = new URL("../packages/showcase/src/pages/", import.meta.url);
const readPage = (file) =>
  readFileSync(new URL(site.pages.find((page) => page.file === file).source, root), "utf8");

test("tab roles come with the panels they control, in demos and copyable samples (#229)", () => {
  // A tab promises arrow keys and a panel. Static class samples use plain buttons instead.
  const { window } = new JSDOM();
  const parser = new window.DOMParser();
  const sample = window.document.createElement("template");
  const check = (root, label) => {
    for (const tab of root.querySelectorAll('[role="tab"]')) {
      const name = `${label}: ${tab.textContent.trim()}`;
      assert.ok(tab.closest('[role="tablist"]'), `${name} is in a tablist`);
      const panel = tab.getAttribute("aria-controls");
      assert.ok(panel && root.querySelector(`[id="${panel}"]`), `${name} controls a panel`);
    }
  };
  try {
    for (const page of site.pages) {
      const document = parser.parseFromString(readPage(page.file), "text/html");
      check(document, page.file);
      for (const code of document.querySelectorAll("pre code")) {
        sample.innerHTML = code.textContent;
        check(sample.content, `${page.file} sample`);
      }
    }
  } finally {
    window.close();
  }
});
