import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach } from "node:test";
import { register } from "node:module";
import { JSDOM } from "jsdom";
import React, { createElement as h } from "react";

register("../../scripts/react-test-loader.mjs", import.meta.url);

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "https://example.test/",
  runScripts: "outside-only",
});

// A failing strict assertion inspects both operands without custom inspectors and diffs the
// output. For jsdom nodes that walks the entire window graph and grows off-heap memory until a
// CI runner is shut down, so compare nodes by identity through compact labels instead.
const nodeIds = new WeakMap();
let nextNodeId = 1;
const isPlainObject = (value) =>
  value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const containsDomNode = (value) =>
  value instanceof dom.window.Node ||
  (Array.isArray(value)
    ? value.some(containsDomNode)
    : isPlainObject(value) && Object.values(value).some(containsDomNode));
function labelDomNodes(value) {
  if (Array.isArray(value)) return value.map(labelDomNodes);
  if (isPlainObject(value))
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, labelDomNodes(item)]),
    );
  if (!(value instanceof dom.window.Node)) return value;
  if (!nodeIds.has(value)) nodeIds.set(value, nextNodeId++);
  const markup = value.nodeType === dom.window.Node.ELEMENT_NODE ? value.outerHTML : value.nodeName;
  return `DOM node #${nodeIds.get(value)}: ${markup.length > 200 ? `${markup.slice(0, 197)}...` : markup}`;
}
for (const name of [
  "equal",
  "strictEqual",
  "notEqual",
  "notStrictEqual",
  "deepEqual",
  "deepStrictEqual",
  "notDeepEqual",
  "notDeepStrictEqual",
]) {
  const original = assert[name];
  assert[name] = function assertWithDomNodeLabels(actual, expected, ...rest) {
    if (!containsDomNode(actual) && !containsDomNode(expected))
      return original.call(this, actual, expected, ...rest);
    try {
      return original.call(this, labelDomNodes(actual), labelDomNodes(expected), ...rest);
    } catch (error) {
      Error.captureStackTrace(error, assertWithDomNodeLabels);
      throw error;
    }
  };
}

// Node runs root before/after hooks once, and runs after hooks as soon as every test registered so
// far has finished. Aggregated test modules register after their own top-level imports settle, so
// without this barrier the shared window could close while later modules still need it.
let testModulesRegistered = Promise.resolve();
let registeringTestModules = false;
function registerTestModules(imports) {
  registeringTestModules = true;
  testModulesRegistered = Promise.all(imports).finally(() => {
    registeringTestModules = false;
  });
  return testModulesRegistered;
}
for (const name of [
  "window",
  "document",
  "Element",
  "HTMLElement",
  "SVGElement",
  "HTMLInputElement",
  "HTMLDialogElement",
  "Node",
  "MutationObserver",
  "getComputedStyle",
  "Event",
  "MouseEvent",
  "KeyboardEvent",
]) {
  globalThis[name] =
    name === "getComputedStyle" ? dom.window.getComputedStyle.bind(dom.window) : dom.window[name];
}
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let dark = false;
const media = new dom.window.EventTarget();
Object.defineProperty(media, "matches", { get: () => dark });
window.matchMedia = () => media;
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
  this.querySelector("button")?.focus();
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
  // Native close events arrive after React's effect cleanup has finished.
  queueMicrotask(() => this.dispatchEvent(new Event("close")));
};
const { render, screen, cleanup, fireEvent, act } = await import("@testing-library/react");
const { default: userEvent } = await import("@testing-library/user-event");
const theme = await import("@wintermuted/ui-react/theme");

beforeEach(() => {
  dark = false;
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.removeProperty("color-scheme");
});
afterEach(cleanup);
before(() => testModulesRegistered);
after(() => {
  // Tests excluded by a name pattern skip the barrier and can finish while modules are still
  // registering; keep the window open for later tests and release it once the event loop drains.
  if (registeringTestModules) process.once("beforeExit", () => dom.window.close());
  else dom.window.close();
});

async function setSystemTheme(isDark) {
  await act(() => {
    dark = isDark;
    media.dispatchEvent(new Event("change"));
  });
}

export {
  React,
  h,
  dom,
  media,
  render,
  screen,
  fireEvent,
  act,
  userEvent,
  theme,
  setSystemTheme,
  registerTestModules,
};
