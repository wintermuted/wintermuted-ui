import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { agentDocumentation } from "../packages/showcase/src/templates/agent-docs.mjs";
import { documentationIdentity } from "../packages/showcase/src/templates/documentation-identity.mjs";
import {
  integratedReferences,
  referenceHtml,
} from "../packages/showcase/src/templates/component-reference.mjs";
import { renderPage } from "../packages/showcase/src/templates/layout.mjs";
import { site } from "../packages/showcase/src/site.config.mjs";
import { attachShowcaseArchive, sealDocumentation } from "./release-documentation.mjs";

test("sealing requires downloadable exact source artifacts and pins all documentation to the tagged revision", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "wm-docs-seal-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repository = fileURLToPath(new URL("..", import.meta.url));
  for (const path of [
    "packages/ui-theme",
    "packages/ui-react",
    "packages/ui-react-select",
    "packages/ui-lucide",
    "packages/ui-prism",
    "packages/ui-mermaid",
    "packages/ui-react-lucide",
    "packages/ui-react-prism",
    "packages/ui-react-mermaid",
    "packages/ui-app-switcher",
    "packages/showcase/package.json",
    "packages/showcase/src/examples/recipes",
    "packages/showcase/src/examples/reference",
    "packages/showcase/src/examples/customization",
    "packages/showcase/src/examples/page-templates",
    "packages/showcase/src/pages",
    "packages/storybook/src/stories",
    "docs",
  ]) {
    cpSync(join(repository, path), join(root, path), { recursive: true });
  }
  const git = (...args) =>
    execFileSync("git", args, { cwd: root, stdio: "pipe", encoding: "utf8" });
  git("init", "--quiet");
  git("add", ".");
  git(
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.invalid",
    "commit",
    "--quiet",
    "-m",
    "fixture",
  );
  const identity = documentationIdentity(root);
  git("tag", `showcase@${identity.packages["@wintermuted/showcase"].version}`);
  const output = join(root, "dist/packages/showcase/showcase");
  mkdirSync(join(output, "agent-docs"), { recursive: true });
  writeFileSync(join(root, ".git/info/exclude"), "dist/\n");
  writeFileSync(join(output, "agent-docs/documentation.json"), JSON.stringify(identity));
  const sourceCatalog = JSON.parse(
    agentDocumentation(root, identity).get("agent-docs/component-catalog.json"),
  );
  const builtHeadings = new Map();
  const writeBuiltReference = (file, reference) => {
    const html = renderPage(
      `<html><head><!-- site:head --></head><body><!-- site:docs-open -->
<main class="docs-main">${reference}</main><!-- site:docs-close --><!-- site:scripts --><!-- site:vendors -->
<script src="./assets/example.js"></script></body></html>`,
      file,
      site,
    );
    writeFileSync(join(output, file), html);
    const headings = [
      ...JSDOM.fragment(html).querySelectorAll("[data-component-reference] [data-docs-heading]"),
    ];
    assert.ok(headings.length, file);
    builtHeadings.set(
      file,
      headings.map((heading) => heading.outerHTML),
    );
  };
  for (const entry of sourceCatalog.components.filter((entry) => entry.reference)) {
    writeBuiltReference(
      entry.reference.file,
      referenceHtml(entry, entry.reference.sections, identity),
    );
  }
  for (const guide of new Set(sourceCatalog.components.map((entry) => entry.reference.guideFile))) {
    writeBuiltReference(guide, integratedReferences(guide, sourceCatalog));
  }
  const inspect = async (name, version) => ({
    name,
    version,
    shasum: "a".repeat(40),
    integrity: "sha512-verified",
  });
  const pack = (directory) => {
    const project = directory.split("/").at(-1);
    return {
      name: `@wintermuted/${project}`,
      version: identity.packages[`@wintermuted/${project}`].version,
      shasum: "a".repeat(40),
    };
  };
  await assert.rejects(
    sealDocumentation(root, {
      identity: structuredClone(identity),
      inspect: async () => null,
      pack,
    }),
    /No verified npm publication/,
  );
  await assert.rejects(
    sealDocumentation(root, {
      identity: structuredClone(identity),
      inspect,
      pack: (directory) => ({ ...pack(directory), shasum: "b".repeat(40) }),
    }),
    /Source artifact differs/,
  );
  const sealed = await sealDocumentation(root, {
    identity: structuredClone(identity),
    inspect,
    pack,
  });
  assert.equal(sealed.kind, "release");
  const files = agentDocumentation(root, sealed);
  const catalog = JSON.parse(files.get("agent-docs/component-catalog.json"));
  for (const entry of catalog.components) {
    assert.equal(entry.packageVersion, sealed.packages[entry.package].version);
    assert.equal(entry.css.packageVersion, sealed.packages["@wintermuted/ui-theme"].version);
    assert.ok(
      files.get(`agent-docs/components/${entry.name}.md`).includes(entry.css.importPlan.snippet),
    );
    assert.ok(entry.implementation.includes(`/blob/${sealed.sourceRevision}/`));
    assert.ok(
      entry.stories.examples.every((story) =>
        story.url.includes(`/blob/${sealed.sourceRevision}/`),
      ),
    );
    if (entry.reference) {
      const html = readFileSync(join(output, entry.reference.file), "utf8");
      assert.match(html, /Documentation: release/);
      assert.match(html, /Pinned Storybook source/);
      assert.doesNotMatch(html, /storybook\/\?path=|Documentation: source|\/blob\/main\//);
      assert.ok(html.includes(`/blob/${sealed.sourceRevision}/packages/storybook/`));
      assert.ok(html.includes('<script src="./assets/example.js"></script>'));
      const guide = readFileSync(join(output, entry.reference.guideFile), "utf8");
      assert.match(guide, /Pinned Storybook source/);
      assert.doesNotMatch(guide, /storybook\/\?path=|\/blob\/main\//);
      assert.ok(guide.includes(`id="${entry.reference.anchor}"`));
      assert.ok(guide.includes('<script src="./assets/example.js"></script>'));
    }
  }
  for (const [file, headings] of builtHeadings) {
    const html = readFileSync(join(output, file), "utf8");
    for (const heading of headings)
      assert.ok(html.includes(heading), `${file}: lost static heading ${heading}`);
  }
  assert.doesNotMatch(files.get("agent-docs/react.md"), /\/blob\/main\//);
  for (const [recipe, component] of [
    ["settings-form", "SettingsForm"],
    ["destructive-confirmation", "DestructiveConfirmation"],
  ]) {
    const source = readFileSync(
      join(root, `packages/showcase/src/examples/recipes/${component}.tsx`),
      "utf8",
    )
      .replace(/\r\n/g, "\n")
      .trim();
    assert.ok(files.get(`agent-docs/recipes/${recipe}.md`).includes(source));
  }
  const customization = files.get("agent-docs/customization.md");
  for (const filename of ["customization.css", "customization.html", "CustomizationExample.tsx"]) {
    const source = readFileSync(
      join(root, "packages/showcase/src/examples/customization", filename),
      "utf8",
    )
      .replace(/\r\n/g, "\n")
      .trim();
    assert.ok(customization.includes(source), filename);
  }
  assert.ok(customization.includes("](../customization.html)"));
  assert.ok(customization.includes(`source \`${sealed.sourceRevision}\``));
  assert.match(files.get("llms.txt"), /Documentation kind: \*\*release\*\*/);
  const imports = files.get("agent-docs/css-imports.md");
  assert.ok(imports.includes(`source \`${sealed.sourceRevision}\``));
  assert.ok(imports.includes("[documentation identity](./documentation.json)"));
  assert.ok(files.get("llms.txt").includes("](./agent-docs/css-imports.md)"));
  assert.equal(catalog.documentation.sourceRevision, sealed.sourceRevision);
  assert.equal(
    JSON.parse(readFileSync(join(output, "agent-docs/documentation.json"), "utf8")).kind,
    "release",
  );
  const search = readFileSync(join(output, "search-index.json"), "utf8");
  const metadata = JSON.parse(readFileSync(join(output, "search-index.meta.json"), "utf8"));
  assert.deepEqual(metadata.documentation, sealed);
  assert.equal(metadata.index.sha256, createHash("sha256").update(search).digest("hex"));
  assert.ok(
    JSON.parse(search)
      .filter((record) => record.kind === "component")
      .every(
        (record) =>
          record.text.includes("Pinned Storybook source") &&
          !record.text.includes("Documentation: source"),
      ),
  );
  await assert.rejects(
    sealDocumentation(root, { identity: structuredClone(identity), inspect, pack }),
    /Refusing to rewrite already sealed/,
  );
  assert.equal(readFileSync(join(output, "search-index.json"), "utf8"), search);
});

test("showcase upload verifies existing bytes without clobber or retry", (t) => {
  const root = mkdtempSync(join(tmpdir(), "wm-archive-upload-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, "showcase-0.6.0.tar.gz");
  writeFileSync(path, "original archive");
  const calls = [];
  const gh = (args) => {
    calls.push(args);
    return args.includes("Accept: application/octet-stream")
      ? Buffer.from("original archive")
      : Buffer.from(
          JSON.stringify({
            tag_name: "showcase@0.6.0",
            draft: false,
            assets: [
              {
                name: "showcase-0.6.0.tar.gz",
                id: 1,
                browser_download_url: "https://example.test/archive",
              },
            ],
          }),
        );
  };
  assert.equal(
    attachShowcaseArchive("showcase@0.6.0", "wintermuted/wintermuted-ui", path, gh),
    "https://example.test/archive",
  );
  assert.equal(calls.length, 2);
  assert.ok(calls.every((args) => !args.includes("upload") && !args.includes("--clobber")));
  writeFileSync(path, "different archive");
  assert.throws(
    () => attachShowcaseArchive("showcase@0.6.0", "wintermuted/wintermuted-ui", path, gh),
    /refusing overwrite/,
  );
});
