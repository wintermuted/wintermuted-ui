import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

function tree(directory, prefix = "") {
  return readdirSync(directory)
    .sort()
    .flatMap((name) => {
      const path = join(directory, name);
      const relative = `${prefix}${name}`;
      const stat = lstatSync(path);
      assert.ok(!stat.isSymbolicLink(), `Snapshot contains a symlink: ${relative}`);
      return stat.isDirectory()
        ? tree(path, `${relative}/`)
        : [[relative, createHash("sha256").update(readFileSync(path)).digest("hex")]];
    });
}

export function stageReleaseSnapshot({
  archiveDir,
  pagesDir,
  tag,
  releaseUrl,
  archiveUrl,
  sourceRevision,
}) {
  assert.match(tag, /^showcase@\d+\.\d+\.\d+$/);
  const path = `showcase-${tag.slice("showcase@".length)}`;
  const identityPath = join(archiveDir, "showcase/agent-docs/documentation.json");
  // Legacy archives have no sealed identity; never reconstruct historical guidance from main.
  if (!existsSync(identityPath)) return false;
  const identity = JSON.parse(readFileSync(identityPath, "utf8"));
  if (identity.kind !== "release") return false;
  assert.equal(identity.schemaVersion, 1);
  assert.equal(identity.releaseTag, tag);
  assert.equal(identity.sourceDirty, false);
  assert.match(identity.sourceRevision, /^[a-f0-9]{40,64}$/);
  assert.equal(
    identity.sourceRevision,
    sourceRevision,
    "Archive revision differs from the GitHub release tag",
  );
  assert.equal(identity.packages["@wintermuted/showcase"].version, tag.slice("showcase@".length));
  for (const project of ["ui-theme", "ui-react", "ui-react-select"]) {
    const data = identity.packages[`@wintermuted/${project}`];
    assert.match(data.version, /^\d+\.\d+\.\d+$/);
    assert.match(data.shasum, /^[a-f0-9]{40}$/);
    assert.match(data.integrity, /^sha512-[A-Za-z0-9+/]+=*$/);
    assert.equal(data.registry, "https://registry.npmjs.org");
  }
  for (const [name, data] of Object.entries(identity.packages)) {
    if (name === "@wintermuted/showcase") continue;
    assert.match(name, /^@wintermuted\/ui-[a-z-]+$/);
    assert.match(data.version, /^\d+\.\d+\.\d+$/);
    assert.match(data.shasum, /^[a-f0-9]{40}$/);
    assert.match(data.integrity, /^sha512-[A-Za-z0-9+/]+=*$/);
    assert.equal(data.registry, "https://registry.npmjs.org");
  }
  const files = tree(archiveDir);
  assert.ok(
    files.some(([file]) => file === "showcase/llms.txt"),
    "Missing snapshot index",
  );
  const root = join(pagesDir, "releases");
  const target = join(root, path);
  const indexPath = join(root, "index.json");
  const index = existsSync(indexPath)
    ? JSON.parse(readFileSync(indexPath, "utf8"))
    : { schemaVersion: 1, snapshots: [] };
  const entry = { ...identity, path: `./${path}/showcase/llms.txt`, releaseUrl, archiveUrl };
  const previous = index.snapshots.find((item) => item.releaseTag === tag);
  if (existsSync(target)) {
    assert.deepEqual(
      tree(target),
      files,
      `Immutable documentation changed for ${tag}; refusing overwrite`,
    );
    assert.deepEqual(previous, entry, `Immutable release identity changed for ${tag}`);
  } else {
    assert.ok(!previous, `Missing previously indexed snapshot: ${tag}`);
    mkdirSync(root, { recursive: true });
    cpSync(archiveDir, target, { recursive: true });
    index.snapshots.push(entry);
  }
  writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`);
  writeFileSync(
    join(root, "llms.txt"),
    `# Released Wintermuted UI documentation

Immutable snapshots from sealed showcase GitHub release archives. Match the complete installed package combination below. Versions are independent; no exact match means no archived guidance for that combination. Historical archives without verified identity are omitted, not reconstructed. Storybook is not included in snapshots.

[Structured index](./index.json) | [Latest source documentation](../showcase/llms.txt)

${index.snapshots
  .map(
    (item) =>
      `- [${item.releaseTag}](${item.path}): ${Object.entries(item.packages)
        .map(([name, data]) => `${name}@${data.version}`)
        .join(
          ", ",
        )}; source ${item.sourceRevision}; [release](${item.releaseUrl}) | [original archive](${item.archiveUrl})`,
  )
  .join("\n")}
`,
  );
  return true;
}

export function importReleaseDocumentation(
  pagesDir,
  repository,
  gh = (args) =>
    execFileSync("gh", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
      maxBuffer: 20 * 1024 * 1024,
    }),
) {
  assert.match(repository, /^[\w.-]+\/[\w.-]+$/);
  const releases = JSON.parse(
    gh(["api", "--paginate", "--slurp", `repos/${repository}/releases?per_page=100`]),
  ).flat();
  mkdirSync(join(pagesDir, "releases"), { recursive: true });
  if (!existsSync(join(pagesDir, "releases/llms.txt"))) {
    writeFileSync(
      join(pagesDir, "releases/llms.txt"),
      "# Released Wintermuted UI documentation\n\nNo sealed release snapshots have been published yet. Historical archives are not reconstructed. [Latest source documentation](../showcase/llms.txt)\n",
    );
    writeFileSync(join(pagesDir, "releases/index.json"), '{"schemaVersion":1,"snapshots":[]}\n');
  }
  for (const release of releases.reverse()) {
    if (release.draft || release.prerelease || !/^showcase@\d+\.\d+\.\d+$/.test(release.tag_name))
      continue;
    const name = `showcase-${release.tag_name.slice("showcase@".length)}.tar.gz`;
    const assets = release.assets.filter((asset) => asset.name === name);
    assert.ok(assets.length <= 1, `Duplicate showcase archive: ${release.tag_name}`);
    if (!assets.length) continue;
    const temporary = mkdtempSync(join(tmpdir(), "wm-docs-release-"));
    try {
      gh([
        "release",
        "download",
        release.tag_name,
        "--repo",
        repository,
        "--pattern",
        name,
        "--dir",
        temporary,
      ]);
      const archive = join(temporary, name);
      const entries = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" })
        .trim()
        .split(/\r?\n/);
      for (const entry of entries) {
        assert.ok(
          entry === ".nojekyll" ||
            (entry.startsWith("showcase/") &&
              !/[\\:\0]/.test(entry) &&
              !entry.split("/").includes("..")),
          `Unsafe archive path: ${entry}`,
        );
      }
      const listing = execFileSync("tar", ["-tvzf", archive], { encoding: "utf8" })
        .trim()
        .split(/\r?\n/);
      assert.ok(
        listing.every((entry) => /^[d-]/.test(entry) && !/ -> | link to /.test(entry)),
        "Archive contains links or special files",
      );
      const extracted = join(temporary, "extracted");
      mkdirSync(extracted);
      execFileSync("tar", ["-xzf", archive, "-C", extracted]);
      const imported = stageReleaseSnapshot({
        archiveDir: extracted,
        pagesDir,
        tag: release.tag_name,
        releaseUrl: release.html_url,
        archiveUrl: assets[0].browser_download_url,
        sourceRevision: gh([
          "api",
          `repos/${repository}/commits/${encodeURIComponent(release.tag_name)}`,
          "--jq",
          ".sha",
        ]).trim(),
      });
      console.log(
        `${imported ? "Preserved" : "Skipped unsealed historical archive"}: ${release.tag_name}`,
      );
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
  }
}

// The branch that stores `releases/` for the deploy, outside gh-pages, which freezes when the old
// address becomes notice pages. Production deploys add new releases to it; every deploy reads it.
export const releaseStoreBranch = "release-docs";

// The only store files an import may change rather than add: its generated indexes.
const releaseIndexes = new Set(["releases/index.json", "releases/llms.txt"]);

/** Runs git in `directory`, returning its standard output. */
function runGit(args, directory) {
  return execFileSync("git", args, {
    cwd: directory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

/**
 * Checks out the release-docs branch's head in a fresh worktree at `storeDir`, calls `use` with
 * that commit, and removes the worktree.
 *
 * @returns What `use` returns.
 * @throws `AssertionError` if the branch has no `releases/index.json`. Git errors, such as a
 * missing branch, also throw.
 */
function withReleaseStore({ cwd, storeDir, git }, use) {
  rmSync(storeDir, { recursive: true, force: true });
  git(["worktree", "prune"], cwd);
  git(["fetch", "--no-tags", "origin", `refs/heads/${releaseStoreBranch}`], cwd);
  git(["worktree", "add", "--detach", storeDir, "FETCH_HEAD"], cwd);
  try {
    assert.ok(
      existsSync(join(storeDir, "releases/index.json")),
      `The ${releaseStoreBranch} branch has no releases/index.json`,
    );
    return use(git(["rev-parse", "HEAD"], storeDir).trim());
  } finally {
    git(["worktree", "remove", "--force", storeDir], cwd);
  }
}

/**
 * Imports every sealed GitHub release archive that the release-docs branch doesn't hold yet, and
 * pushes them to the branch as a fast-forward. It never forces, so a concurrent push fails it.
 *
 * @returns The branch's commit after the import: a new one, or the one it fetched when nothing
 * was new.
 * @throws `AssertionError` without pushing if an import would change or remove anything the branch
 * already stores, other than regenerating its two indexes.
 */
export function publishReleaseStore({ cwd, storeDir, repository, gh, git = runGit }) {
  return withReleaseStore({ cwd, storeDir, git }, (fetched) => {
    const indexPath = join(storeDir, "releases/index.json");
    const tags = () =>
      JSON.parse(readFileSync(indexPath, "utf8")).snapshots.map((item) => item.releaseTag);
    const stored = new Set(tags());
    importReleaseDocumentation(storeDir, repository, gh);
    git(["add", "-A"], storeDir);
    const changes = git(["diff", "--cached", "--name-status", "--no-renames"], storeDir)
      .split("\n")
      .filter(Boolean);
    for (const change of changes) {
      const [status, path] = change.split("\t");
      assert.ok(
        status === "A" || (status === "M" && releaseIndexes.has(path)),
        `Importing releases would change or remove ${path}`,
      );
    }
    if (!changes.length) {
      console.log(`The ${releaseStoreBranch} branch already holds every sealed release.`);
      return fetched;
    }
    const added = tags().filter((tag) => !stored.has(tag));
    const subject = added.length
      ? `docs(releases): add ${added.join(", ")}`
      : "docs(releases): regenerate the indexes";
    git(
      ["commit", "--quiet", "-m", subject, "-m", `Imported from ${repository}'s GitHub releases.`],
      storeDir,
    );
    git(["push", "origin", `HEAD:refs/heads/${releaseStoreBranch}`], storeDir);
    console.log(`Pushed "${subject}" to ${releaseStoreBranch}.`);
    return git(["rev-parse", "HEAD"], storeDir).trim();
  });
}

