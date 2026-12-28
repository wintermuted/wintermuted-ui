import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pushRelease } from "./release-push.mjs";
import { optionalRuntimeProjects as runtimeProjects } from "./public-packages.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "wm-release-push-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, "source");
  mkdirSync(cwd);
  const git = (...args) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  git("init", "--bare", "--quiet", join(root, "origin.git"));
  git("init", "--quiet", "-b", "main");
  git("config", "user.name", "Release test");
  git("config", "user.email", "release@example.invalid");
  git("config", "core.autocrlf", "false");
  git("remote", "add", "origin", join(root, "origin.git"));
  writeFileSync(join(cwd, "version"), "1.0.0\n");
  git("add", ".");
  git("commit", "--quiet", "-m", "baseline");
  git("push", "--quiet", "origin", "main");
  const baseline = git("rev-parse", "HEAD");
  writeFileSync(join(cwd, "version"), "1.1.0\n");
  git("commit", "--quiet", "-am", "release");
  const commit = git("rev-parse", "HEAD");
  git("tag", "ui-theme@1.1.0");
  const state = { commit, projectsVersionData: { "ui-theme": { newVersion: "1.1.0" } } };
  const advance = (file, content) => {
    git("checkout", "--quiet", "--detach", baseline);
    writeFileSync(join(cwd, file), content);
    git("add", ".");
    git("commit", "--quiet", "-m", "new work on main");
    git("push", "--quiet", "origin", "HEAD:main");
    git("checkout", "--quiet", "--detach", commit);
  };
  return { cwd, git, state, advance };
}

test("release push preserves newer main changes and immutable prepared tags/checkout", (t) => {
  const { cwd, git, state, advance } = fixture(t);
  advance("feature", "newer work\n");
  const target = pushRelease(state, cwd);
  assert.equal(git("show", `${target}:feature`), "newer work");
  assert.equal(git("show", `${target}:version`), "1.1.0");
  assert.equal(git("rev-parse", "HEAD"), state.commit);
  assert.equal(git("rev-parse", "ui-theme@1.1.0"), state.commit);
  assert.equal(git("ls-remote", "origin", "refs/heads/main").split(/\s/)[0], target);
  assert.equal(git("ls-remote", "origin", "refs/tags/ui-theme@1.1.0").split(/\s/)[0], state.commit);
  assert.equal(pushRelease(state, cwd), target, "Repeating recovery is idempotent");
});

test("release push fast-forwards when main has not moved", (t) => {
  const { cwd, git, state } = fixture(t);
  assert.equal(pushRelease(state, cwd), state.commit);
  assert.equal(git("ls-remote", "origin", "refs/heads/main").split(/\s/)[0], state.commit);
});

test("the standalone copied reconciliation helper atomically pushes all runtime tags", (t) => {
  const { cwd, git, state } = fixture(t);
  for (const project of runtimeProjects) {
    git("tag", `${project}@0.1.0`);
    state.projectsVersionData[project] = { newVersion: "0.1.0" };
  }
  mkdirSync(join(cwd, ".nx"));
  writeFileSync(join(cwd, ".git", "info", "exclude"), ".nx/\n");
  writeFileSync(join(cwd, ".nx", "release-state.json"), JSON.stringify(state));
  const helper = join(cwd, "..", "release-push.mjs");
  copyFileSync(new URL("./release-push.mjs", import.meta.url), helper);
  execFileSync(process.execPath, [helper], { cwd, stdio: "pipe" });
  for (const [project, data] of Object.entries(state.projectsVersionData)) {
    assert.equal(
      git("ls-remote", "origin", `refs/tags/${project}@${data.newVersion}`).split(/\s/)[0],
      state.commit,
    );
  }
  assert.equal(git("ls-remote", "origin", "refs/heads/main").split(/\s/)[0], state.commit);
});

test("release push refuses conflicting changes without pushing any tag", (t) => {
  const { cwd, git, state, advance } = fixture(t);
  advance("version", "conflicting main version\n");
  const before = git("ls-remote", "origin", "refs/heads/main");
  assert.throws(() => pushRelease(state, cwd));
  assert.equal(git("ls-remote", "origin", "refs/heads/main"), before);
  assert.equal(git("ls-remote", "origin", "refs/tags/ui-theme@1.1.0"), "");
  assert.equal(readFileSync(join(cwd, "version"), "utf8"), "1.1.0\n");
});

test("release push refuses an existing different remote tag before changing main", (t) => {
  const { cwd, git, state } = fixture(t);
  git("push", "--quiet", "origin", "HEAD~1:refs/tags/ui-theme@1.1.0");
  const before = git("ls-remote", "origin", "refs/heads/main");
  assert.throws(() => pushRelease(state, cwd), /Remote tag differs/);
  assert.equal(git("ls-remote", "origin", "refs/heads/main"), before);
});
