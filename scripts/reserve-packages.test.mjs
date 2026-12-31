import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { unpublishedPackages } from "./reserve-packages.mjs";

function workspace(t, manifests) {
  const root = mkdtempSync(join(tmpdir(), "wm-reserve-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [directory, manifest] of Object.entries(manifests)) {
    mkdirSync(join(root, "packages", directory), { recursive: true });
    writeFileSync(join(root, "packages", directory, "package.json"), JSON.stringify(manifest));
  }
  return root;
}

test("reserves only public packages that npm does not have", async (t) => {
  const root = workspace(t, {
    "ui-new": { name: "@wintermuted/ui-new" },
    "ui-old": { name: "@wintermuted/ui-old" },
    internal: { name: "@wintermuted/internal", private: true },
  });
  const exists = async (name) => name === "@wintermuted/ui-old";
  assert.deepEqual(await unpublishedPackages(root, exists), ["@wintermuted/ui-new"]);
});

test("refuses a package outside the wintermuted scope", async (t) => {
  const root = workspace(t, { rogue: { name: "left-pad" } });
  await assert.rejects(
    unpublishedPackages(root, async () => false),
    /unexpected package name/,
  );
});
