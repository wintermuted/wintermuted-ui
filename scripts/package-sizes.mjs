import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

export const metrics = ["raw", "gzip", "brotli"];
export const cases = [
  {
    id: "theme-aggregate",
    mode: "consumer",
    kind: "css",
    entry: 'import "@wintermuted/ui-theme";',
  },
  {
    id: "theme-modular",
    mode: "consumer",
    kind: "css",
    entry: [
      'import "@wintermuted/ui-theme/styles/tokens.css";',
      'import "@wintermuted/ui-theme/styles/base.css";',
      'import "@wintermuted/ui-theme/styles/components/button.css";',
    ].join("\n"),
  },
  {
    id: "core-button-library",
    mode: "library",
    kind: "core",
    entry: 'export { Button } from "@wintermuted/ui-react";',
  },
  {
    id: "core-button-consumer",
    mode: "consumer",
    kind: "core",
    entry: 'export { Button } from "@wintermuted/ui-react";',
  },
  {
    id: "core-interactive-library",
    mode: "library",
    kind: "core",
    entry: 'export { Dialog, Tabs, Menu } from "@wintermuted/ui-react";',
  },
  {
    id: "core-interactive-consumer",
    mode: "consumer",
    kind: "core",
    entry: 'export { Dialog, Tabs, Menu } from "@wintermuted/ui-react";',
  },
  {
    id: "theme-helper",
    mode: "consumer",
    kind: "helper",
    entry: 'export { initTheme, getThemeScript } from "@wintermuted/ui-react/theme";',
  },
  {
    id: "select-library",
    mode: "library",
    kind: "select",
    entry: 'export { MultiSelect } from "@wintermuted/ui-react-select";',
  },
  {
    id: "select-consumer",
    mode: "consumer",
    kind: "select",
    entry: 'export { MultiSelect } from "@wintermuted/ui-react-select";',
  },
  {
    id: "core-all-library",
    mode: "library",
    kind: "core",
    entry: 'export * from "@wintermuted/ui-react";',
  },
];
const packageNames = ["ui-theme", "ui-react", "ui-react-select"];
const sha = (value) => createHash("sha256").update(value).digest("hex");
const keys = (value, expected, label) => {
  assert.ok(
    value && typeof value === "object" && !Array.isArray(value),
    `${label}: expected object`,
  );
  assert.deepEqual(
    Object.keys(value).sort(),
    [...expected].sort(),
    `${label}: unexpected/missing fields`,
  );
};
const sizes = (value, label) => {
  keys(value, metrics, label);
  for (const metric of metrics)
    assert.ok(
      Number.isSafeInteger(value[metric]) && value[metric] >= 0,
      `${label}.${metric}: expected nonnegative integer bytes`,
    );
};
const digest = (value, label) => assert.match(value, /^[a-f0-9]{64}$/, label);

export function transferSizes(content) {
  const buffer = Buffer.from(content);
  if (buffer.length === 0) return { raw: 0, gzip: 0, brotli: 0 };
  return {
    raw: buffer.length,
    gzip: gzipSync(buffer, { level: 9 }).length,
    brotli: brotliCompressSync(buffer, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length,
  };
}

export function formatSize(bytes) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    : `${(bytes / 1024).toFixed(bytes > 0 && bytes < 10 ? 3 : 2)} KB`;
}

export function nodeLine(version) {
  return version.replace(/^v/, "").split(".")[0];
}

function validateEvidence(report) {
  assert.match(report.revision, /^[a-f0-9]{40,64}$/);
  assert.match(
    report.runUrl,
    /^https:\/\/github\.com\/wintermuted\/wintermuted-ui\/actions\/runs\/\d+$/,
  );
  keys(
    report.environment,
    ["node", "platform", "arch", "vite", "react", "reactDom", "reactSelect"],
    "environment",
  );
  for (const value of Object.values(report.environment))
    assert.ok(typeof value === "string" && value.length > 0);
  digest(report.lockSha256, "lockSha256");
  keys(report.packages, packageNames, "packages");
  for (const value of Object.values(report.packages)) {
    keys(value, ["version", "tarballSha256"], "package");
    assert.ok(typeof value.version === "string" && value.version.length > 0);
    digest(value.tarballSha256, "tarballSha256");
  }
}

