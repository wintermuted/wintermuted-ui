import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { runtimeManifest, runtimeDocuments, lazyStandalone } from "./stage-runtime.mjs";
import { fileURLToPath } from "node:url";
import { publicProjects, runtimeProjects, publicTagPattern } from "./public-packages.mjs";

test("runtime staging rewrites source exports without changing browser/CSS assets or bundling ESM peers", () => {
  for (const project of runtimeProjects) {
    const source = JSON.parse(
      readFileSync(new URL(`../packages/${project}/package.json`, import.meta.url), "utf8"),
    );
    const staged = runtimeManifest(source);
    assert.equal(staged.nx, undefined);
    assert.equal(staged.scripts, undefined);
    assert.equal(staged.devDependencies, undefined);
    assert.ok(staged.main.endsWith(".js"));
    assert.ok(staged.types.endsWith(".d.ts"));
    assert.deepEqual(staged.peerDependencies, source.peerDependencies);
    assert.equal(staged.exports["./standalone/global.js"], "./standalone/global.js");
    const sourceRoot = fileURLToPath(new URL(`../packages/${project}/`, import.meta.url));
    for (const filename of runtimeDocuments(sourceRoot)) {
      assert.ok(staged.files.includes(filename), `${project} must publish ${filename}`);
    }
    for (const target of Object.values(staged.exports)) {
      if (typeof target === "object") {
        assert.ok(target.types.endsWith(".d.ts"));
        assert.ok(target.default.endsWith(".js"));
      }
    }
    assert.ok(publicProjects.includes(project));
    assert.ok(publicTagPattern.test(`${project}@0.1.0`));
    assert.equal(
      source.nx.targets["nx-release-publish"].options.packageRoot,
      `dist/packages/${project}`,
    );
  }
});

test("runtime staging rejects missing third-party license notices", () => {
  assert.throws(
    () => runtimeDocuments(fileURLToPath(new URL("../tests/", import.meta.url))),
    /Missing third-party license notice/,
  );
});

test("standalone capsules defer all vendor evaluation until explicit initialization", async () => {
  const context = {};
  runInNewContext(
    lazyStandalone(
      "ui-prism",
      `
    if (!globalThis.Prism.manual) throw new Error("Prism must be manual before evaluation");
    globalThis.evaluations = (globalThis.evaluations || 0) + 1;
    var WintermutedPrism = { initPrism: async () => "ready" };
  `,
    ),
    context,
  );
  assert.equal(context.evaluations, undefined);
  assert.equal(await context.WintermutedPrism.initPrism(), "ready");
  assert.equal(await context.WintermutedPrism.initPrism(), "ready");
  assert.equal(context.evaluations, 1);
  runInNewContext(
    lazyStandalone(
      "ui-mermaid",
      `
    globalThis.mermaidEvaluated = true;
    var WintermutedMermaid = { createMermaidRenderer: () => ({ initialize: async () => "initialized", destroy() {} }) };
  `,
    ),
    context,
  );
  const renderer = context.WintermutedMermaid.createMermaidRenderer();
  assert.equal(context.mermaidEvaluated, undefined);
  assert.equal(await renderer.initialize(), "initialized");
  renderer.destroy();
  await assert.rejects(renderer.initialize(), /destroyed/);
});

test("core manifests and root entry points do not acquire any new vendor integration", () => {
  for (const project of ["ui-theme", "ui-react", "ui-react-select"]) {
    const source = readFileSync(
      new URL(`../packages/${project}/package.json`, import.meta.url),
      "utf8",
    );
    assert.doesNotMatch(source, /ui-lucide|ui-prism|ui-mermaid|"lucide"|"prismjs"|"mermaid"/);
  }
});
