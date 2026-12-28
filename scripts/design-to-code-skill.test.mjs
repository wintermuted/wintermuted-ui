import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { agentDocumentation } from "../packages/showcase/src/templates/agent-docs.mjs";
import { portableSkill, exportDesignSkill } from "./export-design-skill.mjs";
import { mkdtempSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const skillUrl = new URL("../.github/skills/wintermuted-design-to-code/SKILL.md", import.meta.url);
const read = (url) => readFileSync(url, "utf8").replace(/\r\n/g, "\n");
const skill = read(skillUrl);

test("the repository skill has standard discovery metadata without tool preapproval", () => {
  const frontmatter = skill.match(/^---\n([\s\S]+?)\n---\n/);
  assert.ok(frontmatter, "SKILL.md requires YAML frontmatter");
  const fields = Object.fromEntries(
    frontmatter[1].split("\n").map((line) => {
      const field = line.match(/^([a-z-]+): (.+)$/);
      assert.ok(field, `Unsupported frontmatter field: ${line}`);
      return field.slice(1);
    }),
  );
  assert.deepEqual(Object.keys(fields).sort(), ["description", "name"]);
  assert.equal(fields.name, skillUrl.pathname.split("/").at(-2));
  assert.match(fields.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(fields.description.length > 0 && fields.description.length <= 1024);
});

test("skill source links resolve and usage documentation makes the skill discoverable", () => {
  const links = [...skill.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]);
  assert.ok(links.length > 0);
  for (const target of links) {
    if (target.startsWith("https://")) continue;
    assert.ok(
      existsSync(new URL(target.split("#")[0], skillUrl)),
      `Missing skill reference: ${target}`,
    );
  }
  const usageUrl = new URL("../docs/agent-usage.md", import.meta.url);
  const usage = read(usageUrl);
  const skillLink = [...usage.matchAll(/\]\(([^)]+\/SKILL\.md)\)/g)].map((match) => match[1]);
  assert.equal(skillLink.length, 1);
  assert.equal(new URL(skillLink[0], usageUrl).href, skillUrl.href);
  assert.match(usage, /^## Design-to-code skill$/m);
  for (const source of ["../README.md", "../docs/README.md"]) {
    const url = new URL(source, import.meta.url);
    const target = read(url).match(/\]\(([^)]+#design-to-code-skill)\)/)?.[1];
    assert.ok(target, `Missing skill usage link in ${source}`);
    assert.equal(new URL(target, url).href, `${usageUrl.href}#design-to-code-skill`);
  }
});

test("portable skill preserves workflow and pins every source link without a checkout", () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const revision = "a".repeat(40);
  const portable = portableSkill(root, { sourceRevision: revision });
  const targets = [...portable.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]);
  assert.ok(targets.length > 10);
  assert.ok(targets.every((target) => target.startsWith("https://")));
  assert.match(portable, new RegExp(`blob/${revision}/docs/agent-usage.md`));
  assert.equal(portable.replace(/\]\([^)]+\)/g, "]()"), skill.replace(/\]\([^)]+\)/g, "]()"));
  assert.match(portable, /no matching release snapshot/i);
  assert.match(portable, /No Wintermuted source checkout is required/);
  const output = mkdtempSync(join(tmpdir(), "wm-skill-"));
  try {
    exportDesignSkill(output);
    assert.deepEqual(readdirSync(output).sort(), ["LICENSE", "SKILL.md", "provenance.json"]);
    const first = readFileSync(join(output, "SKILL.md"), "utf8");
    const identity = JSON.parse(readFileSync(join(output, "provenance.json"), "utf8"));
    assert.equal(identity.kind, "source");
    assert.equal(identity.sha256, createHash("sha256").update(first).digest("hex"));
    exportDesignSkill(output);
    assert.equal(readFileSync(join(output, "SKILL.md"), "utf8"), first);
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

test("skill asset references use the existing generated documentation", () => {
  const files = agentDocumentation();
  const references = [
    ...skill.matchAll(/`((?:agent-docs\/[\w./-]+\.(?:json|md))|llms\.txt)`/g),
  ].map((match) => match[1]);
  assert.ok(references.length > 0);
  for (const filename of references) {
    assert.ok(files.has(filename), `Skill references missing generated asset: ${filename}`);
  }
  const installation = files.get("agent-docs/installation.md");
  assert.match(installation, /wintermuted-design-to-code\/SKILL\.md/);
  assert.doesNotMatch(installation, /\]\(\.\.\/\.github\//);
});
