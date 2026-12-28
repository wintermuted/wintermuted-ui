import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  compareContracts,
  generateReport,
  markdown,
  publishedContract,
  readContract,
  writeReport,
} from "./api-report.mjs";
import { latestPublicReleaseTag } from "./release-baseline.mjs";

function directory(t) {
  const root = mkdtempSync(join(tmpdir(), "wm-api-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

function write(root, file, text) {
  const path = join(root, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

function reactContract(
  declarations,
  exports = { ".": { types: "./index.d.ts", default: "./index.js" } },
) {
  return {
    exports,
    entries: Object.fromEntries(
      Object.entries(exports).map(([name, value]) => [name, value.types]),
    ),
    declarations,
  };
}

test("resolves aliases and export-star, reports removals, direct required members and literal narrowing", () => {
  const contract = (props) =>
    reactContract({
      "./index.d.ts": 'export { Button as Action } from "./button.js"; export * from "./props.js";',
      "./button.d.ts":
        'import type { Props } from "./props.js"; export declare const Button: (p: Props) => unknown;',
      "./props.d.ts": props,
    });
  const before = contract(
    'export interface Props { label?: string; tone?: "quiet" | "loud"; } export type Removed = string;',
  );
  const after = contract(
    'export interface Props { label: string; tone?: "quiet"; count: number; } export type Added = string;',
  );
  const result = compareContracts(before, after, "ui-react");
  assert.deepEqual(result.gaps, []);
  assert.deepEqual(
    result.findings.filter((row) => row.kind === "symbol-removed").map((row) => row.subject),
    [".: Removed"],
  );
  assert.deepEqual(
    result.findings.filter((row) => row.kind === "symbol-added").map((row) => row.subject),
    [".: Added"],
  );
  assert.equal(result.findings.filter((row) => row.kind === "direct-member-required").length, 2);
  assert.equal(result.findings.filter((row) => row.kind === "literal-type-narrowed").length, 1);
  assert.equal(result.declarationChanges.length, 1);
  assert.equal(result.declarationChanges[0].before, before.declarations["./props.d.ts"]);
});

test("follows imported local re-exports and preserves renamed internal implementations", () => {
  const before = reactContract({
    "./index.d.ts": 'export { Old as Public } from "./old.js";',
    "./old.d.ts": "export declare const Old: string;",
  });
  const after = reactContract({
    "./index.d.ts": 'import { New as Local } from "./new.js"; export { Local as Public };',
    "./new.d.ts": "export declare const New: string;",
  });
  const result = compareContracts(before, after, "ui-react");
  assert.deepEqual(result.gaps, []);
  assert.ok(result.findings.every((row) => row.kind === "declaration-review"));
});

test("deduplicates diamond re-exports by binding while retaining genuinely ambiguous export-stars", () => {
  const contract = (different) =>
    reactContract({
      "./index.d.ts": 'export * from "./a.js"; export * from "./b.js";',
      "./a.d.ts": 'export { Value } from "./value.js";',
      "./b.d.ts": different
        ? "export declare const Value: string;"
        : 'export { Value } from "./value.js";',
      "./value.d.ts": "export declare const Value: string;",
    });
  const same = contract(false);
  assert.deepEqual(compareContracts(same, same, "ui-react").gaps, []);
  const different = contract(true);
  assert.match(
    compareContracts(same, different, "ui-react").gaps.join("\n"),
    /ambiguous export-star Value/,
  );
  const removed = reactContract({ "./index.d.ts": "export {};" });
  assert.ok(
    compareContracts(same, removed, "ui-react").findings.some(
      (row) => row.kind === "symbol-removed" && row.subject === ".: Value",
    ),
  );
});

test("flags newly required methods in interfaces and object aliases without calling return types narrowing", () => {
  const before = reactContract({
    "./index.d.ts": `
    export interface Props { onDone?(): void; optional?(): void; tone(): "a" | "b"; }
    export type Options = { run?(): void; };`,
  });
  const after = reactContract({
    "./index.d.ts": `
    export interface Props { onDone(): void; optional?(): void; tone(): "a"; added(): void; }
    export type Options = { run(): void; added(): void; optional?(): void; };`,
  });
  const result = compareContracts(before, after, "ui-react");
  assert.deepEqual(
    result.findings
      .filter((row) => row.kind === "direct-member-required")
      .map((row) => row.subject),
    [
      "./index.d.ts: Props.onDone",
      "./index.d.ts: Props.added",
      "./index.d.ts: Options.run",
      "./index.d.ts: Options.added",
    ],
  );
  assert.ok(!result.findings.some((row) => row.kind === "literal-type-narrowed"));
});

test("does not mistake formatting or comments for API changes or widening for narrowing", () => {
  const before = reactContract({
    "./index.d.ts": 'export interface Props { x?: "a"; y: string; }',
  });
  const formatted = reactContract({
    "./index.d.ts": '/* doc */\nexport interface Props {\n x?: "a";\n y: string;\n}',
  });
  assert.deepEqual(compareContracts(before, formatted, "ui-react").findings, []);
  const wider = reactContract({
    "./index.d.ts": 'export interface Props { x?: "a" | "b"; y?: string; }',
  });
  assert.deepEqual(
    compareContracts(before, wider, "ui-react").findings.map((row) => row.kind),
    ["declaration-review"],
  );
  const narrower = reactContract({
    "./index.d.ts": 'export interface Props { x?: "a"; y: "only"; }',
  });
  assert.ok(
    compareContracts(before, narrower, "ui-react").findings.some(
      (row) => row.kind === "literal-type-narrowed",
    ),
  );
  const boolean = (value) => reactContract({ "./index.d.ts": `export type Flag = ${value};` });
  assert.ok(
    !compareContracts(boolean("boolean"), boolean("true | false"), "ui-react").findings.some(
      (row) => row.kind === "literal-type-narrowed",
    ),
  );
});

test("reports unsupported re-exports as inconclusive instead of asserting missing symbols", () => {
  const before = reactContract({ "./index.d.ts": "export declare const Existing: string;" });
  const after = reactContract({ "./index.d.ts": 'export * from "external";' });
  const result = compareContracts(before, after, "ui-react");
  assert.match(result.gaps.join("\n"), /external export-star/);
  assert.ok(!result.findings.some((row) => row.kind === "symbol-removed"));
  const namespace = reactContract({
    "./index.d.ts": 'export * as api from "./props.js";',
    "./props.d.ts": "export interface Props {}",
  });
  assert.match(
    compareContracts(before, namespace, "ui-react").gaps.join("\n"),
    /namespace re-export/,
  );
});

test("retains generic, overload, inherited and imported type edits as manual declaration evidence", () => {
  const before = reactContract({
    "./index.d.ts":
      'import type { Base } from "external"; export interface Props extends Base { x: Base["x"]; } export declare function f<T>(value: T): T;',
  });
  const after = reactContract({
    "./index.d.ts":
      'import type { Base } from "other"; export interface Props extends Base { x: Base["y"]; } export declare function f<T extends string>(value: T): T;',
  });
  const result = compareContracts(before, after, "ui-react");
  assert.deepEqual(
    result.findings.map((row) => row.kind),
    ["declaration-review"],
  );
  assert.equal(result.declarationChanges[0].after, after.declarations["./index.d.ts"]);
});

test("reports package export conditions and token mode removals/value changes independently", () => {
  const before = {
    exports: { ".": "./index.js", "./old.css": "./old.css" },
    tokens: { light: { "--wm-color": "#fff" }, dark: { "--wm-color": "#000", "--wm-old": "1px" } },
  };
  const after = {
    exports: { ".": "./new.js", "./new.css": "./new.css" },
    tokens: { light: { "--wm-color": "#fff" }, dark: { "--wm-color": "#111", "--wm-new": "2px" } },
  };
  const result = compareContracts(before, after, "ui-theme");
  assert.deepEqual(
    result.findings.map((row) => [row.kind, row.subject]),
    [
      ["package-export-changed", "."],
      ["package-export-removed", "./old.css"],
      ["package-export-added", "./new.css"],
      ["token-changed", "dark: --wm-color"],
      ["token-removed", "dark: --wm-old"],
      ["token-added", "dark: --wm-new"],
    ],
  );
});

test("reads only reachable staged declarations, rejecting source, absent targets and escaping imports", (t) => {
  const root = directory(t);
  const manifest = {
    name: "@wintermuted/ui-react",
    version: "1.0.0",
    exports: { ".": { types: "./index.d.ts", default: "./index.js" } },
  };
  write(root, "package.json", JSON.stringify(manifest));
  write(root, "index.js", "");
  write(
    root,
    "index.d.ts",
    'export { Props } from "./props.js"; export type Other = import("./other.js").Other;',
  );
  write(root, "props.d.ts", "export interface Props { value: string; }");
  write(root, "other.d.ts", "export type Other = string;");
  write(root, "unreachable.d.ts", "invalid junk");
  assert.deepEqual(Object.keys(readContract(root, "ui-react").declarations), [
    "./index.d.ts",
    "./props.d.ts",
    "./other.d.ts",
  ]);
  write(root, "index.d.ts", 'export * from "../escape.js";');
  assert.throws(() => readContract(root, "ui-react"), /escapes package/);
  manifest.exports["."].types = "./source.tsx";
  write(root, "source.tsx", "");
  write(root, "package.json", JSON.stringify(manifest));
  assert.throws(() => readContract(root, "ui-react"), /Expected staged .d.ts/);
  manifest.exports["."].types = "./absent.d.ts";
  write(root, "package.json", JSON.stringify(manifest));
  assert.throws(() => readContract(root, "ui-react"), /Missing export target/);
});

test("theme token contracts come from canonical CSS, including density resets, not generated JSON", () => {
  const root = fileURLToPath(new URL("../packages/ui-theme/", import.meta.url));
  const contract = readContract(root, "ui-theme");
  assert.equal(contract.tokens["density-default.tokens.json"]["--wm-density-gap"], "initial");
  assert.ok(Object.keys(contract.tokens["light.tokens.json"]).length > 20);
});

function gitRepo(t) {
  const root = directory(t);
  const git = (...args) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: "pipe" }).trim();
  git("init", "--quiet");
  git("config", "user.email", "fixture@example.test");
  git("config", "user.name", "Fixture");
  git("commit", "--allow-empty", "-m", "fixture");
  return { root, git };
}

test("uses latest reachable stable per-package tag without inventing legacy/first-release tags", (t) => {
  const { root, git } = gitRepo(t);
  git("tag", "ui-react@1.2.0");
  git("tag", "ui-react@1.10.0");
  git("tag", "ui-react@2.0.0-beta.1");
  git("tag", "v99.0.0");
  assert.equal(latestPublicReleaseTag("ui-react", root), "ui-react@1.10.0");
  const head = git("rev-parse", "HEAD");
  git("checkout", "--quiet", "-b", "unreleased");
  git("commit", "--allow-empty", "-m", "unreachable");
  git("tag", "ui-react@99.0.0");
  git("checkout", "--quiet", "--detach", head);
  assert.equal(latestPublicReleaseTag("ui-react", root), "ui-react@1.10.0");
  assert.equal(latestPublicReleaseTag("ui-theme", root), undefined);
  assert.equal(latestPublicReleaseTag("ui-react-select", root), undefined);
});

test("missing tags, unavailable publications and missing candidate builds remain explicit and nonzero", async (t) => {
  const { root, git } = gitRepo(t);
  let report = await generateReport({
    root,
    baseline: () => assert.fail("No tag must not fetch npm"),
  });
  assert.ok(report.packages.every((row) => row.status === "baseline-missing"));
  const output = join(root, "report");
  const summary = join(root, "summary.md");
  assert.equal(writeReport(report, output, summary), 2);
  assert.match(
    readFileSync(join(output, "report.md"), "utf8"),
    /No reachable stable package release tag/,
  );
  assert.match(readFileSync(join(output, "report.md"), "utf8"), /Comparison incomplete/);
  assert.doesNotMatch(
    readFileSync(join(output, "report.md"), "utf8"),
    /No structural changes detected/,
  );
  git("tag", "ui-react@1.0.0");
  report = await generateReport({ root, baseline: async () => undefined });
  assert.match(report.packages[1].gaps[0], /not downloadable/);
  report = await generateReport({
    root,
    baseline: async () => ({ contract: {}, evidence: { version: "1.0.0" } }),
  });
  assert.equal(report.packages[1].status, "inconclusive");
  assert.match(report.packages[1].gaps[0], /ENOENT/);
  report = await generateReport({
    root,
    baseline: async () => {
      throw new Error("Tarball integrity mismatch");
    },
  });
  assert.match(report.packages[1].gaps[0], /integrity mismatch/);
  assert.match(readFileSync(summary, "utf8"), /Evidence gap/);
});

test("generates all three candidate reports end to end without treating break findings as compatibility failures", async (t) => {
  const { root, git } = gitRepo(t);
  const theme = join(root, "packages", "ui-theme");
  write(
    theme,
    "package.json",
    JSON.stringify({
      name: "@wintermuted/ui-theme",
      version: "1.1.0",
      exports: { ".": "./index.js", "./styles/tokens.css": "./styles/tokens.css" },
    }),
  );
  write(theme, "index.js", "");
  write(
    theme,
    "styles/tokens.css",
    readFileSync(new URL("../packages/ui-theme/styles/tokens.css", import.meta.url), "utf8"),
  );
  const baselines = { "ui-theme": readContract(theme, "ui-theme") };
  for (const project of ["ui-react", "ui-react-select"]) {
    const staged = join(root, "dist", "packages", project);
    write(
      staged,
      "package.json",
      JSON.stringify({
        name: `@wintermuted/${project}`,
        version: "1.1.0",
        exports: { ".": { types: "./index.d.ts", default: "./index.js" } },
      }),
    );
    write(staged, "index.js", "");
    write(staged, "index.d.ts", "export interface Props { value?: string; }");
    baselines[project] = readContract(staged, project);
  }
  write(root, "dist/packages/ui-react/index.d.ts", "export interface Props { value: string; }");
  for (const project of Object.keys(baselines)) git("tag", `${project}@1.0.0`);
  const tags = git("tag", "--list");
  const report = await generateReport({
    root,
    baseline: async (project, version) => {
      assert.equal(version, "1.0.0");
      return { contract: baselines[project], evidence: { version, integrity: "test-checksum" } };
    },
  });
  assert.deepEqual(
    report.packages.map((row) => row.status),
    ["reported", "reported", "reported"],
  );
  assert.equal(
    report.packages[1].findings.filter((row) => row.kind === "direct-member-required").length,
    1,
  );
  assert.equal(report.packages[1].baseline.integrity, "test-checksum");
  assert.equal(report.packages[1].candidateVersion, "1.1.0");
  assert.equal(writeReport(report, join(root, "outputs"), null), 0);
  assert.equal(git("tag", "--list"), tags);
});

test("writes complete review reports without gating on detected breaks and escapes Markdown content", (t) => {
  const root = directory(t);
  const report = {
    schemaVersion: 1,
    revision: "a".repeat(40),
    packages: [
      {
        project: "ui-react",
        status: "reported",
        baseline: { tag: "ui-react@1.0.0", revision: "b".repeat(40) },
        gaps: [],
        findings: [{ kind: "symbol-removed", subject: "<script><SCRIPT>|`bad`\nline" }],
        declarationChanges: [],
      },
    ],
  };
  assert.equal(writeReport(report, root, null), 0);
  assert.deepEqual(JSON.parse(readFileSync(join(root, "report.json"), "utf8")), report);
  assert.match(markdown(report), /not a TypeScript compatibility proof/);
  assert.doesNotMatch(markdown(report), /<script>/i);
  assert.match(markdown(report), /&lt;script&gt;&lt;SCRIPT&gt;&#124;&#96;bad&#96;<br>line/);
});

test("loads verified tarballs without executing package scripts and rejects unsafe archive paths", async (t) => {
  const root = directory(t);
  write(
    root,
    "package/package.json",
    JSON.stringify({
      name: "@wintermuted/ui-react",
      version: "1.0.0",
      scripts: { postinstall: "exit 1" },
      exports: { ".": { types: "./index.d.ts", default: "./index.js" } },
    }),
  );
  write(root, "package/index.d.ts", "export declare const Value: string;");
  write(root, "package/index.js", "");
  const archive = join(root, "package.tgz");
  execFileSync("tar", ["-czf", archive, "-C", root, "package"]);
  const baseline = await publishedContract(
    "ui-react",
    "1.0.0",
    async (name, version, request, options) => {
      assert.equal(name, "@wintermuted/ui-react");
      assert.equal(version, "1.0.0");
      assert.equal(options.includeTarball, true);
      return {
        bytes: readFileSync(archive),
        integrity: "verified-by-inspectPublication",
        shasum: "checksum",
        tarball: "https://registry.npmjs.org/example.tgz",
      };
    },
  );
  assert.equal(
    baseline.contract.declarations["./index.d.ts"],
    "export declare const Value: string;",
  );
  assert.equal(baseline.evidence.version, "1.0.0");
  assert.equal(await publishedContract("ui-react", "1.0.0", async () => null), undefined);
  write(root, "outside.txt", "not a package member");
  execFileSync("tar", ["-czf", archive, "-C", root, "outside.txt"]);
  await assert.rejects(
    publishedContract("ui-react", "1.0.0", async () => ({
      bytes: readFileSync(archive),
    })),
    /Unsafe baseline archive path/,
  );
});

test("compatibility CI reports after compilation and always retains evidence without privileged PR writes", () => {
  const workflow = readFileSync(
    new URL("../.github/workflows/react-package.yml", import.meta.url),
    "utf8",
  );
  assert.ok(workflow.indexOf("npm run typecheck") > 0);
  assert.ok(workflow.indexOf("npm run typecheck") < workflow.indexOf("npm run api:report"));
  assert.match(workflow, /if: always\(\) && matrix.react == 19[\s\S]*name: public-api-report-/);
  assert.doesNotMatch(workflow, /pull-requests: write/);
});
