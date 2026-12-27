import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { JSDOM } from "jsdom";
import { createMermaidRenderer } from "../packages/ui-mermaid/src/index.ts";

const fixtures = [];
afterEach(() => {
  for (const { renderer, dom } of fixtures.splice(0)) {
    renderer.destroy();
    dom.window.close();
  }
});

function fakeEngine(render) {
  const calls = [];
  let configuration;
  const engine = {
    startOnLoad: true,
    initialize(config) {
      configuration = config;
      calls.push({ type: "initialize", config });
    },
    async render(id, source, container) {
      calls.push({ type: "render", id, source, container, config: configuration });
      if (render) return render(id, source, container, configuration);
      return { svg: `<svg id="${id}"><text>Rendered diagram</text></svg>` };
    },
  };
  return { engine, calls };
}

function fixture(engine, options = {}) {
  const dom = new JSDOM("<!doctype html><body><pre id=diagram></pre><pre id=other>Untouched</pre>");
  const target = dom.window.document.getElementById("diagram");
  target.textContent = "flowchart LR\n  A --> B";
  const renderer = createMermaidRenderer({ engine, ...options });
  const result = { dom, target, renderer, document: dom.window.document };
  fixtures.push(result);
  return result;
}

test("import and renderer creation do not touch DOM, listeners, network, or load the vendor", () => {
  const entry = new URL("../packages/ui-mermaid/src/index.ts", import.meta.url).href;
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    const forbidden = name => () => { throw new Error("Unexpected import-time " + name); };
    for (const name of ["window", "document", "MutationObserver", "matchMedia", "fetch"]) {
      Object.defineProperty(globalThis, name, { configurable: true, get: forbidden(name) });
    }
    const { createMermaidRenderer } = await import(${JSON.stringify(entry)});
    const renderer = createMermaidRenderer();
    renderer.destroy();
  `,
    ],
    { stdio: "pipe" },
  );
});

test("explicit initialization is asynchronous and does not render or scan targets", async () => {
  const { engine, calls } = fakeEngine();
  const { renderer, target, document } = fixture(engine);
  const pending = renderer.initialize();
  assert.equal(calls.length, 0);
  await pending;
  assert.deepEqual(
    calls.map((call) => call.type),
    ["initialize"],
  );
  assert.equal(target.textContent, "flowchart LR\n  A --> B");
  assert.equal(document.querySelectorAll("svg").length, 0);
  assert.equal(engine.startOnLoad, false);
});

test("enforces strict security, disabled autostart, and protected configuration for JS callers", async () => {
  const { engine, calls } = fakeEngine();
  const { renderer, target } = fixture(engine, {
    config: {
      startOnLoad: true,
      securityLevel: "loose",
      suppressErrorRendering: false,
      secure: [],
      theme: "forest",
      fontFamily: "system-ui",
      maxTextSize: 4000,
    },
  });
  await renderer.render(target, { theme: "dark" });
  const configuration = calls.find((call) => call.type === "render").config;
  assert.equal(configuration.startOnLoad, false);
  assert.equal(configuration.securityLevel, "strict");
  assert.equal(configuration.suppressErrorRendering, true);
  assert.equal(configuration.theme, "dark");
  assert.equal(configuration.fontFamily, "system-ui");
  assert.equal(configuration.maxTextSize, 4000);
  for (const key of [
    "secure",
    "startOnLoad",
    "securityLevel",
    "suppressErrorRendering",
    "theme",
    "themeVariables",
    "maxTextSize",
    "maxEdges",
  ]) {
    assert.ok(configuration.secure.includes(key), `${key} must resist diagram directives`);
  }
});

test("dark renders default Mermaid's edge-label background to one that meets 4.5:1, which callers can override", async () => {
  const configs = async (options, themes) => {
    const { engine, calls } = fakeEngine();
    const { renderer, target } = fixture(engine, options);
    for (const theme of themes) await renderer.render(target, { theme });
    return calls.filter((call) => call.type === "render").map((call) => call.config);
  };
  const [dark, light] = await configs({}, ["dark", "light"]);
  assert.deepEqual(dark.themeVariables, { edgeLabelBackground: "#4b4b4b" });
  assert.equal("themeVariables" in light, false);

  const branded = { primaryColor: "#123456" };
  const [brandedDark, brandedLight] = await configs({ config: { themeVariables: branded } }, [
    "dark",
    "light",
  ]);
  assert.deepEqual(brandedDark.themeVariables, {
    primaryColor: "#123456",
    edgeLabelBackground: "#4b4b4b",
  });
  assert.deepEqual(branded, { primaryColor: "#123456" }, "the caller's object is not modified");
  assert.equal(brandedLight.themeVariables, branded);

  // labelBackground is what Mermaid derives the edge-label background from.
  for (const variables of [{ edgeLabelBackground: "#585858" }, { labelBackground: "#202020" }]) {
    const [own] = await configs({ config: { themeVariables: variables } }, ["dark"]);
    assert.equal(own.themeVariables, variables);
  }
});

test("renders only the requested target and preserves source across repeated/theme renders", async () => {
  const bound = [];
  const { engine, calls } = fakeEngine(async (id) => ({
    svg: `<svg id="${id}"><text>Output, not source</text></svg>`,
    bindFunctions: (target) => bound.push(target),
  }));
  const { renderer, target, document } = fixture(engine);
  const source = target.textContent;
  const first = await renderer.render(target);
  const second = await renderer.render(target, { theme: "dark" });
  assert.equal(first.status, "rendered");
  assert.equal(second.status, "rendered");
  assert.notEqual(first.id, second.id);
  assert.equal(target.querySelector("svg").id, second.id);
  assert.equal(second.svg, target.innerHTML);
  const renders = calls.filter((call) => call.type === "render");
  assert.deepEqual(
    renders.map((call) => call.source),
    [source, source],
  );
  assert.deepEqual(
    renders.map((call) => call.config.theme),
    ["default", "dark"],
  );
  assert.equal(document.getElementById("other").textContent, "Untouched");
  assert.deepEqual(bound, [target, target]);
  assert.ok(renders.every((call) => !call.container.isConnected));
  assert.equal(document.body.children.length, 2);
  renderer.cleanup(target);
  assert.equal(target.textContent, source);
});

test("source updates use text and invalid diagrams display actionable errors without destroying source", async () => {
  const cause = new Error("Parse error: <img src=x onerror=alert(1)>");
  let fail = true;
  const { engine, calls } = fakeEngine(async (id, _source, container) => {
    assert.ok(container.isConnected);
    container.innerHTML = "<svg><text>Temporary partial output</text></svg>";
    if (fail) throw cause;
    return { svg: `<svg id="${id}"></svg>` };
  });
  const { renderer, target, document } = fixture(engine);
  const source = 'not a diagram <img src=x onerror="alert(1)">';
  await assert.rejects(renderer.render(target, { source }), (error) => {
    assert.equal(error.cause, cause);
    assert.match(error.message, /Check the diagram syntax/);
    return true;
  });
  assert.equal(target.firstChild.nodeType, 3);
  assert.equal(target.firstChild.textContent, source);
  assert.match(target.querySelector('[role="alert"]').textContent, /Parse error: <img/);
  assert.equal(document.querySelector("img"), null);
  assert.equal(document.querySelector("svg"), null);
  assert.equal(document.body.children.length, 2);
  fail = false;
  await renderer.render(target);
  assert.equal(target.querySelector('[role="alert"]'), null);
  assert.equal(calls.filter((call) => call.type === "render").at(-1).source, source);
  renderer.cleanup(target);
  assert.equal(target.textContent, source);
});

test("initialization failures reject visibly and do not poison a later retry", async () => {
  const { engine } = fakeEngine();
  const initialize = engine.initialize;
  let fail = true;
  engine.initialize = (config) => {
    if (fail) throw new Error("Bad vendor configuration");
    initialize(config);
  };
  const { renderer, target } = fixture(engine);
  await assert.rejects(
    renderer.initialize(),
    /Mermaid initialization failed.*Bad vendor configuration/,
  );
  await assert.rejects(renderer.render(target), /Bad vendor configuration/);
  assert.match(target.querySelector('[role="alert"]').textContent, /mermaid@\^11/);
  fail = false;
  await renderer.initialize();
  assert.equal((await renderer.render(target)).status, "rendered");
});

test("empty or missing SVG output rejects with readable source and releases temporary DOM", async () => {
  const { engine, calls } = fakeEngine(async () => ({ svg: "" }));
  const { renderer, target, document } = fixture(engine);
  await assert.rejects(renderer.render(target, { source: " " }), /source is empty/);
  assert.equal(calls.length, 0);
  await assert.rejects(
    renderer.render(target, { source: "flowchart LR\n A-->B" }),
    /returned no SVG/,
  );
  assert.equal(target.firstChild.textContent, "flowchart LR\n A-->B");
  assert.equal(document.body.children.length, 2);
});

test("serializes initialize plus asynchronous render across renderer instances and preserves themes", async () => {
  const started = Promise.withResolvers();
  const finish = Promise.withResolvers();
  const observations = [];
  let activeConfig;
  const { engine, calls } = fakeEngine(async (id, source) => {
    if (source.includes("First")) {
      started.resolve();
      await finish.promise;
      observations.push(activeConfig.theme);
    } else {
      observations.push(activeConfig.theme);
    }
    return { svg: `<svg id="${id}"></svg>` };
  });
  const initialize = engine.initialize;
  engine.initialize = (config) => {
    activeConfig = config;
    initialize(config);
  };
  const first = fixture(engine);
  const second = fixture(engine, { theme: "dark" });
  const firstRender = first.renderer.render(first.target, { source: "flowchart LR\n First-->A" });
  await started.promise;
  const initializeSecond = second.renderer.initialize();
  const secondRender = second.renderer.render(second.target);
  await Promise.resolve();
  assert.equal(calls.filter((call) => call.type === "initialize").length, 1);
  finish.resolve();
  const [a, , b] = await Promise.all([firstRender, initializeSecond, secondRender]);
  assert.deepEqual(observations, ["default", "dark"]);
  assert.notEqual(a.id, b.id);
  assert.deepEqual(
    calls.map((call) => call.type),
    ["initialize", "render", "initialize", "initialize", "render"],
  );
});

test("new render supersedes pending SVG output, source, errors, and bindings", async () => {
  const started = Promise.withResolvers();
  const finish = Promise.withResolvers();
  let bindings = 0;
  let renderCount = 0;
  const { engine, calls } = fakeEngine(async (id) => {
    if (++renderCount === 1) {
      started.resolve();
      await finish.promise;
      throw new Error("Obsolete parse error");
    }
    return {
      svg: `<svg id="${id}"></svg>`,
      bindFunctions: () => {
        bindings++;
      },
    };
  });
  const { renderer, target } = fixture(engine);
  const oldRender = renderer.render(target);
  await started.promise;
  const latestSource = "flowchart LR\n Latest-->Output";
  const newRender = renderer.render(target, { source: latestSource, theme: "dark" });
  finish.resolve();
  assert.deepEqual(await oldRender, { status: "stale" });
  assert.equal((await newRender).status, "rendered");
  assert.equal(bindings, 1);
  assert.equal(target.querySelector('[role="alert"]'), null);
  assert.equal(calls.filter((call) => call.type === "render").at(-1).source, latestSource);
  renderer.cleanup(target);
  assert.equal(target.textContent, latestSource);
});

test("cleanup invalidates in-flight SVG and permits reuse with a fresh source", async () => {
  const started = Promise.withResolvers();
  const finish = Promise.withResolvers();
  let renderCount = 0;
  const { engine, calls } = fakeEngine(async (id) => {
    if (++renderCount === 1) {
      started.resolve();
      await finish.promise;
    }
    return { svg: `<svg id="${id}"></svg>` };
  });
  const { renderer, target, document } = fixture(engine);
  const original = target.textContent;
  const pending = renderer.render(target);
  await started.promise;
  renderer.cleanup(target);
  renderer.cleanup(target);
  assert.equal(target.textContent, original);
  finish.resolve();
  assert.deepEqual(await pending, { status: "stale" });
  assert.equal(document.querySelector("svg"), null);
  assert.equal(document.body.children.length, 2);
  target.textContent = "flowchart LR\n Fresh-->Source";
  await renderer.render(target);
  assert.equal(
    calls.filter((call) => call.type === "render").at(-1).source,
    "flowchart LR\n Fresh-->Source",
  );
});

test("destroy invalidates in-flight and queued work and rejects future requests", async () => {
  const started = Promise.withResolvers();
  const finish = Promise.withResolvers();
  const { engine, calls } = fakeEngine(async (id) => {
    started.resolve();
    await finish.promise;
    return { svg: `<svg id="${id}"></svg>` };
  });
  const { renderer, target, document } = fixture(engine);
  const other = document.getElementById("other");
  const current = renderer.render(target);
  await started.promise;
  const queued = renderer.render(other);
  renderer.destroy();
  renderer.destroy();
  finish.resolve();
  assert.deepEqual(await current, { status: "stale" });
  assert.deepEqual(await queued, { status: "stale" });
  assert.equal(calls.filter((call) => call.type === "render").length, 1);
  assert.equal(target.textContent, "flowchart LR\n  A --> B");
  assert.equal(other.textContent, "Untouched");
  assert.equal(document.body.children.length, 2);
  await assert.rejects(renderer.render(target), /destroyed/);
  await assert.rejects(renderer.initialize(), /destroyed/);
});

test("disconnection discards late SVG and cleans up temporary DOM", async () => {
  const started = Promise.withResolvers();
  const finish = Promise.withResolvers();
  const { engine } = fakeEngine(async (id) => {
    started.resolve();
    await finish.promise;
    return { svg: `<svg id="${id}"></svg>` };
  });
  const { renderer, target, document } = fixture(engine);
  const pending = renderer.render(target);
  await started.promise;
  target.remove();
  finish.resolve();
  assert.deepEqual(await pending, { status: "stale" });
  assert.equal(target.querySelector("svg"), null);
  assert.equal(document.body.children.length, 1);
  await assert.rejects(renderer.render(target), /Attach.*target/);
});

test("a previous owner cannot apply late output or overwrite a target during cleanup", async () => {
  const started = Promise.withResolvers();
  const finish = Promise.withResolvers();
  const { engine } = fakeEngine(async (id) => {
    started.resolve();
    await finish.promise;
    return { svg: `<svg id="${id}"></svg>` };
  });
  const { renderer, target } = fixture(engine);
  const old = renderer.render(target);
  await started.promise;
  const next = createMermaidRenderer({ engine: fakeEngine().engine });
  try {
    const pending = next.render(target, { source: "flowchart LR\n New-->Owner" });
    renderer.cleanup(target);
    finish.resolve();
    assert.deepEqual(await old, { status: "stale" });
    const result = await pending;
    assert.equal(result.status, "rendered");
    renderer.destroy();
    assert.equal(target.querySelector("svg").id, result.id);
    next.cleanup(target);
    assert.equal(target.textContent, "flowchart LR\n New-->Owner");
  } finally {
    finish.resolve();
    next.destroy();
  }
});

test("binding failures restore source, reject visibly, and leave the queue usable", async () => {
  let fail = true;
  const { engine } = fakeEngine(async (id) => ({
    svg: `<svg id="${id}"></svg>`,
    bindFunctions() {
      if (fail) throw new Error("Cannot bind this diagram");
    },
  }));
  const { renderer, target, document } = fixture(engine);
  await assert.rejects(renderer.render(target), /Cannot bind this diagram/);
  assert.equal(target.firstChild.textContent, "flowchart LR\n  A --> B");
  assert.equal(document.querySelector("svg"), null);
  assert.equal(document.body.children.length, 2);
  fail = false;
  assert.equal((await renderer.render(target)).status, "rendered");
});
