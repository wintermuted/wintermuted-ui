import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { register } from "node:module";
import { JSDOM } from "jsdom";

register("../scripts/react-test-loader.mjs", import.meta.url);
const { appListUrl, builtInApps, defineAppSwitcher, parseApps } =
  await import("../packages/ui-app-switcher/src/index.ts");

const icon = `data:image/svg+xml;base64,${Buffer.from("<svg/>").toString("base64")}`;
const app = { id: "one", name: "One", url: "https://one.jnyeholt.io/", icon };
const globals = ["document", "window", "location", "customElements", "HTMLElement", "Node"];
globals.push("HTMLImageElement", "fetch");
const originals = new Map(globals.map((name) => [name, globalThis[name]]));
let dom, requests, respond;

beforeEach(() => {
  dom = new JSDOM("<!doctype html><footer></footer><button id=other></button>", {
    url: builtInApps[0].url,
  });
  requests = [];
  respond = async () => ({ ok: false });
  for (const name of globals) globalThis[name] = name === "window" ? dom.window : dom.window[name];
  globalThis.fetch = async (url) => {
    requests.push(url);
    return respond();
  };
  defineAppSwitcher();
});

afterEach(() => {
  dom.window.close();
  for (const [name, value] of originals) {
    if (value === undefined) delete globalThis[name];
    else globalThis[name] = value;
  }
});

function mount(attributes = 'label="Apps"') {
  document.querySelector("footer").innerHTML = `<wm-app-switcher ${attributes}></wm-app-switcher>`;
  const element = document.querySelector("wm-app-switcher");
  const root = element.shadowRoot;
  return { element, root, button: root.querySelector("button"), list: root.querySelector("nav") };
}

const names = (list) => [...list.querySelectorAll("a")].map((link) => link.textContent);
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

test("a published list keeps only named https apps on jnyeholt.io, and only SVG data icons", () => {
  const bare = { id: "one", name: "One", url: "https://one.jnyeholt.io/" };
  assert.deepEqual(parseApps([app]), [app]);
  for (const url of [
    "http://one.jnyeholt.io/",
    "https://jnyeholt.io.example.com/",
    "https://notjnyeholt.io/",
    "https://jnyeholt.io@example.com/",
    "javascript:alert(1)",
    7,
  ]) {
    assert.deepEqual(parseApps([app, { ...app, url }]), [app], String(url));
  }
  assert.deepEqual(parseApps([app, { ...app, name: "" }, null]), [app]);
  for (const bad of [
    "https://example.com/a.svg",
    "data:text/html;base64,PHA+",
    'data:x" onload="',
  ]) {
    assert.deepEqual(parseApps([{ ...app, icon: bad }]), [bare], bad);
  }
  for (const value of [undefined, {}, [], [{}]]) assert.equal(parseApps(value), undefined);
});

test("the button opens and closes the built-in list, with icons and the current app marked", async () => {
  const { element, root, button, list } = mount(
    'label="Aplicaciones" close-label="Cerrar" built-in-only',
  );
  const close = list.querySelector("button");
  assert.equal(button.textContent, "");
  assert.equal(button.getAttribute("aria-label"), "Aplicaciones");
  assert.equal(list.getAttribute("aria-label"), "Aplicaciones");
  assert.equal(close.getAttribute("aria-label"), "Cerrar");
  element.setAttribute("close-label", "Cerrar menú");
  assert.equal(close.getAttribute("aria-label"), "Cerrar menú");
  assert.equal(list.hidden, true);
  button.click();
  assert.equal(list.hidden, false);
  assert.equal(button.getAttribute("aria-expanded"), "true");
  assert.deepEqual(
    names(list),
    builtInApps.map(({ name }) => name),
  );
  assert.deepEqual(
    [...list.querySelectorAll("img")].map(({ src, alt }) => [src, alt]),
    builtInApps.map((entry) => [entry.icon, ""]),
  );
  assert.deepEqual(
    [...list.querySelectorAll("[aria-current]")].map((link) => link.textContent),
    [builtInApps[0].name],
  );
  list.querySelector("a").focus();
  list
    .querySelector("a")
    .dispatchEvent(
      new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }),
    );
  assert.equal(list.hidden, true);
  assert.equal(root.activeElement, button);
  button.click();
  close.focus();
  close.click();
  assert.equal(list.hidden, true);
  assert.equal(root.activeElement, button);
  button.click();
  document
    .querySelector("#other")
    .dispatchEvent(new dom.window.Event("pointerdown", { bubbles: true, composed: true }));
  assert.equal(list.hidden, true);
  await settle();
  assert.deepEqual(requests, []);
});

test("native activation keys stay inside the switcher without preventing default actions", () => {
  const { button, list } = mount('label="Apps" built-in-only');
  const keys = [];
  window.addEventListener("keydown", (event) => keys.push(event.key));
  const dispatch = (target, key) => {
    const event = new dom.window.KeyboardEvent("keydown", {
      key,
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    target.dispatchEvent(event);
    return event.defaultPrevented;
  };
  assert.equal(dispatch(button, " "), false);
  assert.equal(dispatch(button, "Enter"), false);
  button.click();
  assert.equal(dispatch(list.querySelector("button"), " "), false);
  assert.equal(dispatch(list.querySelector("button"), "Enter"), false);
  assert.equal(dispatch(list.querySelector("a"), "Enter"), false);
  assert.equal(dispatch(button, "m"), false);
  assert.deepEqual(keys, ["m"]);
});

test("the published list loads once on first use, keeps focus, and is retried after a failure", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  const { root, button, list } = mount();
  await settle();
  assert.deepEqual(requests, [], "a page load makes no request");
  button.click();
  await settle();
  assert.equal(names(list).length, builtInApps.length, "a failed read keeps the built-in list");
  assert.equal(warn.mock.callCount(), 1);
  assert.deepEqual(requests, [appListUrl]);
  root.querySelector(`a[data-app="${builtInApps[1].id}"]`).focus();
  respond = async () => ({ ok: true, json: async () => [app, builtInApps[1]] });
  button.dispatchEvent(new dom.window.Event("pointerenter"));
  await settle();
  assert.deepEqual(names(list), ["One", builtInApps[1].name]);
  assert.equal(root.activeElement.dataset.app, builtInApps[1].id);
  button.click();
  button.click();
  await settle();
  assert.equal(requests.length, 2);
});
