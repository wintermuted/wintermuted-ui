import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  cases,
  checkBoundary,
  checkCompiled,
  compare,
  formatSize,
  metrics,
  summary,
  transferSizes,
  validateBudgets,
  validateReport,
  verifyArtifacts,
} from "./package-sizes.mjs";

function fixture(directory) {
  const report = {
    schemaVersion: 1,
    revision: "a".repeat(40),
    runUrl: "https://github.com/wintermuted/wintermuted-ui/actions/runs/1",
    environment: {
      node: "v22.23.5",
      platform: "linux",
      arch: "x64",
      vite: "8",
      react: "19",
      reactDom: "19",
      reactSelect: "5",
    },
    lockSha256: "b".repeat(64),
    packages: Object.fromEntries(
      ["ui-theme", "ui-react", "ui-react-select"].map((name) => [
        name,
        { version: "1.0.0", tarballSha256: "c".repeat(64) },
      ]),
    ),
    cases: cases.map((definition) => {
      const content =
        definition.id === "core-all-library"
          ? "export const all = 1234567890;"
          : "export const one = 1;";
      const type = definition.kind === "css" ? "css" : "js";
      const path = `${definition.id}/entry.${type}`;
      if (directory) {
        mkdirSync(join(directory, definition.id), { recursive: true });
        writeFileSync(join(directory, path), content);
      }
      const sizes = transferSizes(content);
      return {
        id: definition.id,
        mode: definition.mode,
        entry: definition.entry,
        external:
          definition.mode !== "library"
            ? []
            : definition.kind === "select"
              ? ["react", "react-dom", "react-select"]
              : ["react", "react-dom"],
        files: [{ path, type, sha256: createHash("sha256").update(content).digest("hex"), sizes }],
        totals: { ...sizes },
        modules: [
          "<consumer>/entry.js",
          "<consumer>/node_modules/@wintermuted/ui-react/src/components/Button.js",
        ],
      };
    }),
  };
  const config = {
    schemaVersion: 1,
    baseline: {
      revision: report.revision,
      runUrl: report.runUrl,
      environment: { ...report.environment },
      lockSha256: report.lockSha256,
      packages: structuredClone(report.packages),
      cases: report.cases.map((row) => ({ id: row.id, totals: { ...row.totals } })),
    },
    rationale: "Reviewed finite headroom",
    limits: Object.fromEntries(report.cases.map((row) => [row.id, { ...row.totals }])),
  };
  return { report, config };
}

test("exact complete report and inclusive budget boundaries, one byte over fails for each metric", () => {
  for (const metric of metrics) {
    const { report, config } = fixture();
    assert.equal(validateReport(report), report);
    assert.equal(validateBudgets(config), config);
    assert.deepEqual(compare(report, config), []);
    report.cases[0].files[0].sizes[metric]++;
    report.cases[0].totals[metric]++;
    const [failure] = compare(report, config);
    assert.match(failure, new RegExp(`theme-aggregate ${metric}:`));
    assert.match(failure, /KB budget/);
    assert.match(failure, /require review/);
    assert.match(failure, /\+0\.001 KB/);
  }
});

test("missing, duplicate, unknown and inconsistent report fields cannot silently pass", () => {
  const mutations = [
    (report) => report.cases.pop(),
    (report) => {
      report.cases[1] = report.cases[0];
    },
    (report) => {
      report.extra = true;
    },
    (report) => {
      delete report.lockSha256;
    },
    (report) => {
      report.cases[0].totals.raw++;
    },
    (report) => {
      report.cases[0].files = [];
    },
    (report) => {
      report.cases[0].files[0].path = "../escape.css";
    },
    (report) => {
      report.cases[0].files[0].sha256 = "invalid";
    },
    (report) => {
      report.cases[0].totals.raw = NaN;
    },
    (report) => {
      report.cases[0].external = ["react"];
    },
    (report) => {
      report.cases[2].files[0].type = "css";
    },
    (report) => {
      report.revision = "unknown";
    },
  ];
  for (const mutate of mutations) {
    const { report } = fixture();
    mutate(report);
    assert.throws(() => validateReport(report));
  }
});

test("budgets reject absent cases, unknown cases, invalid numbers and unreviewed baseline shapes", () => {
  const mutations = [
    (config) => {
      delete config.limits["theme-helper"];
    },
    (config) => {
      config.limits.unknown = { raw: 1, gzip: 1, brotli: 1 };
    },
    (config) => {
      config.limits["theme-helper"].raw = Infinity;
    },
    (config) => {
      config.limits["theme-helper"].raw = -1;
    },
    (config) => {
      config.limits["theme-helper"].raw = 0.5;
    },
    (config) => {
      config.limits["theme-helper"].raw = 0;
    },
    (config) => {
      config.rationale = "";
    },
    (config) => {
      delete config.baseline;
    },
  ];
  for (const mutate of mutations) {
    const { config } = fixture();
    mutate(config);
    assert.throws(() => validateBudgets(config));
  }
});

test("real artifacts are required and verified, not trusted from JSON totals", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "wm-sizes-test-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { report } = fixture(directory);
  verifyArtifacts(report, directory);
  const path = join(directory, report.cases[0].files[0].path);
  writeFileSync(path, "changed");
  assert.throws(() => verifyArtifacts(report, directory), /Changed artifact/);
  rmSync(path);
  assert.throws(() => verifyArtifacts(report, directory), /Missing artifact/);
});

