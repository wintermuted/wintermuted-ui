import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { diagnoseConsumer, satisfiesKnownRange } from "./consumer-diagnostics.mjs";

const theme = "@wintermuted/ui-theme";
const core = "@wintermuted/ui-react";
const adapter = "@wintermuted/ui-react-select";
const manifests = ["ui-theme", "ui-react", "ui-react-select"].map((name) =>
  JSON.parse(readFileSync(new URL(`../packages/${name}/package.json`, import.meta.url), "utf8")),
);
const peers = ["react", "react-dom"].map((name) => ({ name, version: "18.3.1" }));
const css = `import "${theme}/index.css";`;
function submission(code = css, selected = [theme]) {
  const libraries = structuredClone(manifests.filter((item) => selected.includes(item.name)));
  const needsReact = selected.some((name) => name !== theme);
  return {
    manifest: {
      dependencies: {
        ...Object.fromEntries(libraries.map((item) => [item.name, item.version])),
        ...(needsReact ? { react: "^18.3.0", "react-dom": "^18.3.0" } : {}),
        ...(selected.includes(adapter) ? { "react-select": "^5.8.0" } : {}),
      },
    },
    sources: [{ path: "entry.tsx", code }],
    installedManifests: [
      ...libraries,
      ...(needsReact ? structuredClone(peers) : []),
      ...(selected.includes(adapter) ? [{ name: "react-select", version: "5.10.2" }] : []),
    ],
  };
}
const codes = (report) => report.findings.map((item) => item.code);

test("CSS-only, native Select, standalone MultiSelect, and React-free helpers pass", () => {
  for (const input of [
    submission(),
    submission(`${css} import { Select } from "${core}";`, [theme, core]),
    submission(`${css} import { MultiSelect } from "${adapter}";`, [theme, adapter]),
    submission(`import { initTheme } from "${core}/theme";`, [theme, core]),
  ])
    assert.equal(diagnoseConsumer(input).exitCode, 0, JSON.stringify(diagnoseConsumer(input)));
  const adapterInput = submission(`${css} import { MultiSelect } from "${adapter}";`, [
    theme,
    adapter,
  ]);
  assert.ok(!Object.hasOwn(adapterInput.manifest.dependencies, core));
});

test("removed paths produce precise destinations in imports, exports, dynamic imports, require and type imports", () => {
  for (const [path, destination] of [
    [`${theme}/react`, core],
    [`${theme}/react/select`, adapter],
    [`${theme}/theme`, `${core}/theme`],
    [`${core}/select`, adapter],
  ]) {
    for (const statement of [
      `import { Thing as Alias } from "${path}";`,
      `export { Thing } from "${path}";`,
      `const value = import("${path}");`,
      `const value = require("${path}");`,
      `type Thing = import("${path}").Thing;`,
      `import type { Thing } from "${path}";`,
    ]) {
      const report = diagnoseConsumer(submission(statement));
      const finding = report.findings.find((item) => item.code === "removed-import");
      assert.ok(finding?.message.includes(`Use ${destination}`), statement);
      assert.equal(finding.path, "entry.tsx");
      assert.equal(finding.line, 1);
    }
  }
});

test("select confusion is actionable and ignores comments and unrelated packages", () => {
  for (const code of [
    `import { MultiSelect as Picker } from "${core}";`,
    `import { Select } from "${adapter}";`,
  ]) {
    assert.ok(
      codes(diagnoseConsumer(submission(`${css} ${code}`, [theme, core, adapter]))).includes(
        "select-package",
      ),
    );
  }
  assert.equal(
    diagnoseConsumer(
      submission(`${css} // import "${theme}/react";\nimport Other from "another-package";`),
    ).exitCode,
    0,
  );
  assert.ok(
    !codes(
      diagnoseConsumer(
        submission(`${css} import * as Select from "${adapter}";`, [theme, adapter]),
      ),
    ).includes("select-package"),
  );
});

test("missing direct declarations, required peers, CSS and private subpaths are reported", () => {
  const input = submission(`import { Select } from "${core}";`, [theme, core]);
  delete input.manifest.dependencies[core];
  delete input.manifest.dependencies.react;
  const found = codes(diagnoseConsumer(input));
  for (const code of ["direct-dependency", "required-peer", "explicit-css"])
    assert.ok(found.includes(code));
  assert.ok(
    codes(diagnoseConsumer(submission(`import "${core}/src/index";`))).includes(
      "unsupported-subpath",
    ),
  );
  const adapterInput = submission(`${css} import { MultiSelect } from "${adapter}";`, [
    theme,
    adapter,
  ]);
  delete adapterInput.manifest.dependencies["react-select"];
  assert.match(
    diagnoseConsumer(adapterInput).findings.find((item) => item.code === "required-peer").message,
    /react-select/,
  );
});

test("type-only components do not require CSS; modular and unsubmitted CSS need review", () => {
  assert.ok(
    !codes(
      diagnoseConsumer(submission(`import type { ButtonProps } from "${core}";`, [theme, core])),
    ).includes("explicit-css"),
  );
  const input = submission(
    `import "${theme}/styles/tokens.css"; import { Select } from "${core}";`,
    [theme, core],
  );
  assert.match(
    diagnoseConsumer(input).findings.find((item) => item.code === "explicit-css").message,
    /Modular CSS/,
  );
});

