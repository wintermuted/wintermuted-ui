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
const shared = JSON.parse(await readFile(join(root, ".oxlintrc.a11y.json"), "utf8"));
const i18n = JSON.parse(await readFile(join(root, ".oxlintrc.i18n.json"), "utf8"));
const severity = (value) => (Array.isArray(value) ? value[0] : value);
const fixtures = await mkdtemp(join(tmpdir(), "wintermuted-a11y-"));
after(() => rm(fixtures, { recursive: true, force: true }));

function run(...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return result;
}

// These fixtures check accessibility only, so the i18n rule's reports on their English text are
// dropped; tests/lint-i18n.test.js covers that rule.
async function check(name, source) {
  const file = join(fixtures, `${name}.tsx`);
  await writeFile(file, source);
  const raw = run("-c", join(root, ".oxlintrc.json"), "--format=json", file);
  const report = JSON.parse(raw.stdout);
  assert.equal(report.number_of_files, 1, "The fixture must actually be checked");
  const reported = report.diagnostics.length;
  report.diagnostics = report.diagnostics.filter(
    (diagnostic) => diagnostic.code !== "react(jsx-no-literals)",
  );
  const onlyI18n = reported > 0 && report.diagnostics.length === 0;
  return { result: { ...raw, status: onlyI18n ? 0 : raw.status }, report };
}

test("pinned native rule metadata and effective config keep this an accessibility-only gate", async () => {
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  assert.equal(run("--version").stdout.trim(), `Version: ${manifest.devDependencies.oxlint}`);
  const metadata = JSON.parse(run("--rules", "--format=json").stdout);
  assert.ok(
    config.extends.includes("./.oxlintrc.a11y.json"),
    "The shared standard rule list must be extended",
  );
  assert.equal(Object.keys(shared.rules).length, 27);
  for (const [name, value] of Object.entries(shared.rules)) {
    assert.ok(name.startsWith("jsx-a11y/"));
    assert.equal(severity(value), "error");
    assert.ok(
      metadata.some((rule) => rule.scope === "jsx_a11y" && rule.value === name.split("/")[1]),
      name,
    );
  }
  for (const [name, value] of Object.entries(config.rules)) {
    assert.ok(
      name in shared.rules,
      `${name}: local rules may only configure the shared standard's rules`,
    );
    assert.equal(
      severity(value),
      "error",
      `${name}: local overrides must not weaken the shared standard`,
    );
  }
  const effective = run("-c", join(root, ".oxlintrc.json"), "--print-config");
  assert.equal(effective.status, 0, effective.stderr);
  const printed = JSON.parse(effective.stdout);
  const enabled = Object.entries(printed.rules)
    .filter(([, value]) => !["off", "allow", 0].includes(severity(value)))
    .filter(([name]) => !(name in i18n.rules));
  assert.equal(enabled.length, Object.keys(shared.rules).length);
  assert.ok(enabled.every(([name]) => name.startsWith("jsx_a11y/")));
  const [, label] = printed.rules["jsx_a11y/label-has-associated-control"];
  assert.equal(label.assert, "either");
  assert.ok(
    label.controlComponents.includes("MultiSelect"),
    "Local control components must survive the merge",
  );
});

