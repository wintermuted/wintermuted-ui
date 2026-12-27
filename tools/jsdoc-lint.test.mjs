import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "..");
const fixtures = join(root, "tools", "fixtures", "jsdoc-lint");
const location = (file, line) => `${relative(fixtures, file).replaceAll("\\", "/")}:${line}`;
const ruleCodes = new Set([
  "jsdoc-js(require-jsdoc)",
  "jsdoc-scope(exported-constants)",
  "jsdoc-scope(write-only-setters)",
]);

async function markedLines() {
  const marked = [];
  for (const entry of await readdir(fixtures, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    (await readFile(file, "utf8")).split(/\r?\n/).forEach((text, index) => {
      if (text.trimEnd().endsWith("// flagged")) marked.push(location(file, index + 1));
    });
  }
  return marked.sort();
}

function lintFixtures(config, ...args) {
  const result = spawnSync(
    process.execPath,
    [
      join(root, "node_modules", "oxlint", "bin", "oxlint"),
      "-c",
      config,
      ...args,
      "-f",
      "json",
      fixtures,
    ],
    { cwd: root, encoding: "utf8" },
  );
  return JSON.parse(result.stdout).diagnostics;
}

const reportedLines = (diagnostics) =>
  diagnostics
    .map(({ filename, labels }) => location(resolve(root, filename), labels[0].span.line))
    .sort();

test("the JSDoc rules report exactly the fixture lines marked `// flagged`", async () => {
  const diagnostics = lintFixtures(".oxlintrc.jsdoc.json", "-A", "all");

  // Plugin crashes and parse errors also arrive as diagnostics and would hide missed reports.
  const otherDiagnostics = diagnostics.filter(({ code }) => !ruleCodes.has(code));
  assert.deepEqual(otherDiagnostics, []);

  // A line reported by two rules appears twice, so double reports fail too.
  assert.deepEqual(reportedLines(diagnostics), await markedLines());
});

test("the main lint configuration enforces the same JSDoc rules", async () => {
  // The main configuration's own rules (and its unused-directive check) may add other reports here.
  const diagnostics = lintFixtures(".oxlintrc.json").filter(({ code }) => ruleCodes.has(code));
  assert.deepEqual(reportedLines(diagnostics), await markedLines());
});
