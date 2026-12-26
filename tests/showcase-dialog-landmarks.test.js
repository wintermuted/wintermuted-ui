import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { site } from "../packages/showcase/src/site.config.mjs";

const root = new URL("../packages/showcase/src/pages/", import.meta.url);
const readPage = (file) =>
  readFileSync(new URL(site.pages.find((page) => page.file === file).source, root), "utf8");

test("dialog samples add no banner or contentinfo landmark where readers copy them", () => {
  // Outside sectioning content a header is a banner and a footer is contentinfo, so a dialog's title
  // bar and actions are divs, in the rendered demos and in their escaped code samples alike.
  const nested = "dialog header, dialog footer, [role=dialog] header, [role=dialog] footer";
  // One window parses every page; a window per page outgrows the suite's heap.
  const { window } = new JSDOM();
  const parser = new window.DOMParser();
  const sample = window.document.createElement("template");
  try {
    for (const page of site.pages) {
      const document = parser.parseFromString(readPage(page.file), "text/html");
      assert.equal(document.querySelectorAll(nested).length, 0, page.file);
      for (const code of document.querySelectorAll("pre code")) {
        sample.innerHTML = code.textContent;
        assert.equal(sample.content.querySelectorAll(nested).length, 0, page.file);
      }
    }
  } finally {
    window.close();
  }
});
