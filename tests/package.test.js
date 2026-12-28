import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";

const root = new URL("../packages/ui-theme/", import.meta.url);
const pkg = JSON.parse(await readFile(new URL("package.json", root), "utf8"));

test("consumer guidance has valid package-local README links and declared package files", async () => {
  for (const project of ["ui-theme", "ui-react", "ui-react-select"]) {
    const source = new URL(`../${project}/`, root);
    const manifest = JSON.parse(await readFile(new URL("package.json", source), "utf8"));
    const readme = await readFile(new URL("README.md", source), "utf8");
    assert.match(readme, /\[consumer agent guide\]\(\.\/AGENTS\.md\)/, project);
    assert.ok(manifest.files.includes("AGENTS.md"), project);
    const guide = await readFile(new URL("AGENTS.md", source), "utf8");
    for (const [, target] of guide.matchAll(/\]\((\.\/[^)]+)\)/g)) {
      const [file, anchor] = target.split("#");
      const content = await readFile(new URL(file, source), "utf8");
      if (anchor) {
        const headings = [...content.matchAll(/^#+ (.+)$/gm)].map(([, heading]) =>
          heading
            .toLowerCase()
            .replace(/[^\w\s-]/g, "")
            .replace(/\s/g, "-"),
        );
        assert.ok(headings.includes(anchor), `${project}: ${target}`);
      }
    }
  }
});

test("all exports exist and legacy CSS entry points remain CSS-only", async () => {
  for (const [name, target] of Object.entries(pkg.exports)) {
    for (const path of typeof target === "string" ? [target] : Object.values(target)) {
      await access(new URL(path, root));
    }
    if (name.endsWith(".css")) assert.equal(target, name);
  }
  assert.equal(pkg.exports["."], "./index.js");
  assert.doesNotMatch(await readFile(new URL("index.js", root), "utf8"), /react/);
  assert.equal(pkg.peerDependencies, undefined);
  assert.equal(pkg.peerDependenciesMeta, undefined);
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.typesVersions, undefined);
  assert.equal(pkg.scripts.prepack, undefined);
  assert.equal(pkg.nx.implicitDependencies, undefined);
  for (const name of ["./react", "./react/select", "./theme"]) {
    assert.equal(pkg.exports[name], undefined);
  }
});

test("every component stylesheet is publicly exported and registered", async () => {
  const { readdir } = await import("node:fs/promises");
  const barrel = await readFile(new URL("styles/components.css", root), "utf8");
  for (const file of await readdir(new URL("styles/components/", root))) {
    assert.ok(pkg.exports[`./styles/components/${file}`], file);
    assert.ok(barrel.includes(`./components/${file}`), file);
  }
});

test("transferred controls retain context-free sources, explicit CSS and public type exports", async () => {
  const reactRoot = new URL("../ui-react/src/", root);
  const barrel = await readFile(new URL("index.tsx", reactRoot), "utf8");
  const interfaces = await readFile(new URL("interfaces.ts", reactRoot), "utf8");
  for (const name of [
    "ToggleGroup",
    "FacetFilter",
    "SortableTableHeader",
    "StatCard",
    "RankedBarList",
    "Toast",
    "ColorPicker",
    "NumberStepper",
    "LanguageSelector",
    "PageHeader",
    "Breadcrumbs",
    "PreviewImage",
    "FilterPanel",
    "LoadStatus",
    "RefreshAction",
    "ActionDisclosure",
  ]) {
    assert.ok(barrel.includes(`export { ${name} } from "./components/${name}.js"`), name);
    assert.ok(barrel.includes(`${name}Props`), `${name} public props`);
    assert.ok(interfaces.includes(`export interface ${name}Props`), name);
    const source = await readFile(new URL(`components/${name}.tsx`, reactRoot), "utf8");
    assert.doesNotMatch(
      source,
      /wm-staged|game-of-life|ui-staging|@inventory\/|lucide|react-router|i18next|localStorage|indexedDB|setTimeout|App\.css/,
    );
    assert.doesNotMatch(source, /import\s+["'][^"']+\.css["']/);
    for (const match of source.matchAll(/from\s+["'](\.[^"']+)["']/g))
      assert.ok(match[1].endsWith(".js"), match[1]);
  }
  for (const name of [
    "color-picker",
    "ranked-bar-list",
    "number-stepper",
    "language-selector",
    "filter-panel",
    "load-status",
    "action-disclosure",
  ]) {
    const css = await readFile(new URL(`styles/components/${name}.css`, root), "utf8");
    assert.doesNotMatch(css, /wm-staged|grid-overlay-controls|play-about|App\.css/);
  }
});