/**
 * Replaces `siteDir/releases` with the release-docs branch's `releases/`.
 *
 * @returns The branch commit it copied.
 */
export function stageReleaseStore({ cwd, siteDir, storeDir, git = runGit }) {
  return withReleaseStore({ cwd, storeDir, git }, (commit) => {
    const target = join(siteDir, "releases");
    rmSync(target, { recursive: true, force: true });
    cpSync(join(storeDir, "releases"), target, { recursive: true });
    return commit;
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  assert.ok(
    args.length === 0 || (args.length === 1 && args[0] === "--publish"),
    "Usage: node scripts/stage-release-docs.mjs [--publish]",
  );
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const storeDir = resolve(root, "dist/release-docs");
  if (args[0] === "--publish") {
    const repository = process.env.GITHUB_REPOSITORY;
    assert.ok(repository, "--publish needs GITHUB_REPOSITORY");
    publishReleaseStore({ cwd: root, storeDir, repository });
  } else {
    const commit = stageReleaseStore({ cwd: root, siteDir: resolve(root, "dist/site"), storeDir });
    console.log(`Staged releases/ from ${releaseStoreBranch} at ${commit}.`);
    // The deploy compares this with the branch's head, so it never publishes fewer releases.
    if (process.env.GITHUB_OUTPUT)
      appendFileSync(process.env.GITHUB_OUTPUT, `releases=${commit}\n`);
  }
}