test("every selected rule rejects a representative defect, including mapped wrappers", async () => {
  const bad = {
    "alt-text": '<img src="cover.png" />',
    "anchor-has-content": '<a href="/docs" />',
    "anchor-is-valid": '<a href="#">Docs</a>',
    "aria-activedescendant-has-tabindex": '<div aria-activedescendant="choice" />',
    "aria-props": '<Button aria-labl="Save">Save</Button>',
    "aria-proptypes": '<Button aria-expanded="sometimes">Save</Button>',
    "aria-role": '<div role="not-a-role" />',
    "aria-unsupported-elements": '<meta aria-label="Metadata" />',
    "autocomplete-valid": '<Input autoComplete="not-a-token" />',
    "click-events-have-key-events": "<div onClick={activate}>Activate</div>",
    "control-has-associated-label": "<Button />",
    "heading-has-content": "<CardTitle />",
    "html-has-lang": "<html />",
    "iframe-has-title": '<iframe src="/preview" />',
    "img-redundant-alt": '<img src="cover.png" alt="Image of a cover" />',
    "interactive-supports-focus":
      '<div role="button" onClick={activate} onKeyDown={activate}>Activate</div>',
    "label-has-associated-control": "<label>Orphan label</label>",
    lang: '<html lang="foo" />',
    "media-has-caption": '<video><source src="demo.mp4" /></video>',
    "mouse-events-have-key-events": "<div onMouseOver={activate}>Hint</div>",
    "no-access-key": '<Button accessKey="s">Save</Button>',
    "no-aria-hidden-on-focusable": '<button aria-hidden="true">Save</button>',
    "no-distracting-elements": "<marquee>Notice</marquee>",
    "role-has-required-aria-props": '<div role="checkbox" aria-label="Enabled" />',
    "role-supports-aria-props": '<div role="heading" aria-checked="true">Heading</div>',
    scope: '<div scope="col">Column</div>',
    "tabindex-no-positive": "<Button tabIndex={1}>Save</Button>",
  };
  assert.deepEqual(
    Object.keys(bad).sort(),
    Object.keys(shared.rules)
      .map((name) => name.split("/")[1])
      .sort(),
  );
  const source = Object.values(bad)
    .map((jsx, index) => `const bad${index} = ${jsx};`)
    .join("\n");
  const { result, report } = await check("bad", source);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  for (const name of Object.keys(bad)) {
    assert.ok(
      report.diagnostics.some((diagnostic) => diagnostic.code === `jsx-a11y(${name})`),
      name,
    );
  }
  assert.ok(report.diagnostics.every((diagnostic) => diagnostic.severity === "error"));
});

test("dynamic names, native labels, polymorphic primitives and public forwarding contracts remain valid", async () => {
  const { result, report } = await check(
    "valid",
    `
    const unused = 1;
    const native = <details onKeyDown={dismiss}><summary>{title}</summary><p>{content}</p></details>;
    const wrapper = <button {...props}>{children}</button>;
    const customTrigger = <Button {...triggerProps} />;
    const iconAction = <Button aria-label={action.label}><span aria-hidden="true">X</span></Button>;
    const link = <a href={item.href}>{item.label}</a>;
    const image = <img src={src} alt={alt} />;
    const labelled = <label htmlFor={controlId}>{label}</label>;
    const nested = <label>Note <Input /></label>;
    const nestedSelect = <label>Visibility <Select><option>Team</option></Select></label>;
    const nestedAdapter = <label>Teams <MultiSelect options={options} /></label>;
    const fieldGroup = <FieldGroup label="Name"><Input /></FieldGroup>;
    const group = <FieldGroup labelMode="group" label="Enabled"><Switch /></FieldGroup>;
    const adapter = <MultiSelect inputId={id} aria-labelledby={labelId} options={options} />;
    const switchControl = <label>
      {/* oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- Native checkbox state supplies switch state. */}
      <input {...props} type="checkbox" role="switch" /><span>{label}</span></label>;
    const heading = <CardTitle as="h2">{title}</CardTitle>;
    const polymorphicLink = <Card as="a" href="/docs">Docs</Card>;
    const polymorphicButton = <Card as="button" onClick={activate}>Activate</Card>;
    const region = <div role="region" tabIndex={0} aria-label="Scrollable table"><Table {...props} /></div>;
    const tab = <button role="tab" aria-selected={active} tabIndex={active ? 0 : -1}>{label}</button>;
    const modalAction = <Button autoFocus>Keep document</Button>;
    const color = <Input type="color" aria-label={label} />;
    const radios = <fieldset role="radiogroup" aria-invalid={invalid} aria-label={label}>
      <label>{option.label}<input type="radio" name="choice" aria-describedby={description}
        /* oxlint-disable-next-line jsx-a11y/role-supports-aria-props -- Preserve the deprecated ARIA 1.2 radio error-forwarding contract. */
        aria-invalid={invalid} /></label>
    </fieldset>;
  `,
  );
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(report.diagnostics, []);
});

