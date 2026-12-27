import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { documentationIdentity } from "../packages/showcase/src/templates/documentation-identity.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = ".github/skills/wintermuted-design-to-code/SKILL.md";

export function portableSkill(root, identity = documentationIdentity(root)) {
  assert.match(identity.sourceRevision, /^[a-f0-9]{40,64}$/);
  const markdown = readFileSync(resolve(root, source), "utf8").replace(/\r\n/g, "\n");
  return markdown.replace(/\]\(([^)]+)\)/g, (match, target) => {
    if (/^https:\/\//.test(target) || target.startsWith("#")) return match;
    const [path, anchor] = target.split("#");
    const absolute = resolve(root, dirname(source), path);
    const local = relative(root, absolute).split(sep).join("/");
    assert.ok(
      !local.startsWith("../") && !local.startsWith("/"),
      `Reference escapes repository: ${target}`,
    );
    readFileSync(absolute);
    return `](https://github.com/wintermuted/wintermuted-ui/blob/${identity.sourceRevision}/${local}${anchor ? `#${anchor}` : ""})`;
  });
}

export function exportDesignSkill(output, repositoryRoot = root) {
  const identity = documentationIdentity(repositoryRoot);
  const skill = portableSkill(repositoryRoot, identity);
  mkdirSync(output, { recursive: true });
  writeFileSync(resolve(output, "SKILL.md"), skill);
  writeFileSync(
    resolve(output, "LICENSE"),
    readFileSync(resolve(repositoryRoot, "LICENSE"), "utf8").replace(/\r\n/g, "\n"),
  );
  writeFileSync(
    resolve(output, "provenance.json"),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        kind: "source",
        sourceRevision: identity.sourceRevision,
        sourceDirty: identity.sourceDirty,
        sha256: createHash("sha256").update(skill).digest("hex"),
      },
      null,
      2,
    )}\n`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  exportDesignSkill(resolve(root, "dist/skills/wintermuted-design-to-code"));
  console.log(
    "Exported dist/skills/wintermuted-design-to-code (source workflow, not release API documentation).",
  );
}