export function validateReport(report) {
  keys(
    report,
    ["schemaVersion", "revision", "runUrl", "environment", "lockSha256", "packages", "cases"],
    "report",
  );
  assert.equal(report.schemaVersion, 1);
  validateEvidence(report);
  assert.equal(report.cases.length, cases.length, "Report must contain the complete import matrix");
  for (const [index, definition] of cases.entries()) {
    const row = report.cases[index];
    keys(row, ["id", "mode", "entry", "external", "files", "totals", "modules"], definition.id);
    assert.equal(row.id, definition.id);
    assert.equal(row.mode, definition.mode);
    assert.equal(row.entry, definition.entry);
    assert.deepEqual(row.external, peers(definition));
    assert.ok(
      Array.isArray(row.modules) && row.modules.every((value) => typeof value === "string"),
    );
    assert.ok(Array.isArray(row.files) && row.files.length > 0, `${row.id}: missing output files`);
    const names = new Set();
    const totals = { raw: 0, gzip: 0, brotli: 0 };
    for (const file of row.files) {
      keys(file, ["path", "type", "sha256", "sizes"], `${row.id} file`);
      assert.ok(
        typeof file.path === "string" &&
          !isAbsolute(file.path) &&
          !file.path.includes("\\") &&
          !file.path.split("/").includes("..") &&
          file.path.startsWith(`${row.id}/`),
        "Unsafe artifact path",
      );
      assert.ok(!names.has(file.path), "Duplicate artifact");
      names.add(file.path);
      assert.ok(["js", "css"].includes(file.type) && file.path.endsWith(`.${file.type}`));
      digest(file.sha256, "artifact sha256");
      sizes(file.sizes, file.path);
      for (const metric of metrics) totals[metric] += file.sizes[metric];
    }
    sizes(row.totals, row.id);
    assert.deepEqual(row.totals, totals, `${row.id}: invalid totals`);
    assert.ok(
      row.files.some(
        (file) => file.type === (definition.kind === "css" ? "css" : "js") && file.sizes.raw > 0,
      ),
      `${row.id}: expected nonempty ${definition.kind === "css" ? "CSS" : "JavaScript"}`,
    );
    if (definition.kind !== "css")
      assert.ok(
        row.files.every((file) => file.type === "js"),
        `${row.id}: unexpected implicit CSS`,
      );
  }
  return report;
}

export function validateBudgets(config) {
  keys(config, ["schemaVersion", "baseline", "rationale", "limits"], "budgets");
  assert.equal(config.schemaVersion, 1);
  keys(
    config.baseline,
    ["revision", "runUrl", "environment", "lockSha256", "packages", "cases"],
    "baseline",
  );
  validateEvidence(config.baseline);
  assert.equal(config.baseline.cases.length, cases.length);
  for (const [index, definition] of cases.entries()) {
    const row = config.baseline.cases[index];
    keys(row, ["id", "totals"], "baseline case");
    assert.equal(row.id, definition.id);
    sizes(row.totals, `baseline ${row.id}`);
    assert.ok(row.totals.raw > 0, "Baseline output must be nonempty");
  }
  assert.ok(typeof config.rationale === "string" && config.rationale.length > 0);
  keys(
    config.limits,
    cases.map((row) => row.id),
    "limits",
  );
  for (const row of config.baseline.cases) {
    sizes(config.limits[row.id], row.id);
    for (const metric of metrics)
      assert.ok(
        config.limits[row.id][metric] >= row.totals[metric],
        `${row.id}.${metric}: limit below reviewed baseline`,
      );
  }
  return config;
}

export function verifyArtifacts(report, directory) {
  validateReport(report);
  for (const row of report.cases)
    for (const file of row.files) {
      const path = resolve(directory, file.path);
      const rel = relative(resolve(directory), path);
      assert.ok(
        rel && !rel.startsWith("..") && !isAbsolute(rel),
        "Artifact escapes report directory",
      );
      assert.ok(existsSync(path), `Missing artifact: ${file.path}`);
      const buffer = readFileSync(path);
      assert.equal(sha(buffer), file.sha256, `Changed artifact: ${file.path}`);
      assert.deepEqual(transferSizes(buffer), file.sizes, `Incorrect sizes: ${file.path}`);
    }
}

