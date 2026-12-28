import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { reactRuntimeManifest, externalReact } from "./stage-react-runtime.mjs";
import { reactRuntimeProjects } from "./public-packages.mjs";

test("React runtime staging keeps vendor-free declarations and distinct bundled JS exports", () => {
  for (const project of reactRuntimeProjects) {
    const source = JSON.parse(
      readFileSync(new URL(`../packages/${project}/package.json`, import.meta.url), "utf8"),
    );
    const staged = reactRuntimeManifest(source);
    assert.equal(staged.exports["."].default, "./src/index.js");
    assert.equal(staged.exports["./bundled"].default, "./bundled/index.js");
    assert.equal(staged.exports["./bundled"].types, "./src/index.d.ts");
    assert.equal(staged.devDependencies, undefined);
    assert.equal(staged.scripts, undefined);
    const peer = Object.keys(staged.peerDependencies).find((name) => name !== "react");
    assert.equal(staged.peerDependenciesMeta[peer].optional, true);
    assert.equal(source.exports["."].default, "./src/index.ts", "Do not mutate source metadata");
  }
  for (const id of ["react", "react/jsx-runtime", "react-dom", "react-dom/client"])
    assert.equal(externalReact(id), true);
  for (const id of ["mermaid", "lucide", "@wintermuted/ui-prism"])
    assert.equal(externalReact(id), false);
});
