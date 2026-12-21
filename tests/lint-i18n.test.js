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
const code = "react(jsx-no-literals)";
const fixtures = await mkdtemp(join(tmpdir(), "wintermuted-i18n-"));
after(() => rm(fixtures, { recursive: true, force: true }));

function lint(...paths) {
  const result = spawnSync(process.execPath, [cli, "-c", join(root, ".oxlintrc.json"), "--format=json", ...paths],
    { cwd: root, encoding: "utf8" });
  assert.ifError(result.error);
  return JSON.parse(result.stdout).diagnostics.filter(diagnostic => diagnostic.code === code);
}

test("the shared i18n rule is extended last and only the English documentation packages are exempt", () => {
  assert.equal(config.extends.at(-1), "./.oxlintrc.i18n.json");
  assert.equal(shared.rules["react/jsx-no-literals"][0], "error");
  assert.ok(!("react/jsx-no-literals" in config.rules), "Local rules must not weaken the shared rule");
  const exemptions = config.overrides.filter(override => override.rules["react/jsx-no-literals"] === "off");
  assert.deepEqual(exemptions.flatMap(override => override.files).sort(), ["packages/showcase/**", "packages/storybook/**"]);
});

test("component text and user-facing attributes must come from props", async () => {
  const file = join(fixtures, "Component.tsx");
  await writeFile(file, `
    export const text = <button type="button">Save</button>;
    export const attribute = <button type="button" aria-label="Close" />;
    export const prop = <button type="button" aria-label={label}>{children}</button>;
    export const glyph = <span aria-hidden="true">{gapGlyph}</span>;
    export function Spinner({ label = "Loading" }) { return <span role="status">{label}</span>; }
  `);
  assert.deepEqual(lint(file).map(diagnostic => diagnostic.labels[0].span.line), [2, 3]);
});

test("component sources pass while the English showcase and Storybook keep their literals", () => {
  assert.deepEqual(lint(...["ui-react", "ui-react-select", "ui-react-lucide", "ui-react-prism", "ui-react-mermaid"]
    .map(name => join("packages", name, "src"))), []);
  assert.deepEqual(lint("packages/showcase/src/examples", "packages/storybook/src", "packages/storybook/.storybook"), []);
});