export function compare(report, config) {
  validateReport(report);
  validateBudgets(config);
  const failures = [];
  for (const key of Object.keys(report.environment)) {
    // .nvmrc pins only Node's major line, so patch releases don't need a new baseline.
    const same =
      key === "node"
        ? nodeLine(report.environment.node) === nodeLine(config.baseline.environment.node)
        : report.environment[key] === config.baseline.environment[key];
    if (!same) {
      failures.push(
        `Measurement environment ${key} changed from ${config.baseline.environment[key]} to ${report.environment[key]}; collect and review new evidence before updating the baseline.`,
      );
    }
  }
  for (const row of report.cases)
    for (const metric of metrics) {
      const limit = config.limits[row.id][metric];
      if (row.totals[metric] > limit)
        failures.push(
          `${row.id} ${metric}: ${formatSize(row.totals[metric])} > ${formatSize(limit)} budget (+${formatSize(row.totals[metric] - limit)}). Inspect emitted files/modules; budget increases require review.`,
        );
    }
  const byId = Object.fromEntries(report.cases.map((row) => [row.id, row]));
  for (const id of ["core-button-library", "core-interactive-library"]) {
    assert.ok(
      byId[id].totals.raw < byId["core-all-library"].totals.raw,
      `${id}: tree shaking failed; selective import is not smaller than the full public barrel`,
    );
  }
  const buttonModules = byId["core-button-library"].modules;
  assert.ok(
    buttonModules.some((id) => id.endsWith("/ui-react/src/components/Button.js")),
    "Button implementation missing from emitted output",
  );
  assert.ok(
    buttonModules.every(
      (id) => !id.includes("/ui-react/src/components/") || id.endsWith("/Button.js"),
    ),
    "Button import retained unrelated core components",
  );
  return failures;
}

export function summary(report, config) {
  const lines = [
    "# Package import sizes",
    "",
    `Revision: \`${report.revision}\``,
    "",
    `[CI evidence](${report.runUrl})`,
    "",
    "KB = 1024 bytes. Each cell is current / budget (delta from reviewed baseline).",
    "",
    "| Import | Mode | Raw KB | Gzip KB | Brotli KB |",
    "| --- | --- | --- | --- | --- |",
  ];
  if (config && report.lockSha256 !== config.baseline.lockSha256) {
    lines.splice(
      6,
      0,
      "**Lockfile changed**: inspect dependency changes alongside these sizes.",
      "",
    );
  }
  if (!config) lines.splice(6, 0, "**Collection-only evidence: budgets were not enforced.**", "");
  for (const row of report.cases) {
    const baseline = config?.baseline.cases.find((value) => value.id === row.id);
    lines.push(
      `| ${row.id} | ${row.mode} | ${metrics
        .map((metric) => {
          const actual = formatSize(row.totals[metric]);
          if (!config) return actual;
          const delta = row.totals[metric] - baseline.totals[metric];
          return `${actual} / ${formatSize(config.limits[row.id][metric])} (${delta >= 0 ? "+" : "-"}${formatSize(Math.abs(delta))})`;
        })
        .join(" | ")} |`,
    );
  }
  return `${lines.join("\n")}\n`;
}

function peers(definition) {
  if (definition.mode !== "library") return [];
  return definition.kind === "select"
    ? ["react", "react-dom", "react-select"]
    : ["react", "react-dom"];
}

export function checkBoundary(definition, id, importer = "") {
  const normalized = `${importer}\n${id}`.replaceAll("\\", "/");
  const has = (name) => new RegExp(`(?:^|[\\n/])${name}(?:/|$)`).test(normalized);
  for (const vendor of [
    "lucide",
    "prismjs",
    "mermaid",
    "@wintermuted/ui-lucide",
    "@wintermuted/ui-prism",
    "@wintermuted/ui-mermaid",
  ]) {
    if (has(vendor))
      throw new Error(
        `${definition.id}: forbidden runtime adapter coupling: ${id} from ${importer}`,
      );
  }
  if (
    definition.kind !== "select" &&
    (has("react-select") || has("@wintermuted/ui-react-select"))
  ) {
    throw new Error(`${definition.id}: forbidden select coupling: ${id} from ${importer}`);
  }
  if (definition.kind === "select" && has("@wintermuted/ui-react")) {
    throw new Error(`${definition.id}: adapter must not depend on core: ${id} from ${importer}`);
  }
  if (definition.kind === "css" && has("@wintermuted/ui-react")) {
    throw new Error(
      `${definition.id}: theme must not depend on the React package: ${id} from ${importer}`,
    );
  }
  if (["css", "helper"].includes(definition.kind) && (has("react") || has("react-dom"))) {
    throw new Error(`${definition.id}: React-free entry imports React: ${id} from ${importer}`);
  }
  if (definition.kind !== "css" && /\.css(?:$|\?)/.test(id)) {
    throw new Error(`${definition.id}: React/helper entry must not inject CSS: ${id}`);
  }
}

