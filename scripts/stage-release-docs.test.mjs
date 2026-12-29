import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  importReleaseDocumentation,
  publishReleaseStore,
  stageReleaseSnapshot,
  stageReleaseStore,
} from "./stage-release-docs.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "wm-release-docs-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const archiveDir = join(root, "archive");
  const pagesDir = join(root, "pages");
  const metadata = join(archiveDir, "showcase/agent-docs/documentation.json");
  mkdirSync(join(archiveDir, "showcase/agent-docs"), { recursive: true });
  writeFileSync(join(archiveDir, ".nojekyll"), "");
  writeFileSync(join(archiveDir, "showcase/llms.txt"), "released guides");
  const identity = {
    schemaVersion: 1,
    kind: "release",
    releaseTag: "showcase@0.6.0",
    sourceRevision: "a".repeat(40),
    sourceDirty: false,
    packages: { "@wintermuted/showcase": { version: "0.6.0" } },
  };
  for (const [name, version] of [
    ["ui-theme", "2.0.2"],
    ["ui-react", "2.1.0"],
    ["ui-react-select", "0.1.2"],
  ]) {
    identity.packages[`@wintermuted/${name}`] = {
      version,
      shasum: "b".repeat(40),
      integrity: `sha512-${"c".repeat(86)}==`,
      registry: "https://registry.npmjs.org",
    };
  }
  writeFileSync(metadata, JSON.stringify(identity));
  const options = {
    archiveDir,
    pagesDir,
    tag: identity.releaseTag,
    sourceRevision: identity.sourceRevision,
    releaseUrl: "https://github.com/wintermuted/wintermuted-ui/releases/tag/showcase%400.6.0",
    archiveUrl:
      "https://github.com/wintermuted/wintermuted-ui/releases/download/showcase%400.6.0/showcase-0.6.0.tar.gz",
  };
  return { options, metadata, identity };
}

test("snapshots preserve the exact independent package combination and reject later mutation", (t) => {
  const { options } = fixture(t);
  assert.equal(stageReleaseSnapshot(options), true);
  assert.throws(
    () => stageReleaseSnapshot({ ...options, sourceRevision: "c".repeat(40) }),
    /differs from the GitHub release tag/,
  );
  assert.equal(stageReleaseSnapshot(options), true);
  const index = JSON.parse(readFileSync(join(options.pagesDir, "releases/index.json"), "utf8"));
  assert.equal(index.snapshots.length, 1);
  assert.equal(index.snapshots[0].packages["@wintermuted/ui-react"].version, "2.1.0");
  assert.equal(index.snapshots[0].packages["@wintermuted/ui-theme"].version, "2.0.2");
  assert.match(
    readFileSync(join(options.pagesDir, "releases/llms.txt"), "utf8"),
    /no exact match means no archived guidance/,
  );
  const url = new URL(index.snapshots[0].path, "https://example.test/repo/releases/llms.txt");
  assert.equal(url.pathname, "/repo/releases/showcase-0.6.0/showcase/llms.txt");
  writeFileSync(join(options.archiveDir, "showcase/llms.txt"), "rewritten history");
  assert.throws(() => stageReleaseSnapshot(options), /Immutable documentation changed/);
  assert.equal(
    readFileSync(join(options.pagesDir, "releases/showcase-0.6.0/showcase/llms.txt"), "utf8"),
    "released guides",
  );
});

test("legacy and source-only archives are omitted, while forged or incomplete release metadata fails", (t) => {
  const { options, metadata, identity } = fixture(t);
  rmSync(metadata);
  assert.equal(stageReleaseSnapshot(options), false);
  writeFileSync(metadata, JSON.stringify({ ...identity, kind: "source" }));
  assert.equal(stageReleaseSnapshot(options), false);
  writeFileSync(metadata, JSON.stringify({ ...identity, releaseTag: "showcase@0.7.0" }));
  assert.throws(() => stageReleaseSnapshot(options), /showcase@0\.7\.0/);
  delete identity.packages["@wintermuted/ui-react"].integrity;
  writeFileSync(metadata, JSON.stringify(identity));
  assert.throws(() => stageReleaseSnapshot(options));
  assert.throws(() => stageReleaseSnapshot({ ...options, tag: "../production" }));
});

test("Pages imports the original compressed archive and rejects unsafe archive members before extraction", (t) => {
  const { options } = fixture(t);
  const name = "showcase-0.6.0.tar.gz";
  const tarball = join(options.archiveDir, "..", name);
  const archive = (extra = []) =>
    execFileSync("tar", [
      "-czf",
      tarball,
      "-C",
      options.archiveDir,
      ".nojekyll",
      "showcase",
      ...extra,
    ]);
  archive();
  const gh = (args) => {
    if (args.includes("--slurp"))
      return JSON.stringify([
        [
          {
            tag_name: options.tag,
            draft: false,
            prerelease: false,
            html_url: options.releaseUrl,
            assets: [{ name, browser_download_url: options.archiveUrl }],
          },
        ],
      ]);
    if (args.includes("download")) {
      cpSync(tarball, join(args[args.indexOf("--dir") + 1], name));
      return "";
    }
    assert.ok(args.includes("--jq"));
    return options.sourceRevision;
  };
  importReleaseDocumentation(options.pagesDir, "wintermuted/wintermuted-ui", gh);
  assert.equal(
    readFileSync(join(options.pagesDir, "releases/showcase-0.6.0/showcase/llms.txt"), "utf8"),
    "released guides",
  );
  writeFileSync(join(options.archiveDir, "outside.txt"), "not showcase content");
  archive(["outside.txt"]);
  assert.throws(
    () => importReleaseDocumentation(options.pagesDir, "wintermuted/wintermuted-ui", gh),
    /Unsafe archive path/,
  );
});