test("missing and source-only compiled artifacts fail before packaging", (t) => {
  const root = mkdtempSync(join(tmpdir(), "wm-compiled-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.throws(() => checkCompiled(root), /Missing compiled ui-react/);
  const path = join(root, "dist", "packages", "ui-react");
  mkdirSync(path, { recursive: true });
  const manifest = {
    name: "@wintermuted/ui-react",
    exports: { ".": { default: "./src/index.tsx" } },
  };
  writeFileSync(join(path, "package.json"), JSON.stringify(manifest));
  assert.throws(() => checkCompiled(root), /Expected compiled export/);
  manifest.exports["."].default = "./src/index.js";
  writeFileSync(join(path, "package.json"), JSON.stringify(manifest));
  assert.throws(() => checkCompiled(root), /Missing compiled export/);
});

test("boundary guards run on raw external imports and resolved modules, including Windows paths", () => {
  const find = (id) => cases.find((row) => row.id === id);
  for (const id of [
    "core-button-library",
    "core-interactive-consumer",
    "theme-helper",
    "theme-aggregate",
  ]) {
    for (const module of [
      "react-select",
      "react-select/base",
      "@wintermuted/ui-react-select",
      "C:\\consumer\\node_modules\\react-select\\dist\\index.js",
    ]) {
      assert.throws(() => checkBoundary(find(id), module), /forbidden select coupling/);
    }
  }
  for (const id of ["theme-helper", "theme-aggregate"]) {
    for (const module of ["react", "react/jsx-runtime", "react-dom/client"]) {
      assert.throws(() => checkBoundary(find(id), module), /React-free/);
    }
  }
  assert.throws(
    () => checkBoundary(find("select-library"), "@wintermuted/ui-react"),
    /must not depend on core/,
  );
  assert.throws(
    () => checkBoundary(find("theme-aggregate"), "@wintermuted/ui-react/theme"),
    /theme must not depend/,
  );
  assert.throws(() => checkBoundary(find("core-button-library"), "./styles.css"), /inject CSS/);
  checkBoundary(find("select-library"), "react-select");
  checkBoundary(find("core-button-library"), "react/jsx-runtime");
  checkBoundary(find("theme-aggregate"), "./styles.css");
});

test("tree shaking is compared with an emitted full-barrel reference even under loose budgets", () => {
  const { report, config } = fixture();
  const reference = report.cases.find((row) => row.id === "core-all-library");
  const button = report.cases.find((row) => row.id === "core-button-library");
  button.files[0].sizes.raw = reference.totals.raw;
  button.totals.raw = reference.totals.raw;
  config.limits[button.id].raw = reference.totals.raw * 2;
  assert.throws(() => compare(report, config), /tree shaking failed/);
});

test("a button bundle retaining unrelated implementations fails even if total size fits", () => {
  const { report, config } = fixture();
  report.cases
    .find((row) => row.id === "core-button-library")
    .modules.push("<consumer>/node_modules/@wintermuted/ui-react/src/components/Menu.js");
  assert.throws(() => compare(report, config), /unrelated core components/);
});

test("a changed measurement tool or peer environment requires explicit baseline review", () => {
  const { report, config } = fixture();
  report.environment.vite = "next";
  report.lockSha256 = "d".repeat(64);
  assert.match(compare(report, config)[0], /Measurement environment vite changed/);
  assert.match(summary(report, config), /Lockfile changed/);
});

test("a Node patch release keeps the baseline but a new Node line requires review", () => {
  const { report, config } = fixture();
  report.environment.node = "v22.23.9";
  assert.deepEqual(compare(report, config), []);
  report.environment.node = "v26.0.0";
  assert.match(
    compare(report, config)[0],
    /Measurement environment node changed from v22\.23\.5 to v26\.0\.0/,
  );
});

test("transfer sizes and human-readable comparison shape are explicit", () => {
  assert.deepEqual(transferSizes(""), { raw: 0, gzip: 0, brotli: 0 });
  assert.equal(transferSizes("test").raw, 4);
  assert.equal(formatSize(1024), "1.00 KB");
  assert.equal(formatSize(1024 * 1024), "1.00 MB");
  const { report, config } = fixture();
  const markdown = summary(report, config);
  assert.match(markdown, /\| Import \| Mode \| Raw KB \| Gzip KB \| Brotli KB \|/);
  assert.equal(
    markdown.split("\n").filter((line) => /^\| (theme|core|select)/.test(line)).length,
    cases.length,
  );
  assert.match(markdown, /0\.02 KB \/ 0\.02 KB \(\+0\.00 KB\)/);
  assert.match(markdown, /actions\/runs\/1/);
});

test("checked-in budgets validate and ordinary PR/push checks cannot choose collection-only mode", () => {
  validateBudgets(
    JSON.parse(readFileSync(new URL("./package-size-budgets.json", import.meta.url), "utf8")),
  );
  const workflow = readFileSync(
    new URL("../.github/workflows/package-sizes.yml", import.meta.url),
    "utf8",
  ).replaceAll("\r\n", "\n");
  assert.match(
    workflow,
    /name: Enforce reviewed package size budgets\n\s+if: github\.event_name != 'workflow_dispatch' \|\| inputs\.collect_only != true\n\s+run: npm run size:measure\n/,
  );
  assert.match(
    workflow,
    /name: Collect non-gating evidence for manual review\n\s+if: github\.event_name == 'workflow_dispatch' && inputs\.collect_only == true\n\s+run: npm run size:measure -- --collect/,
  );
  assert.match(workflow, /if: always\(\)/);
  assert.match(workflow, /if-no-files-found: error/);
});
