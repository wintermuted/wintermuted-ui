import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const cli = join(root, "node_modules", "oxlint", "bin", "oxlint");
const config = JSON.parse(await readFile(join(root, ".oxlintrc.json"), "utf8"));
const shared = JSON.parse(await readFile(join(root, ".oxlintrc.i18n.json"), "utf8"));
const literals = "react(jsx-no-literals)";
const activeLocale = "wintermuted-i18n(active-locale)";
const fixtures = await mkdtemp(join(tmpdir(), "wintermuted-i18n-"));
after(() => rm(fixtures, { recursive: true, force: true }));

function lint(code, ...paths) {
  const result = spawnSync(
    process.execPath,
    [cli, "-c", join(root, ".oxlintrc.json"), "--format=json", ...paths],
    { cwd: root, encoding: "utf8" },
  );
  assert.ifError(result.error);
  return JSON.parse(result.stdout).diagnostics.filter((diagnostic) => diagnostic.code === code);
}

test("the shared i18n rules are extended last and only the English documentation packages are exempt", async () => {
  assert.equal(config.extends.at(-1), "./.oxlintrc.i18n.json");
  assert.equal(shared.rules["react/jsx-no-literals"][0], "error");
  assert.equal(shared.rules["wintermuted-i18n/active-locale"], "error");
  assert.deepEqual(shared.jsPlugins, [
    { name: "wintermuted-i18n", specifier: "./tools/i18n-plugin.mjs" },
  ]);
  for (const rule of Object.keys(shared.rules))
    assert.ok(!(rule in config.rules), `Local rules must not weaken ${rule}`);
  const exemptions = config.overrides.filter(
    (override) => override.rules["react/jsx-no-literals"] === "off",
  );
  assert.deepEqual(exemptions.flatMap((override) => override.files).sort(), [
    "packages/showcase/**",
    "packages/storybook/**",
  ]);
  assert.ok(
    !config.overrides.some((override) => "wintermuted-i18n/active-locale" in override.rules),
    "No package is exempt from formatting with the active locale",
  );
  const nx = JSON.parse(await readFile(join(root, "nx.json"), "utf8"));
  assert.ok(
    nx.targetDefaults["lint:a11y"].inputs.includes("{workspaceRoot}/tools/i18n-plugin.mjs"),
  );
});

test("component text and user-facing attributes must come from props", async () => {
  const file = join(fixtures, "Component.tsx");
  await writeFile(
    file,
    `
    export const text = <button type="button">Save</button>;
    export const attribute = <button type="button" aria-label="Close" />;
    export const prop = <button type="button" aria-label={label}>{children}</button>;
    export const glyph = <span aria-hidden="true">{gapGlyph}</span>;
    export function Spinner({ label = "Loading" }) { return <span role="status">{label}</span>; }
  `,
  );
  assert.deepEqual(
    lint(literals, file).map((diagnostic) => diagnostic.labels[0].span.line),
    [2, 3],
  );
});

test("dates and numbers are formatted in the active locale, not the runtime's or a hard-coded English one", async () => {
  const file = join(fixtures, "format.ts");
  await writeFile(
    file,
    `
    export const runtime = amount.toLocaleString();
    export const unset = when.toLocaleDateString(undefined, { dateStyle: "medium" });
    export const english = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
    export const empty = new Intl.ListFormat([], { type: "conjunction" });
    export const active = amount.toLocaleString(locale);
    export const formatter = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
    export const timeZone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    export const machine = when.toISOString();
  `,
  );
  assert.deepEqual(
    lint(activeLocale, file)
      .map((diagnostic) => diagnostic.labels[0].span.line)
      .sort((a, b) => a - b),
    [2, 3, 4, 5],
  );
});

test("component sources pass while the English showcase and Storybook keep their literals", () => {
  assert.deepEqual(
    lint(
      literals,
      ...[
        "ui-react",
        "ui-react-select",
        "ui-react-lucide",
        "ui-react-prism",
        "ui-react-mermaid",
      ].map((name) => join("packages", name, "src")),
    ),
    [],
  );
  assert.deepEqual(
    lint(
      literals,
      "packages/showcase/src/examples",
      "packages/storybook/src",
      "packages/storybook/.storybook",
    ),
    [],
  );
});

test("every package formats in the active locale, and each exception gives a reason and an issue", () => {
  assert.deepEqual(lint(activeLocale, "packages"), []);
  const exceptions = spawnSync(
    "git",
    ["grep", "-n", "-e", "disable.*wintermuted-i18n/active-locale", "--", "packages"],
    { cwd: root, encoding: "utf8" },
  );
  assert.ok([0, 1].includes(exceptions.status), exceptions.stderr);
  for (const exception of exceptions.stdout.split("\n").filter(Boolean))
    assert.match(
      exception,
      / -- \S.* https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/issues\/\d+/,
      exception,
    );
});