// A repository whose origin has a release-docs branch, unless `seed` is false, and a GitHub release
// list holding the fixture's sealed showcase@0.6.0 archive.
function store(t, { seed = true } = {}) {
  const { options } = fixture(t);
  const root = join(options.archiveDir, "..");
  const name = "showcase-0.6.0.tar.gz";
  const tarball = join(root, name);
  const archive = () =>
    execFileSync("tar", ["-czf", tarball, "-C", options.archiveDir, ".nojekyll", "showcase"]);
  archive();
  const gh = (args) => {
    if (args.includes("--slurp"))
      return JSON.stringify([
        [
          {
            tag_name: options.tag,
            draft: false,
            prerelease: false,
            html_url: options.releaseUrl,
            assets: [{ name, browser_download_url: options.archiveUrl }],
          },
        ],
      ]);
    if (args.includes("download")) {
      cpSync(tarball, join(args[args.indexOf("--dir") + 1], name));
      return "";
    }
    return options.sourceRevision;
  };
  const run =
    (cwd) =>
    (...args) =>
      execFileSync("git", args, {
        cwd,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }).trim();
  const origin = join(root, "origin.git");
  run(root)("init", "--bare", "--quiet", origin);
  for (const directory of ["seed", "source"]) {
    const git = run(join(root, directory));
    mkdirSync(join(root, directory));
    git("init", "--quiet");
    git("config", "user.name", "Release docs test");
    git("config", "user.email", "release-docs-test@example.invalid");
    git("remote", "add", "origin", origin);
  }
  let seeded;
  if (seed) {
    const seedDir = join(root, "seed");
    mkdirSync(join(seedDir, "releases"));
    writeFileSync(join(seedDir, "releases/index.json"), '{"schemaVersion":1,"snapshots":[]}\n');
    writeFileSync(join(seedDir, "releases/llms.txt"), "No sealed release snapshots yet.\n");
    const git = run(seedDir);
    git("add", "releases");
    git("commit", "--quiet", "-m", "seed");
    git("push", "--quiet", "origin", "HEAD:refs/heads/release-docs");
    seeded = git("rev-parse", "HEAD");
  }
  const cwd = join(root, "source");
  const git = run(cwd);
  writeFileSync(join(cwd, "README.md"), "main");
  git("add", "README.md");
  git("commit", "--quiet", "-m", "main");
  const paths = {
    cwd,
    storeDir: join(cwd, "dist/release-docs"),
    siteDir: join(cwd, "dist/site"),
    repository: "wintermuted/wintermuted-ui",
    gh,
  };
  const remoteHead = () => git("ls-remote", "origin", "refs/heads/release-docs").split("\t")[0];
  return { options, archive, git, paths, remoteHead, seeded };
}

test("production adds each new sealed release to the release-docs branch once, as a fast-forward", (t) => {
  const { git, paths, remoteHead, seeded } = store(t);
  const commit = publishReleaseStore(paths);
  assert.equal(remoteHead(), commit);
  assert.equal(git("rev-parse", `${commit}^`), seeded);
  assert.equal(git("log", "-1", "--format=%s", commit), "docs(releases): add showcase@0.6.0");
  assert.equal(
    git("show", `${commit}:releases/showcase-0.6.0/showcase/llms.txt`),
    "released guides",
  );
  assert.equal(
    JSON.parse(git("show", `${commit}:releases/index.json`)).snapshots[0].releaseTag,
    "showcase@0.6.0",
  );
  assert.ok(!existsSync(paths.storeDir));
  // With nothing new, it pushes nothing and reports the commit it read.
  assert.equal(publishReleaseStore(paths), commit);
  assert.equal(remoteHead(), commit);
});

test("every deploy copies releases/ from the release-docs branch and reports the commit it read", (t) => {
  const { git, paths } = store(t);
  const commit = publishReleaseStore(paths);
  mkdirSync(join(paths.siteDir, "releases/stale"), { recursive: true });
  assert.equal(stageReleaseStore(paths), commit);
  assert.equal(
    readFileSync(join(paths.siteDir, "releases/showcase-0.6.0/showcase/llms.txt"), "utf8"),
    "released guides",
  );
  assert.ok(!existsSync(join(paths.siteDir, "releases/stale")));
  assert.ok(!existsSync(paths.storeDir));
  assert.equal(git("worktree", "list", "--porcelain").match(/^worktree /gm).length, 1);
});

test("deploys fail without the release-docs branch, and an import never rewrites a stored release", (t) => {
  const missing = store(t, { seed: false });
  assert.throws(() => stageReleaseStore(missing.paths));
  assert.throws(() => publishReleaseStore(missing.paths));
  assert.equal(missing.remoteHead(), "");
  assert.ok(!existsSync(missing.paths.siteDir));

  const { options, archive, paths, remoteHead } = store(t);
  const commit = publishReleaseStore(paths);
  writeFileSync(join(options.archiveDir, "showcase/llms.txt"), "rewritten history");
  archive();
  assert.throws(() => publishReleaseStore(paths), /Immutable documentation changed/);
  assert.equal(remoteHead(), commit);
  assert.ok(!existsSync(paths.storeDir));
});
