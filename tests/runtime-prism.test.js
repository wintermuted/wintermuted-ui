import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { after, before, describe, it } from "node:test";
import { JSDOM } from "jsdom";
import { initPrism } from "../packages/ui-prism/src/index.ts";

it("imports without DOM, network access, vendor evaluation or global mutations", () => {
  const source = new URL("../packages/ui-prism/src/index.ts", import.meta.url).href;
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      `
    import assert from "node:assert/strict";
    globalThis.fetch = () => { throw new Error("Unexpected network access"); };
    const before = Reflect.ownKeys(globalThis);
    const { initPrism } = await import(${JSON.stringify(source)});
    assert.equal(typeof initPrism, "function");
    assert.deepEqual(Reflect.ownKeys(globalThis), before);
    assert.equal(globalThis.Prism, undefined);
  `,
    ],
    { stdio: "pipe" },
  );
});

describe("explicit Prism runtime", () => {
  let dom;
  let highlighter;
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const previousElement = Object.getOwnPropertyDescriptor(globalThis, "Element");

  before(async () => {
    dom = new JSDOM(`<!doctype html><body>
      <article id="scope"><pre><code class="language-javascript">const n = 1;</code></pre></article>
      <pre><code id="outside" class="language-javascript">const outside = 2;</code></pre>
    </body>`);
    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    globalThis.Element = dom.window.Element;
    highlighter = await initPrism();
  });

  after(() => {
    dom?.window.close();
    for (const [name, descriptor] of [
      ["window", previousWindow],
      ["document", previousDocument],
      ["Element", previousElement],
    ]) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  });

  it("initializes once without automatically highlighting the document", async () => {
    assert.equal(await initPrism(), highlighter);
    dom.window.document.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
    await new Promise((resolve) => setTimeout(resolve, 25));
    assert.equal(dom.window.document.querySelectorAll(".token").length, 0);
    assert.equal(dom.window.Prism.manual, true);
  });

  it("loads all common grammars and their dependencies locally", () => {
    const samples = {
      markup: '<div title="x">hello</div>',
      css: "a { color: red; }",
      clike: "if (true) { return 1; }",
      javascript: "const n = 1;",
      typescript: "const n: number = 1;",
      jsx: "const view = <b>Hello</b>;",
      tsx: "const view: Node = <b>Hello</b>;",
      bash: 'echo "$HOME"',
      json: '{"ok": true}',
      yaml: "ok: true",
    };
    for (const [language, source] of Object.entries(samples)) {
      const result = highlighter.highlight(source, language);
      assert.equal(result.status, "highlighted", language);
      assert.match(result.html, /class="token /, language);
    }
    assert.equal(highlighter.highlight("const n = 1;", " JS ").status, "highlighted");
  });

  it("scopes highlighting, tolerates repeated calls and reads edited source", () => {
    const scope = dom.window.document.querySelector("#scope");
    const code = scope.querySelector("code");
    assert.equal(highlighter.highlightAll(scope)[0].status, "highlighted");
    const first = code.innerHTML;
    highlighter.highlightAll(scope);
    assert.equal(code.innerHTML, first);
    assert.equal(code.querySelector(".token .token"), null);
    assert.equal(code.textContent, "const n = 1;");
    assert.equal(dom.window.document.querySelector("#outside .token"), null);
    code.textContent = "let changed = 3;";
    assert.equal(highlighter.highlightAll(code)[0].status, "highlighted");
    assert.equal(code.textContent, "let changed = 3;");
  });

  it("supports fragment roots and inherited language classes", () => {
    const fragment = dom.window.document.createDocumentFragment();
    const pre = dom.window.document.createElement("pre");
    pre.className = "language-json";
    const code = pre.appendChild(dom.window.document.createElement("code"));
    code.textContent = '{"ok":true}';
    fragment.appendChild(pre);
    assert.equal(highlighter.highlightAll(fragment)[0].language, "json");
    assert.ok(code.classList.contains("wm-prism"));
  });

  it("preserves readable source for missing languages and safely escapes returned HTML", () => {
    const source = '<img src=x onerror="bad()">&';
    const code = dom.window.document.createElement("code");
    code.textContent = source;
    highlighter.highlightElement(code, "javascript");
    const result = highlighter.highlightElement(code, "unknown-language");
    assert.equal(result.status, "skipped");
    assert.equal(result.html, '&lt;img src=x onerror="bad()"&gt;&amp;');
    assert.equal(code.textContent, source);
    assert.equal(code.children.length, 0);
    assert.equal(code.classList.contains("wm-prism"), false);
    assert.equal(highlighter.highlightElement(code).status, "skipped");
    assert.equal(highlighter.highlight(source, "constructor").status, "skipped");
  });

  it("registers trusted local grammars and preserves source when tokenization throws", () => {
    highlighter.registerLanguage("ticket", { number: /\bTASK-\d+\b/ });
    assert.match(highlighter.highlight("TASK-42", "ticket").html, /token number/);
    assert.throws(() => highlighter.registerLanguage("__proto__", {}), TypeError);
    const error = new Error("Broken grammar");
    const grammar = Object.defineProperty({}, "broken", {
      enumerable: true,
      get() {
        throw error;
      },
    });
    highlighter.registerLanguage("broken-test", grammar);
    const code = dom.window.document.createElement("code");
    code.textContent = "<readable>&";
    const result = highlighter.highlightElement(code, "broken-test");
    assert.equal(result.status, "error");
    assert.equal(result.error, error);
    assert.equal(result.html, "&lt;readable&gt;&amp;");
    assert.equal(code.textContent, "<readable>&");
    assert.equal(code.children.length, 0);
  });
});
