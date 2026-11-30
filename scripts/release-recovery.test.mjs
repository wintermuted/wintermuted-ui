import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { recoveryEvidence, restoreRelease } from "./release-recovery.mjs";

const projects = ["ui-theme", "ui-react", "ui-react-select", "showcase"];
const sha = "a".repeat(40);
const identity = {
  schemaVersion: 1, kind: "release", sourceRevision: sha, sourceDirty: false,
  packages: Object.fromEntries(projects.map((project) => [`@wintermuted/${project}`, {
    version: "1.1.0", registry: "https://registry.npmjs.org", shasum: sha
  }]))
};
const run = {
  name: "Auto Release", event: "push", head_branch: "main", head_sha: sha,
  repository: { full_name: "owner/repo" }, conclusion: "failure"
};
const log = (data) => [
  "Skipped publishing packages; CI publishes only public release projects.",
  ...JSON.stringify(data, null, 2).split("\n")
].map((line) => `release\tUNKNOWN STEP\t2026-11-29T22:25:53.004Z ${line}`).join("\n");

test("recovery requires clean sealed evidence from a failed main Auto Release", () => {
  assert.deepEqual(recoveryEvidence(run, log(identity), "owner/repo"), {
    source: sha, preparedAt: "2026-11-29T22:25:53Z", identity
  });
  assert.throws(() => recoveryEvidence({ ...run, head_branch: "feature" }, log(identity), "owner/repo"));
  assert.throws(() => recoveryEvidence(run, log(identity), "other/repo"));
  assert.throws(() => recoveryEvidence(run, log({ ...identity, sourceDirty: true }), "owner/repo"));
  assert.throws(() => recoveryEvidence(run, "", "owner/repo"), /original sealed release identity/);
  assert.throws(() => recoveryEvidence(run, `${log(identity)}\n${log(identity)}`, "owner/repo"));
});

for (const match of [true, false]) {
  test(`recovery ${match ? "recreates the exact original commit" : "rejects a different original SHA"}`, (t) => {
    const cwd = mkdtempSync(join(tmpdir(), "wm-recovery-"));
    const previous = process.cwd();
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const git = (...args) => execFileSync("git", args, {
      cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]
    }).trim();
    git("init", "--quiet");
    git("config", "user.name", "github-actions[bot]");
    git("config", "user.email", "github-actions[bot]@users.noreply.github.com");
    git("config", "core.autocrlf", "false");
    mkdirSync(join(cwd, ".nx"));
    writeFileSync(join(cwd, ".gitignore"), ".nx/\n");
    git("add", ".");
    git("commit", "--quiet", "-m", "source");
    const source = git("rev-parse", "HEAD");
    const writeChangelogs = (date) => {
      for (const project of projects) {
        mkdirSync(join(cwd, "packages", project), { recursive: true });
        writeFileSync(join(cwd, "packages", project, "CHANGELOG.md"),
          `## 1.1.0 (${date})\n\nOriginal content\n`);
      }
      git("add", ".");
    };
    writeChangelogs("2026-11-29");
    const tree = git("write-tree");
    const timestamp = "2026-11-29T22:25:53Z";
    const original = execFileSync("git", ["commit-tree", tree, "-p", source, "-m", "release"], {
      cwd, encoding: "utf8",
      env: { ...process.env, GIT_AUTHOR_DATE: timestamp, GIT_COMMITTER_DATE: timestamp }
    }).trim();
    writeChangelogs("2026-11-30");
    git("commit", "--quiet", "-m", "release");
    const generated = git("rev-parse", "HEAD");
    for (const project of projects) git("tag", `${project}@1.1.0`);
    writeFileSync(join(cwd, ".nx", "release-state.json"), JSON.stringify({
      commit: generated,
      projectsVersionData: Object.fromEntries(projects.map((project) => [project, { newVersion: "1.1.0" }]))
    }));
    const evidence = {
      source, preparedAt: timestamp,
      identity: { ...identity, sourceRevision: match ? original : sha }
    };
    process.chdir(cwd);
    try {
      if (match) {
        assert.equal(restoreRelease(evidence).commit, original);
        assert.equal(git("rev-parse", "HEAD"), original);
        assert.equal(git("status", "--porcelain"), "");
        assert.equal(git("rev-parse", "ui-theme@1.1.0"), original);
        assert.equal(JSON.parse(readFileSync(".nx/release-state.json", "utf8")).commit, original);
      } else {
        assert.throws(() => restoreRelease(evidence), /ORIGINAL commit SHA/);
        assert.equal(git("rev-parse", "HEAD"), generated);
        assert.equal(git("rev-parse", "ui-theme@1.1.0"), generated);
      }
    } finally {
      process.chdir(previous);
    }
  });
}