test("loading and disclosure transfer resolves only package-owned modules without ambient CSS types", async () => {
  const reactRoot = new URL("../ui-react/src/", root);
  for (const name of ["LoadStatus", "RefreshAction", "ActionDisclosure"]) {
    const source = await readFile(new URL(`components/${name}.tsx`, reactRoot), "utf8");
    for (const [, specifier] of source.matchAll(/(?:from\s+|import\s*)["']([^"']+)["']/g)) {
      if (specifier === "react") continue;
      assert.match(specifier, /^\.\.?\/[^/]+\.js$/, `${name}: ${specifier}`);
      const target = new URL(
        specifier.replace(
          /\.js$/,
          specifier.includes("interfaces") || specifier.includes("utils") ? ".ts" : ".tsx",
        ),
        new URL(`components/${name}.tsx`, reactRoot),
      );
      await access(target);
    }
    assert.doesNotMatch(
      source,
      /@overworld|ui-staging|react-router|mapbox|localStorage|sessionStorage|fetch\s*\(|Date\.now|navigator\.|TriMet|Portland|planner-|places-|arrival/i,
    );
    assert.doesNotMatch(source, /vite\/client|\.css["']/);
  }
  const barrel = await readFile(new URL("index.tsx", reactRoot), "utf8");
  assert.equal(barrel.replace(/export[\s\S]*?from\s+["'][^"']+["'];/g, "").trim(), "");
  for (const name of ["LoadIssue", "LoadStatusHelp", "ActionDisclosureAction"])
    assert.ok(barrel.includes(name), name);
  const storybook = JSON.parse(await readFile(new URL("../storybook/package.json", root), "utf8"));
  const lock = JSON.parse(await readFile(new URL("../../package-lock.json", root), "utf8"));
  for (const name of ["ui-react", "ui-react-select", "ui-theme"]) {
    const dependency = `@wintermuted/${name}`;
    assert.equal(
      storybook.dependencies[dependency],
      "*",
      "Private stories must follow workspace releases without stale version pins",
    );
    assert.equal(lock.packages[`node_modules/${dependency}`].resolved, `packages/${name}`);
    assert.equal(lock.packages[`node_modules/${dependency}`].link, true);
    assert.equal(
      lock.packages[`packages/storybook/node_modules/${dependency}`],
      undefined,
      "Stories must not install a separate published package",
    );
  }
});

test("React integration depends on the theme, not the reverse", async () => {
  const react = JSON.parse(await readFile(new URL("../ui-react/package.json", root), "utf8"));
  assert.equal(react.dependencies["@wintermuted/ui-theme"], `^${pkg.version}`);
  assert.ok(react.peerDependencies.react);
  assert.ok(react.peerDependencies["react-dom"]);
  assert.equal(react.peerDependencies["react-select"], undefined);
  assert.equal(react.peerDependenciesMeta, undefined);
  assert.equal(react.exports["./select"], undefined);
  assert.equal(react.typesVersions["*"].select, undefined);
  assert.doesNotMatch(
    await readFile(new URL("../ui-react/src/index.tsx", root), "utf8"),
    /react-select/,
  );
});

test("standalone select package owns its required peers and typed adapter without core React imports", async () => {
  const source = new URL("../ui-react-select/", root);
  const select = JSON.parse(await readFile(new URL("package.json", source), "utf8"));
  assert.equal(select.name, "@wintermuted/ui-react-select");
  assert.equal(select.dependencies["@wintermuted/ui-theme"], `^${pkg.version}`);
  assert.equal(select.dependencies["@wintermuted/ui-react"], undefined);
  assert.equal(select.peerDependencies["react-select"], "^5.8.0");
  assert.equal(select.peerDependenciesMeta, undefined);
  assert.equal(select.sideEffects, false);
  for (const target of Object.values(select.exports["."])) await access(new URL(target, source));
  const barrel = await readFile(new URL("src/index.tsx", source), "utf8");
  assert.match(barrel, /export type \{ MultiSelectProps \}/);
  assert.equal(barrel.replace(/export[\s\S]*?from\s+["'][^"']+["'];/g, "").trim(), "");
  const component = await readFile(new URL("src/components/MultiSelect.tsx", source), "utf8");
  assert.match(component, /from "react-select"/);
  assert.doesNotMatch(component, /@wintermuted\/ui-react["/]|\.css["']/);
  const { readdir } = await import("node:fs/promises");
  assert.ok(!(await readdir(new URL("../ui-react/src/", root))).includes("select.tsx"));
});

for (const project of ["ui-react", "ui-react-select"]) {
  test(`${project} source package refuses packing and publishing through its prepack hook`, async () => {
    const { spawnSync } = await import("node:child_process");
    const { fileURLToPath } = await import("node:url");
    const source = new URL(`../${project}/`, root);
    const react = JSON.parse(await readFile(new URL("package.json", source), "utf8"));
    const [command, ...args] = react.scripts.prepack.split(" ");
    assert.equal(command, "node");
    const result = spawnSync(process.execPath, args, {
      cwd: fileURLToPath(source),
      encoding: "utf8",
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Cannot pack or publish.*TSX source workspace/);
    assert.ok(result.stderr.includes(`dist/packages/${project}`));
  });
}

test("local linking links CSS-only theme without preparing React sources", async () => {
  const { mkdtemp, mkdir, cp, writeFile, rm } = await import("node:fs/promises");
  const { execFileSync } = await import("node:child_process");
  const { tmpdir } = await import("node:os");
  const { delimiter, join } = await import("node:path");
  const temp = await mkdtemp(join(tmpdir(), "wm-local-link-"));
  try {
    const repo = join(temp, "repo");
    const bin = join(temp, "bin");
    await mkdir(join(repo, "scripts"), { recursive: true });
    await mkdir(join(repo, "packages", "ui-theme"), { recursive: true });
    await mkdir(bin);
    await cp(
      new URL("../scripts/link-local.sh", import.meta.url),
      join(repo, "scripts", "link-local.sh"),
    );
    await cp(new URL("package.json", root), join(repo, "packages", "ui-theme", "package.json"));
    for (const consumer of ["consumer one", "consumer two"]) await mkdir(join(temp, consumer));
    await writeFile(
      join(bin, "npm"),
      `#!/usr/bin/env bash
set -euo pipefail
if [ "$2" = "--workspace=@wintermuted/ui-theme" ]; then
  node -e 'const assert = require("node:assert/strict"); const pkg = require("./packages/ui-theme/package.json"); assert.equal(pkg.peerDependencies, undefined); assert.equal(pkg.exports["./react"], undefined);'
fi
echo "npm $*"
`,
      { mode: 0o755 },
    );
    const output = execFileSync(
      "bash",
      [join(repo, "scripts", "link-local.sh"), "consumer one", "consumer two"],
      {
        cwd: temp,
        env: { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}` },
        encoding: "utf8",
      },
    );
    assert.deepEqual(
      output.split(/\r?\n/).filter((line) => line.startsWith("npm ")),
      [
        "npm link --workspace=@wintermuted/ui-theme",
        "npm link @wintermuted/ui-theme",
        "npm link @wintermuted/ui-theme",
      ],
    );
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
