import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import { Sun, Moon, Trash2 } from "lucide";
import { enhanceIcons } from "../packages/ui-lucide/src/index.ts";

const dom = new JSDOM("<!doctype html><main></main><aside><i data-lucide='moon'></i></aside>");
globalThis.document = dom.window.document;
after(() => {
  delete globalThis.document;
  dom.window.close();
});

test("Lucide scopes rendering and preserves attributes and accessible names", () => {
  const root = document.querySelector("main");
  root.innerHTML =
    '<i data-lucide="sun" class="custom" width="16" stroke-width="1" aria-label="Day"></i>';
  const [svg] = enhanceIcons(root, { Sun });
  assert.equal(svg.tagName, "svg");
  assert.equal(svg.getAttribute("width"), "16");
  assert.equal(svg.getAttribute("stroke-width"), "1");
  assert.equal(svg.getAttribute("role"), "img");
  assert.equal(svg.getAttribute("aria-hidden"), null);
  assert.ok(svg.classList.contains("custom"));
  assert.equal(document.querySelector("aside i")?.getAttribute("data-lucide"), "moon");
  assert.deepEqual(enhanceIcons(root, { Sun }), []);
  root.innerHTML = '<i data-lucide="moon"></i>';
  const [moon] = enhanceIcons(root, { Moon });
  assert.equal(moon.getAttribute("aria-hidden"), "true");
  assert.equal(moon.getAttribute("focusable"), "false");
  root.innerHTML = '<i data-lucide="trash-2"></i>';
  assert.equal(enhanceIcons(root, { Trash2 }).length, 1);
});

test("Lucide validates the registry before mutating and includes the root placeholder", () => {
  const root = document.querySelector("main");
  root.innerHTML = '<i data-lucide="sun"></i><i data-lucide="missing"></i>';
  assert.throws(() => enhanceIcons(root, { Sun }), /unregistered icon "missing"/);
  assert.equal(root.querySelectorAll("i").length, 2);
  const [svg] = enhanceIcons(root.firstElementChild, { Sun });
  assert.equal(svg.getAttribute("data-lucide"), "sun");
});
