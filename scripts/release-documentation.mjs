import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { agentDocumentation } from "../packages/showcase/src/templates/agent-docs.mjs";
import { documentationIdentity } from "../packages/showcase/src/templates/documentation-identity.mjs";
import { replaceReferenceHtml } from "../packages/showcase/src/templates/component-reference.mjs";
import { documentationSearchAssets } from "../packages/showcase/src/templates/docs-search.mjs";
import { site } from "../packages/showcase/src/site.config.mjs";
import { inspectPublication } from "./release-publication.mjs";
import { publicProjects } from "./public-packages.mjs";

export async function sealDocumentation(
  root,
  {
    inspect = inspectPublication,
    pack = (directory) =>
      JSON.parse(
        execFileSync("npm", ["pack", `./${directory}`, "--dry-run", "--ignore-scripts", "--json"], {
          cwd: root,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "inherit"],
        }),
      )[0],
    identity = documentationIdentity(root),
  } = {},
) {
  assert.equal(
    identity.sourceDirty,
    false,
    "Release documentation requires a clean source checkout",
  );
  const version = identity.packages["@wintermuted/showcase"].version;
  const tag = `showcase@${version}`;
  const revision = execFileSync("git", ["rev-parse", `${tag}^{commit}`], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  assert.equal(revision, identity.sourceRevision, "Showcase tag must identify the archived source");
  for (const project of publicProjects.filter(
    (project) => identity.packages[`@wintermuted/${project}`],
  )) {
    const name = `@wintermuted/${project}`;
    const data = identity.packages[name];
    const published = await inspect(name, data.version);
    assert.ok(published, `No verified npm publication for ${name}@${data.version}`);
    const directory = project === "ui-theme" ? "packages/ui-theme" : `dist/packages/${project}`;
    const prepared = pack(directory);
    assert.equal(prepared.name, name);
    assert.equal(prepared.version, data.version);
    assert.equal(
      prepared.shasum,
      published.shasum,
      `Source artifact differs from npm: ${name}@${data.version}`,
    );
    Object.assign(data, {
      registry: "https://registry.npmjs.org",
      shasum: published.shasum,
      integrity: published.integrity,
    });
  }
  Object.assign(identity, { kind: "release", releaseTag: tag });
  const output = resolve(root, "dist/packages/showcase/showcase");
  const built = JSON.parse(readFileSync(resolve(output, "agent-docs/documentation.json"), "utf8"));
  assert.equal(built.kind, "source", "Refusing to rewrite already sealed documentation");
  assert.equal(
    built.sourceRevision,
    identity.sourceRevision,
    "Built showcase has stale revision metadata",
  );
  assert.deepEqual(
    built.packages,
    Object.fromEntries(
      Object.entries(identity.packages).map(([name, data]) => [name, { version: data.version }]),
    ),
    "Built showcase has stale package versions",
  );
  const documents = agentDocumentation(root, identity);
  for (const [filename, content] of documentationSearchAssets(
    site,
    resolve(root, "packages/showcase/src/pages"),
    documents,
  )) {
    documents.set(filename, content);
  }
  const catalog = JSON.parse(documents.get("agent-docs/component-catalog.json"));
  for (const entry of catalog.components.filter((entry) => entry.reference)) {
    const html = readFileSync(resolve(output, entry.reference.file), "utf8");
    documents.set(entry.reference.file, replaceReferenceHtml(html, entry, identity));
    const guide = entry.reference.guideFile;
    const guideHtml = documents.get(guide) ?? readFileSync(resolve(output, guide), "utf8");
    documents.set(guide, replaceReferenceHtml(guideHtml, entry, identity));
  }
  for (const [filename, content] of documents) {
    const path = resolve(output, filename);
    mkdirSync(resolve(path, ".."), { recursive: true });
    writeFileSync(path, content);
  }
  return identity;
}

export function attachShowcaseArchive(
  tag,
  repository,
  path,
  gh = (args) => execFileSync("gh", args, { stdio: ["ignore", "pipe", "inherit"] }),
) {
  assert.match(tag, /^showcase@\d+\.\d+\.\d+$/);
  assert.match(repository, /^[\w.-]+\/[\w.-]+$/);
  const name = `showcase-${tag.slice("showcase@".length)}.tar.gz`;
  const bytes = readFileSync(path);
  const find = () => {
    const release = JSON.parse(
      gh(["api", `repos/${repository}/releases/tags/${encodeURIComponent(tag)}`]),
    );
    assert.equal(release.tag_name, tag);
    assert.equal(release.draft, false);
    const assets = release.assets.filter((asset) => asset.name === name);
    assert.ok(assets.length <= 1, "Duplicate showcase archives");
    return assets[0];
  };
  let asset = find();
  if (!asset) {
    gh(["release", "upload", tag, path, "--repo", repository]);
    asset = find();
    assert.ok(asset, "Uploaded archive not visible; verify read-only before retrying");
  }
  const attached = gh([
    "api",
    `repos/${repository}/releases/assets/${asset.id}`,
    "-H",
    "Accept: application/octet-stream",
  ]);
  assert.ok(
    Buffer.from(attached).equals(bytes),
    `Immutable archive differs for ${tag}; refusing overwrite`,
  );
  return asset.browser_download_url;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
  if (process.argv[2] === "--upload") {
    const version = process.env.SHOWCASE_VERSION;
    console.log(
      attachShowcaseArchive(
        `showcase@${version}`,
        process.env.GITHUB_REPOSITORY,
        resolve(root, `dist/showcase-${version}.tar.gz`),
      ),
    );
  } else {
    console.log(JSON.stringify(await sealDocumentation(root), null, 2));
  }
}
