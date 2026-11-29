import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export function documentationIdentity(root) {
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const revision = git("rev-parse", "HEAD");
  assert.match(revision, /^[a-f0-9]{40,64}$/);
  const packages = {};
  for (const project of ["ui-theme", "ui-react", "ui-react-select", "showcase"]) {
    const manifest = JSON.parse(readFileSync(resolve(root, "packages", project, "package.json"), "utf8"));
    assert.equal(manifest.name, `@wintermuted/${project}`);
    packages[manifest.name] = { version: manifest.version };
  }
  return { schemaVersion: 1, kind: "source", sourceRevision: revision,
    sourceDirty: git("status", "--porcelain") !== "", packages };
}
