import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("theme consumer guidance is included in the real npm pack file list", () => {
  assert.ok(process.env.npm_execpath, "Run packaging checks through npm.");
  const [packed] = JSON.parse(
    execFileSync(
      process.execPath,
      [
        process.env.npm_execpath,
        "pack",
        fileURLToPath(new URL("../packages/ui-theme/", import.meta.url)),
        "--dry-run",
        "--json",
      ],
      { encoding: "utf8" },
    ),
  );
  for (const file of ["README.md", "AGENTS.md"]) {
    assert.ok(
      packed.files.some((entry) => entry.path === file),
      `Missing packed theme guidance: ${file}`,
    );
  }
});

for (const project of ["ui-react", "ui-react-select"]) {
  test(`${project} staged consumer guidance survives npm packing without repository-relative links`, (t) => {
    const root = mkdtempSync(join(tmpdir(), "wintermuted-stage-react-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    mkdirSync(join(root, "scripts"));
    cpSync(new URL("./stage-react.mjs", import.meta.url), join(root, "scripts", "stage-react.mjs"));
    const source = join(root, "packages", project);
    mkdirSync(source, { recursive: true });
    for (const file of ["package.json", "README.md", "AGENTS.md", "LICENSE"]) {
      cpSync(new URL(`../packages/${project}/${file}`, import.meta.url), join(source, file));
    }
    // Isolate document staging from compilation; real compiled packages are checked by tests/consumers.mjs in CI.
    const compiler = join(root, "node_modules", "typescript");
    mkdirSync(compiler, { recursive: true });
    writeFileSync(join(compiler, "package.json"), JSON.stringify({ bin: { tsc: "noop.cjs" } }));
    writeFileSync(join(compiler, "noop.cjs"), "");
    execFileSync(process.execPath, [join(root, "scripts", "stage-react.mjs"), project], {
      cwd: root,
    });

    const staged = join(root, "dist", "packages", project);
    for (const file of ["README.md", "AGENTS.md"]) {
      assert.equal(
        readFileSync(join(staged, file), "utf8"),
        readFileSync(join(source, file), "utf8"),
        file,
      );
    }
    assert.match(
      readFileSync(join(staged, "README.md"), "utf8"),
      /\[consumer agent guide\]\(\.\/AGENTS\.md\)/,
    );
    const manifest = JSON.parse(readFileSync(join(staged, "package.json"), "utf8"));
    assert.equal(manifest.scripts?.prepack, undefined);
    assert.ok(process.env.npm_execpath, "Run packaging checks through npm.");
    const [packed] = JSON.parse(
      execFileSync(
        process.execPath,
        [process.env.npm_execpath, "pack", staged, "--dry-run", "--json"],
        { cwd: root, encoding: "utf8" },
      ),
    );
    for (const file of ["README.md", "AGENTS.md"]) {
      assert.ok(
        packed.files.some((entry) => entry.path === file),
        `Missing staged packed guidance: ${file}`,
      );
    }
  });
}