test("pinned radio-role metadata limitation is isolated to the deprecated invalid attribute", async () => {
  const { result, report } = await check(
    "radio-invalid",
    `
    const radio = <input type="radio" name="choice" aria-label="Email" aria-invalid={invalid} />;
  `,
  );
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.ok(
    report.diagnostics.some(
      (diagnostic) =>
        diagnostic.code === "jsx-a11y(role-supports-aria-props)" &&
        diagnostic.message.includes("aria-invalid"),
    ),
  );
});

test("polymorphic element semantics are checked, not ignored as unknown components", async () => {
  const { result, report } = await check(
    "polymorphic-bad",
    `
    const link = <Card as="a">Missing destination</Card>;
    const image = <Card as="img" src="cover.png" />;
  `,
  );
  assert.equal(result.status, 1, result.stdout + result.stderr);
  for (const name of ["anchor-is-valid", "alt-text"]) {
    assert.ok(
      report.diagnostics.some((diagnostic) => diagnostic.code === `jsx-a11y(${name})`),
      name,
    );
  }
});

test("stale narrow suppressions fail instead of silently weakening the gate", async () => {
  const { result, report } = await check(
    "stale-disable",
    `
    // oxlint-disable-next-line jsx-a11y/alt-text
    const image = <img src="cover.png" alt="Document cover" />;
  `,
  );
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.ok(report.diagnostics.some((diagnostic) => /unused/i.test(diagnostic.message)));
});

test("all JSX-owning workspaces and CI use the same uncircumvented config", async () => {
  const rootManifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  assert.equal(rootManifest.scripts.lint, "nx run ui-theme:lint");
  for (const [name, paths] of [
    ["ui-react", "packages/ui-react/src"],
    ["ui-react-select", "packages/ui-react-select/src"],
    ["showcase", "packages/showcase/src/examples"],
    ["storybook", "packages/storybook/src packages/storybook/.storybook"],
  ]) {
    const manifest = JSON.parse(
      await readFile(join(root, "packages", name, "package.json"), "utf8"),
    );
    assert.equal(manifest.nx.targets["lint:a11y"].command, `oxlint -c .oxlintrc.json ${paths}`);
    assert.ok(rootManifest.scripts["lint:a11y"].includes(name));
  }
  const nx = JSON.parse(await readFile(join(root, "nx.json"), "utf8"));
  for (const input of [
    ".oxlintrc.json",
    ".oxlintrc.a11y.json",
    ".oxlintrc.jsdoc.json",
    "tools/jsdoc-scope-plugin.mjs",
    ".oxlintrc.i18n.json",
  ]) {
    assert.ok(nx.targetDefaults["lint:a11y"].inputs.includes(`{workspaceRoot}/${input}`), input);
  }
  for (const [name, tag] of Object.entries(config.settings["jsx-a11y"].components)) {
    const source = await readFile(
      join(root, "packages", "ui-react", "src", "components", `${name}.tsx`),
      "utf8",
    );
    const primitive = source.match(/primitive\("(\w+)"/);
    if (primitive)
      assert.equal(tag, primitive[1], `${name} must use its canonical default element`);
  }
  const workflow = await readFile(join(root, ".github", "workflows", "lint.yml"), "utf8");
  assert.match(workflow, /run: npm run lint\r?\n/);
  assert.match(workflow, /run: npm run test:lint-a11y/);
  assert.match(workflow, /run: npm run lint:a11y/);
});
