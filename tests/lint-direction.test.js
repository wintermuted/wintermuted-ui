import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import stylelint from "stylelint";

const root = fileURLToPath(new URL("../", import.meta.url));
const configFile = fileURLToPath(new URL("../.stylelintrc.json", import.meta.url));
const codeFilename = fileURLToPath(
  new URL("../packages/ui-theme/styles/components/fixture.css", import.meta.url),
);
const sharedRules = ["property-disallowed-list", "declaration-property-value-disallowed-list"];

async function physical(declaration) {
  const { results } = await stylelint.lint({
    code: `.fixture {\n  ${declaration};\n}\n`,
    configFile,
    codeFilename,
  });
  return (
    results[0].warnings.filter(
      (warning) => warning.rule === "declaration-property-value-disallowed-list",
    ).length > 0
  );
}

test("theme Stylelint rejects physical horizontal values that properties alone don't reveal", async () => {
  for (const declaration of [
    "background-position: right 0.45rem center",
    'background: url("chevron.svg") no-repeat left 0.5rem center',
    "background: linear-gradient(to right, red, blue)",
    "transform-origin: left center",
    "margin: 0 1rem 0 0",
    "padding: 0 0 0 1rem",
    "border-width: 0 1px 1px 0",
    "inset: 0 auto 0 0",
    "border-radius: 0 4px 4px 0",
  ])
    assert.equal(await physical(declaration), true, declaration);
  for (const declaration of [
    "padding: 0.5rem 1rem",
    "margin: 0 auto 1rem",
    "padding: var(--wm-control-padding-block, var(--wm-space-2)) var(--wm-control-padding-inline, var(--wm-space-3))",
    "background: linear-gradient(180deg, red, blue)",
    "background-position: center",
    "inset: 0",
    "border-radius: 4px 4px 0 0",
  ])
    assert.equal(await physical(declaration), false, declaration);
});

test("theme Stylelint takes its physical-CSS rules only from the shared i18n config", async () => {
  const own = JSON.parse(await readFile(configFile, "utf8"));
  const shared = JSON.parse(await readFile(join(root, ".stylelintrc.i18n.json"), "utf8"));
  assert.equal(own.extends.at(-1), "./.stylelintrc.i18n.json");
  const resolved = await stylelint.resolveConfig(codeFilename, { configFile });
  for (const rule of sharedRules) {
    assert.ok(!(rule in own.rules), `${rule} must be set only in .stylelintrc.i18n.json`);
    assert.deepEqual(resolved.rules[rule], shared.rules[rule], rule);
  }
  const nx = JSON.parse(await readFile(join(root, "nx.json"), "utf8"));
  assert.ok(nx.targetDefaults.lint.inputs.includes("{workspaceRoot}/.stylelintrc.i18n.json"));
});

test("lint:logical-css checks every stylesheet except build output and the exempt showcase layout", async () => {
  const { scripts } = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const [command, ...args] = scripts["lint:logical-css"]
    .split(" ")
    .map((argument) => argument.replace(/^"(.*)"$/, "$1"));
  assert.equal(command, "stylelint");
  assert.deepEqual(args.slice(0, 2), ["--config", ".stylelintrc.i18n.json"]);
  const ignore = await readFile(join(root, ".stylelintignore"), "utf8");
  assert.deepEqual(
    ignore.split(/\r?\n/).filter((line) => line.startsWith("packages/showcase/")),
    [
      "packages/showcase/src/styles/docs-search.css",
      "packages/showcase/src/styles/home.css",
      "packages/showcase/src/styles/showcase.css",
    ],
  );
  assert.match(ignore, /https:\/\/github\.com\/wintermuted\/wintermuted-ui\/issues\/168/);

  const workspace = await mkdtemp(join(tmpdir(), "wintermuted-logical-css-"));
  try {
    for (const file of [".stylelintrc.i18n.json", ".stylelintignore"])
      await cp(join(root, file), join(workspace, file));
    for (const [file, code] of Object.entries({
      "packages/ui-theme/styles/components/fixture.css": ".fixture { float: left; }",
      "packages/ui-prism/styles/prism.css": ".token { margin-left: 1rem; }",
      "packages/storybook/.storybook/preview.css": ".preview { text-align: right; }",
      "packages/showcase/src/examples/page-templates/landing.css": ".hero { left: 0; }",
      "starters/react/app.css": ".app { padding: 0 1rem 0 0; }",
      "packages/showcase/src/styles/showcase.css": ".docs-nav { left: 0; }",
      "packages/ui-theme/dist/wintermuted.css": ".built { left: 0; }",
    })) {
      await mkdir(dirname(join(workspace, file)), { recursive: true });
      await writeFile(join(workspace, file), `${code}\n`);
    }
    const cli = join(root, "node_modules", "stylelint", "bin", "stylelint.mjs");
    const result = spawnSync(process.execPath, [cli, ...args, "--formatter", "json"], {
      cwd: workspace,
      encoding: "utf8",
    });
    assert.ifError(result.error);
    assert.equal(result.status, 2, result.stdout + result.stderr);
    const report = JSON.parse(result.stdout.trim() || result.stderr);
    const flagged = Object.fromEntries(
      report.map(({ source, warnings }) => [
        relative(workspace, source).replaceAll("\\", "/"),
        warnings.map((warning) => warning.rule),
      ]),
    );
    assert.deepEqual(flagged, {
      "packages/ui-theme/styles/components/fixture.css": [
        "declaration-property-value-disallowed-list",
      ],
      "packages/ui-prism/styles/prism.css": ["property-disallowed-list"],
      "packages/storybook/.storybook/preview.css": ["declaration-property-value-disallowed-list"],
      "packages/showcase/src/examples/page-templates/landing.css": ["property-disallowed-list"],
      "starters/react/app.css": ["declaration-property-value-disallowed-list"],
    });
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
});