test("actual manifest ranges, not equal package versions or current source versions, establish compatibility", () => {
  const input = submission(`${css} import { MultiSelect } from "${adapter}";`, [theme, adapter]);
  const actual = input.installedManifests.find((item) => item.name === adapter);
  actual.dependencies = { [theme]: "^1.0.0" };
  const report = diagnoseConsumer(input);
  assert.ok(codes(report).includes("incompatible-version"));
  assert.equal(
    report.compatibility.find((item) => item.package === adapter && item.dependency === theme)
      .contract,
    "submitted-installed",
  );
  assert.equal(
    diagnoseConsumer(
      submission(`${css} import { MultiSelect } from "${adapter}";`, [theme, adapter]),
    ).exitCode,
    0,
  );
});

test("absent installed manifests, arbitrary specs and prereleases stay unknown", () => {
  const input = submission();
  input.installedManifests = [];
  const report = diagnoseConsumer(input);
  assert.ok(codes(report).includes("installed-contract-unknown"));
  assert.match(report.findings[0].message, /not proof/);
  for (const range of ["workspace:*", "file:../theme", "~2.0.0", "latest", ">=2.0.0", "2"]) {
    assert.equal(satisfiesKnownRange("2.0.2", range), "unknown");
  }
  assert.equal(satisfiesKnownRange("2.0.2-beta.1", "^2.0.0"), "unknown");
  assert.equal(satisfiesKnownRange("18.2.0", "^18.3.0 || ^19.0.0"), "incompatible");
  assert.equal(satisfiesKnownRange("19.1.0", "^18.3.0 || ^19.0.0"), "compatible");
  assert.equal(satisfiesKnownRange("0.1.3", "^0.1.2"), "compatible");
  assert.equal(satisfiesKnownRange("0.2.0", "^0.1.2"), "incompatible");
  assert.equal(satisfiesKnownRange("0.0.3", "^0.0.2"), "incompatible");
});

test("consumer version mismatches are checked without inventing peer version equality", () => {
  const input = submission();
  input.manifest.dependencies[theme] = "1.0.0";
  assert.ok(codes(diagnoseConsumer(input)).includes("incompatible-version"));
  const native = submission(`${css} import { Select } from "${core}";`, [theme, core]);
  native.installedManifests.find((item) => item.name === "react-dom").version = "19.0.0";
  assert.equal(diagnoseConsumer(native).exitCode, 0);
});

test("incompatible installed React, React DOM and adapter peer versions name the required destination range", () => {
  for (const [name, actual] of [
    ["react", "17.0.2"],
    ["react-dom", "18.2.0"],
    ["react-select", "4.3.1"],
  ]) {
    const input = submission(`${css} import { MultiSelect } from "${adapter}";`, [theme, adapter]);
    input.installedManifests.find((item) => item.name === name).version = actual;
    const finding = diagnoseConsumer(input).findings.find(
      (item) => item.code === "incompatible-version",
    );
    assert.ok(finding?.message.includes(name));
    assert.ok(finding.message.includes(actual));
    assert.match(finding.message, /requires.*\^/);
  }
});

test("optional missing peers are not required, malformed data fails, and syntax/computed imports need review", () => {
  const input = submission();
  input.installedManifests[0].peerDependencies = { optional: "^1.0.0" };
  input.installedManifests[0].peerDependenciesMeta = { optional: { optional: true } };
  assert.equal(diagnoseConsumer(input).exitCode, 0);
  for (const value of [
    null,
    {},
    { ...input, sources: [{}] },
    { ...input, installedManifests: [{ name: theme }] },
    { ...input, manifest: { dependencies: { [theme]: 2 } } },
    { ...input, installedManifests: [input.installedManifests[0], input.installedManifests[0]] },
  ]) {
    assert.throws(() => diagnoseConsumer(value));
  }
  assert.ok(codes(diagnoseConsumer(submission("import ???"))).includes("syntax"));
  assert.ok(codes(diagnoseConsumer(submission("import(target)"))).includes("computed-import"));
});

test("CLI returns 0/1/2, redacts code by omission, and never executes submitted code", () => {
  const temp = mkdtempSync(join(tmpdir(), "wm-diagnostics-"));
  try {
    const sentinel = join(temp, "executed");
    const file = join(temp, "submission.json");
    const run = (value) => {
      writeFileSync(file, JSON.stringify(value));
      return spawnSync(
        process.execPath,
        [fileURLToPath(new URL("./consumer-diagnostics.mjs", import.meta.url)), file],
        { encoding: "utf8" },
      );
    };
    const inert = submission(
      `${css} require("node:fs").writeFileSync(${JSON.stringify(sentinel)}, "PRIVATE_SENTINEL");`,
    );
    const passed = run(inert);
    assert.equal(passed.status, 0, passed.stderr);
    assert.ok(!passed.stdout.includes("PRIVATE_SENTINEL"));
    assert.equal(existsSync(sentinel), false);
    assert.equal(run(submission(`import "${theme}/react";`)).status, 1);
    assert.equal(run({}).status, 2);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
