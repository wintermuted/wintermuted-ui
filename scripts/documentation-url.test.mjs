import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { agentDocumentation } from "../packages/showcase/src/templates/agent-docs.mjs";
import { documentationIndex } from "./check-published-consumer.mjs";
import {
  directoryUrl,
  documentationFiles,
  documentationRoots,
  documentationUrl,
  readDocumentationUrl,
  setDocumentationUrl,
} from "./documentation-url.mjs";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
// Another documentation root, as after a move; it always differs from the setting.
const moved = new URL("moved-docs/", documentationUrl).href;

test("every documentation link in the repository uses the documentation URL setting", () => {
  const files = documentationFiles();
  for (const file of [
    "README.md",
    "docs/agent-usage.md",
    ".github/skills/wintermuted-design-to-code/SKILL.md",
    "packages/ui-theme/README.md",
    "packages/ui-react/README.md",
  ]) {
    assert.ok(files.includes(file), file);
    // These name the documentation, so changing the setting without moving them fails below.
    assert.ok(documentationRoots(read(file)).has(documentationUrl), file);
  }
  for (const file of files)
    for (const root of documentationRoots(read(file))) assert.equal(root, documentationUrl, file);
  assert.ok(!files.some((file) => /CHANGELOG\.md$|^docs\/adr\/|\.test\.m?js$/.test(file)));
});

test("generated agent docs and the published-consumer check take the URL from the setting", () => {
  assert.ok(
    agentDocumentation()
      .get("llms.txt")
      .includes(
        `[Released documentation index](${new URL("releases/llms.txt", documentationUrl).href})`,
      ),
  );
  assert.equal(documentationIndex, new URL("releases/index.json", documentationUrl).href);
  assert.ok(
    !read("tests/fixtures/published-consumer/packages.json").includes("https://wintermuted"),
  );
});

test("documentation roots are found in links and badge endpoints, not on other hosts", () => {
  const badge = `https://img.shields.io/endpoint?url=${encodeURIComponent(`${moved}badges/accessibility.json`)}`;
  const text = [
    `[Showcase](${moved}showcase/cards.html)`,
    `[![WCAG](${badge})](docs/accessibility.md)`,
    `[Index](${documentationUrl}releases/llms.txt)`,
    "[Tag](https://github.com/wintermuted/wintermuted-ui/releases/tag/showcase%401.0.0)",
    "[Source](https://github.com/wintermuted/wintermuted-ui/blob/main/packages/showcase/README.md)",
    "[Placeholder](https://reference.invalid/showcase/cards.html)",
    "[Local](http://localhost:4174/showcase/)",
  ].join("\n");
  assert.deepEqual([...documentationRoots(text)].sort(), [documentationUrl, moved].sort());
  assert.deepEqual([...documentationRoots(badge)], [moved]);
});

test("moving the documentation rewrites its links, tests and the setting, and nothing else", (t) => {
  const root = mkdtempSync(join(tmpdir(), "documentation-url-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const encoded = (url) => encodeURIComponent(`${url}badges/accessibility.json`);
  const readme = (url) =>
    `[Showcase](${url}showcase/)\n![WCAG](https://img.shields.io/endpoint?url=${encoded(url)})\n`;
  const assertion = (url) =>
    `assert.equal(canonical, "${url}showcase/");\nnew URL(link, "https://example.com/showcase/");\n`;
  const files = {
    "scripts/documentation-url.json": `${JSON.stringify({ url: documentationUrl }, null, 2)}\n`,
    "README.md": readme(documentationUrl),
    "tests/fixtures/pins.json": `{ "index": "${documentationUrl}releases/index.json" }\n`,
    "tests/links.test.js": assertion(documentationUrl),
    "packages/theme/CHANGELOG.md": `See ${documentationUrl}showcase/.\n`,
    "docs/adr/0001-record.md": `See ${documentationUrl}showcase/.\n`,
    "untracked.md": `See ${documentationUrl}showcase/.\n`,
  };
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  execFileSync("git", ["init", "-q"], { cwd: root });
  execFileSync("git", ["add", ...Object.keys(files).filter((file) => file !== "untracked.md")], {
    cwd: root,
  });
  assert.deepEqual(setDocumentationUrl(moved.slice(0, -1), root).sort(), [
    "README.md",
    "tests/fixtures/pins.json",
    "tests/links.test.js",
  ]);
  const result = (file) => readFileSync(join(root, file), "utf8");
  assert.equal(result("README.md"), readme(moved));
  assert.equal(result("tests/fixtures/pins.json"), `{ "index": "${moved}releases/index.json" }\n`);
  // Tests that expect the production URL move with it; their example hosts stay.
  assert.equal(result("tests/links.test.js"), assertion(moved));
  assert.equal(readDocumentationUrl(root), moved);
  for (const file of ["packages/theme/CHANGELOG.md", "docs/adr/0001-record.md", "untracked.md"])
    assert.equal(result(file), files[file], file);
  assert.throws(() => setDocumentationUrl("http://docs.example.test/", root), /https/);
  writeFileSync(
    join(root, "scripts/documentation-url.json"),
    '{ "url": "https://docs.example.test/ui" }',
  );
  assert.throws(() => readDocumentationUrl(root), /ending in a slash/);
});

test("the documentation URL is an https directory without credentials, query or fragment", () => {
  assert.equal(directoryUrl("https://docs.example.test"), "https://docs.example.test/");
  assert.equal(directoryUrl("https://docs.example.test/ui"), "https://docs.example.test/ui/");
  for (const value of [
    "docs.example.test",
    "http://docs.example.test/",
    "https://user:secret@docs.example.test/",
    "https://docs.example.test/?ref=1",
    "https://docs.example.test/#top",
  ])
    assert.throws(() => directoryUrl(value), /documentation URL/, value);
});