export function checkCompiled(root) {
  for (const name of ["ui-react", "ui-react-select"]) {
    const directory = join(root, "dist", "packages", name);
    assert.ok(
      existsSync(join(directory, "package.json")),
      `Missing compiled ${name}; use CI-built Nx output, never source TSX.`,
    );
    const manifest = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
    assert.equal(manifest.name, `@wintermuted/${name}`);
    assert.equal(manifest.scripts?.prepack, undefined, "Source prepack guard must not be bypassed");
    for (const target of Object.values(manifest.exports)) {
      for (const [condition, path] of Object.entries(target)) {
        assert.ok(
          condition === "types" ? path.endsWith(".d.ts") : path.endsWith(".js"),
          "Expected compiled export",
        );
        assert.ok(existsSync(join(directory, path)), `Missing compiled export ${name}/${path}`);
      }
    }
  }
}

export async function measure(root, output) {
  assert.equal(
    process.env.CI,
    "true",
    "Consumer bundling is CI-owned; locally inspect downloaded reports only.",
  );
  assert.equal(
    nodeLine(process.version),
    readFileSync(join(root, ".nvmrc"), "utf8").trim(),
    "Measurements require the reviewed Node line in .nvmrc",
  );
  assert.equal(process.platform, "linux", "Measurements require the CI Linux environment");
  assert.equal(process.arch, "x64", "Measurements require the CI x64 environment");
  checkCompiled(root);
  assert.ok(process.env.npm_execpath, "Run through npm run size:measure");
  const { build } = await import("vite");
  const work = join(root, "node_modules", ".wm-size-consumer");
  const require = createRequire(join(root, "package.json"));
  const version = (name) =>
    JSON.parse(readFileSync(require.resolve(`${name}/package.json`), "utf8")).version;
  const report = {
    schemaVersion: 1,
    revision: process.env.GITHUB_SHA,
    runUrl: `https://github.com/wintermuted/wintermuted-ui/actions/runs/${process.env.GITHUB_RUN_ID}`,
    environment: {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      vite: version("vite"),
      react: version("react"),
      reactDom: version("react-dom"),
      reactSelect: version("react-select"),
    },
    lockSha256: sha(readFileSync(join(root, "package-lock.json"))),
    packages: {},
    cases: [],
  };
  mkdirSync(work);
  try {
    writeFileSync(join(work, "package.json"), JSON.stringify({ private: true, type: "module" }));
    for (const name of packageNames) {
      const source =
        name === "ui-theme" ? join(root, "packages", name) : join(root, "dist", "packages", name);
      const [packed] = JSON.parse(
        execFileSync(
          process.execPath,
          [process.env.npm_execpath, "pack", source, "--json", "--pack-destination", work],
          { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
        ),
      );
      assert.ok(
        !packed.files.some((file) => /\.tsx?$/.test(file.path) && !file.path.endsWith(".d.ts")),
        "Packed TS implementation",
      );
      const target = join(work, "node_modules", "@wintermuted", name);
      mkdirSync(target, { recursive: true });
      execFileSync("tar", [
        "-xzf",
        join(work, packed.filename),
        "--strip-components=1",
        "-C",
        target,
      ]);
      report.packages[name] = {
        version: packed.version,
        tarballSha256: sha(readFileSync(join(work, packed.filename))),
      };
    }
    for (const definition of cases) {
      const entry = join(work, "entry.js");
      writeFileSync(entry, `${definition.entry}\n`);
      const external = peers(definition);
      const modules = new Set();
      const normalizedModule = (id) =>
        id.replaceAll(work, "<consumer>").replaceAll(root, "<root>").replaceAll("\\", "/");
      const result = await build({
        root: work,
        configFile: false,
        logLevel: "warn",
        define: { "process.env.NODE_ENV": JSON.stringify("production") },
        plugins: [
          {
            name: "wm-size-boundaries",
            enforce: "pre",
            resolveId(id, importer) {
              checkBoundary(definition, id, importer);
            },
            transform(_code, id) {
              checkBoundary(definition, id);
            },
          },
        ],
        build: {
          write: false,
          target: "es2020",
          minify: "oxc",
          cssMinify: "lightningcss",
          sourcemap: false,
          lib: { entry, formats: ["es"], fileName: () => "entry.js", cssFileName: "style" },
          rolldownOptions: {
            external(id, importer) {
              checkBoundary(definition, id, importer);
              return external.some((peer) => id === peer || id.startsWith(`${peer}/`));
            },
            output: {
              entryFileNames: "entry.js",
              chunkFileNames: "chunk-[hash].js",
              assetFileNames: "[name][extname]",
            },
          },
        },
      });
      const outputs = Array.isArray(result)
        ? result.flatMap((value) => value.output)
        : result.output;
      const files = [];
      for (const artifact of outputs) {
        assert.ok(
          /\.(?:js|css)$/.test(artifact.fileName),
          `Unexpected emitted asset: ${artifact.fileName}`,
        );
        const content = artifact.type === "chunk" ? artifact.code : artifact.source;
        if (artifact.type === "chunk") {
          for (const [id, info] of Object.entries(artifact.modules)) {
            if (info.renderedLength > 0) modules.add(normalizedModule(id));
          }
        }
        const path = `${definition.id}/${artifact.fileName}`;
        mkdirSync(dirname(join(output, path)), { recursive: true });
        writeFileSync(join(output, path), content);
        files.push({
          path,
          type: artifact.fileName.endsWith(".css") ? "css" : "js",
          sha256: sha(content),
          sizes: transferSizes(content),
        });
      }
      files.sort((a, b) => a.path.localeCompare(b.path));
      report.cases.push({
        id: definition.id,
        mode: definition.mode,
        entry: definition.entry,
        external,
        files,
        totals: Object.fromEntries(
          metrics.map((metric) => [
            metric,
            files.reduce((total, file) => total + file.sizes[metric], 0),
          ]),
        ),
        modules: [...modules].sort(),
      });
    }
    validateReport(report);
    writeFileSync(join(output, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
    return report;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

async function main() {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const args = process.argv.slice(2);
  assert.ok(
    args.length <= 1 && (!args.length || args[0] === "--collect"),
    "Only --collect is supported",
  );
  const output = join(root, "test-results", "package-sizes");
  rmSync(output, { recursive: true, force: true });
  mkdirSync(output, { recursive: true });
  const report = await measure(root, output);
  const repeatedOutput = join(output, "repeated");
  mkdirSync(repeatedOutput);
  const repeated = await measure(root, repeatedOutput);
  verifyArtifacts(repeated, repeatedOutput);
  assert.deepEqual(
    repeated,
    report,
    "Measurements are not reproducible; inspect original/repeated outputs before changing budgets",
  );
  const config =
    args[0] === "--collect"
      ? undefined
      : validateBudgets(
          JSON.parse(readFileSync(join(root, "scripts", "package-size-budgets.json"), "utf8")),
        );
  if (config) writeFileSync(join(output, "budgets.json"), `${JSON.stringify(config, null, 2)}\n`);
  verifyArtifacts(report, output);
  const markdown = summary(report, config);
  writeFileSync(join(output, "summary.md"), markdown);
  console.log(markdown);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const { appendFileSync } = await import("node:fs");
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
  }
  if (config) {
    const failures = compare(report, config);
    writeFileSync(
      join(output, "comparison.json"),
      `${JSON.stringify(
        {
          schemaVersion: 1,
          revision: report.revision,
          baselineRevision: config.baseline.revision,
          passed: failures.length === 0,
          failures,
        },
        null,
        2,
      )}\n`,
    );
    assert.equal(failures.length, 0, failures.join("\n"));
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    await main();
  } catch (error) {
    const output = fileURLToPath(new URL("../test-results/package-sizes/", import.meta.url));
    mkdirSync(output, { recursive: true });
    writeFileSync(join(output, "failure.txt"), `${error.stack ?? error}\n`);
    throw error;
  }
}
