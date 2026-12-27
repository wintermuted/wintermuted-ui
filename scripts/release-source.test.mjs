import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { coveringRelease, releaseSelection, releaseSource } from "./release-source.mjs";

const sha = "4af31d33ecfebb981b654819f1658a6748355504";
const newer = "64c3541b160030e6f21735e274ba6ddc00f57f1a";

function fixture() {
  const context = { recoveryRun: "123", repository: "wintermuted/wintermuted-ui" };
  const run = {
    id: 123,
    path: ".github/workflows/auto-release.yml",
    head_repository: { full_name: context.repository },
    head_branch: "main",
    status: "completed",
    conclusion: "failure",
    head_sha: sha,
    run_attempt: 2,
  };
  const jobs = [
    "compatibility / package (18)",
    "compatibility / package (19)",
    "compatibility / visual",
  ].map((name) => ({
    name,
    run_id: 123,
    run_attempt: 2,
    head_sha: sha,
    status: "completed",
    conclusion: "success",
  }));
  const calls = [];
  const gh = (args) => {
    calls.push(args);
    return JSON.stringify(
      args[1].endsWith("/jobs") ? [{ jobs: jobs.slice(0, 1) }, { jobs: jobs.slice(1) }] : run,
    );
  };
  return { context, run, jobs, calls, gh };
}

function gitFixture(t) {
  const root = mkdtempSync(join(tmpdir(), "wm-release-source-"));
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
  git("config", "user.name", "Release source test");
  git("config", "user.email", "source-test@example.invalid");
  git("remote", "add", "origin", join(root, "origin.git"));
  const message = "chore(release): publish [skip ci]";
  writeFileSync(
    join(cwd, "nx.json"),
    JSON.stringify({ release: { git: { commitMessage: message } } }),
  );
  mkdirSync(join(cwd, "packages", "ui-theme"), { recursive: true });
  writeFileSync(
    join(cwd, "packages", "ui-theme", "package.json"),
    JSON.stringify({ version: "1.0.0" }),
  );
  const commit = (subject, version) => {
    if (version)
      writeFileSync(join(cwd, "packages", "ui-theme", "package.json"), JSON.stringify({ version }));
    else writeFileSync(join(cwd, "change.txt"), subject);
    git("add", ".");
    git("commit", "--quiet", "-m", subject);
    return git("rev-parse", "HEAD");
  };
  commit("initial");
  const push = (...tags) => {
    git(
      "push",
      "--quiet",
      "--atomic",
      "origin",
      "HEAD:refs/heads/main",
      ...tags.map((tag) => `refs/tags/${tag}:refs/tags/${tag}`),
    );
    git("fetch", "--quiet", "--tags", "origin", "refs/heads/main:refs/remotes/origin/main");
  };
  push();
  const cli = (source) => {
    const output = join(root, "output");
    writeFileSync(output, "");
    const result = spawnSync(
      process.execPath,
      [fileURLToPath(new URL("./release-source.mjs", import.meta.url))],
      {
        cwd,
        encoding: "utf8",
        env: {
          ...process.env,
          RECOVERY_RUN: "",
          GITHUB_REF: "refs/heads/main",
          GITHUB_SHA: source,
          GITHUB_OUTPUT: output,
        },
      },
    );
    assert.equal(result.status, 0, result.stderr);
    return { ...result, output: readFileSync(output, "utf8") };
  };
  return { cwd, git, commit, push, cli, message };
}

test("normal releases pin the tested triggering main SHA without querying a moving branch", () => {
  const result = releaseSource({ ref: "refs/heads/main", sha }, () => {
    throw new Error(`Must not replace the triggering SHA with newer main ${newer}`);
  });
  assert.equal(result, sha);
  for (const ref of ["refs/heads/feature", "refs/tags/main", undefined]) {
    assert.throws(() => releaseSource({ ref, sha }), /Normal releases must target main/);
  }
});

test("recovery requires successful paginated compatibility evidence from the original run attempt and SHA", () => {
  const { context, run, calls, gh } = fixture();
  assert.equal(releaseSource(context, gh), sha);
  assert.deepEqual(calls[1], [
    "api",
    `repos/${context.repository}/actions/runs/${run.id}/attempts/2/jobs`,
    "--paginate",
    "--slurp",
  ]);
});

test("delayed tested sources skip only after remote release coverage, preserving uncovered source identity", (t) => {
  const { cwd, git, commit, push, cli, message } = gitFixture(t);
  const earlier = commit("feat: earlier tested change");
  const later = commit("feat: later tested change");
  git("tag", "ui-theme@1.0.0");
  push("ui-theme@1.0.0");
  assert.equal(
    coveringRelease(earlier, cwd),
    undefined,
    "Main advancement and ordinary tags are not publication",
  );
  commit(message, "1.1.0");
  git("tag", "-a", "ui-theme@1.1.0", "-m", "Release 1.1.0");
  push();
  assert.equal(
    coveringRelease(earlier, cwd),
    undefined,
    "A local prepared tag is not remote publication",
  );
  push("ui-theme@1.1.0");
  assert.equal(coveringRelease(earlier, cwd), "ui-theme@1.1.0");
  assert.equal(coveringRelease(later, cwd), "ui-theme@1.1.0");
  const skipped = cli(earlier);
  assert.equal(skipped.stdout, "");
  assert.match(
    skipped.stderr,
    /Skipping tested source .*already covered by published release ui-theme@1\.1\.0/,
  );
  assert.equal(skipped.output, "proceed=false\n");
  const uncovered = commit("fix: change after publication");
  push();
  assert.equal(coveringRelease(uncovered, cwd), undefined);
  const selected = cli(uncovered);
  assert.equal(selected.stdout.trim(), uncovered);
  assert.equal(selected.output, "proceed=true\n");
  assert.equal(git("rev-parse", "HEAD"), uncovered);
  assert.equal(git("status", "--porcelain"), "");
});

test("remote tags outside main cannot establish covered publication", (t) => {
  const { cwd, git, commit, push, message } = gitFixture(t);
  const source = commit("feat: tested source");
  push();
  git("checkout", "--quiet", "-b", "prepared");
  commit(message, "1.1.0");
  git("tag", "ui-theme@1.1.0");
  git("push", "--quiet", "origin", "refs/tags/ui-theme@1.1.0");
  git("checkout", "--quiet", "main");
  assert.equal(coveringRelease(source, cwd), undefined);
});

test("mismatched published tag identity fails closed rather than skipping", (t) => {
  const { cwd, git, commit, push, message } = gitFixture(t);
  const source = commit("feat: tested source");
  commit(message, "1.1.0");
  git("tag", "ui-theme@1.2.0");
  push("ui-theme@1.2.0");
  assert.throws(() => coveringRelease(source, cwd), /Release tag differs from its manifest/);
  git("tag", "--force", "ui-theme@1.2.0", source);
  assert.throws(() => coveringRelease(source, cwd), /Local release tag differs from origin/);
});

test("explicit recovery validates original evidence but bypasses covered-source skipping", () => {
  const { context, gh, jobs } = fixture();
  const covered = () => {
    throw new Error("Recovery must still finish publication/finalization");
  };
  assert.deepEqual(releaseSelection(context, gh, covered), { sha, coveredBy: undefined });
  jobs[0].conclusion = "failure";
  assert.throws(() => releaseSelection(context, gh, covered), /Compatibility job did not pass/);
});

test("failed, skipped, cancelled, incomplete, or missing compatibility evidence blocks recovery", () => {
  for (let index = 0; index < 3; index += 1) {
    for (const conclusion of ["failure", "skipped", "cancelled", null]) {
      const { context, jobs, gh } = fixture();
      jobs[index].conclusion = conclusion;
      assert.throws(() => releaseSource(context, gh), /Compatibility job did not pass/);
    }
    const incomplete = fixture();
    incomplete.jobs[index].status = "in_progress";
    assert.throws(
      () => releaseSource(incomplete.context, incomplete.gh),
      /Compatibility job is incomplete/,
    );
    const missing = fixture();
    missing.jobs.splice(index, 1);
    assert.throws(
      () => releaseSource(missing.context, missing.gh),
      /Missing or duplicate compatibility evidence/,
    );
  }
});

test("compatibility evidence from another source, run, or attempt cannot authorize recovery", () => {
  for (const [field, value] of [
    ["head_sha", newer],
    ["run_id", 456],
    ["run_attempt", 1],
  ]) {
    const { context, jobs, gh } = fixture();
    jobs[0][field] = value;
    assert.throws(() => releaseSource(context, gh), /Compatibility evidence/);
  }
  const { context, jobs, gh } = fixture();
  jobs.push({ ...jobs[0], name: "compatibility / extra check", conclusion: "failure" });
  assert.throws(() => releaseSource(context, gh), /Compatibility job did not pass/);
});

test("unrelated or unfinished recovery runs and API failures fail closed", () => {
  for (const [field, value] of [
    ["id", 456],
    ["path", ".github/workflows/other.yml"],
    ["head_branch", "feature"],
    ["status", "in_progress"],
    ["conclusion", "success"],
    ["run_attempt", 0],
  ]) {
    const { context, run, gh } = fixture();
    run[field] = value;
    assert.throws(() => releaseSource(context, gh));
  }
  const { context, run, gh } = fixture();
  run.head_repository.full_name = "someone/else";
  assert.throws(() => releaseSource(context, gh));
  assert.throws(
    () =>
      releaseSource(context, () => {
        throw new Error("GitHub API unavailable");
      }),
    /GitHub API unavailable/,
  );
});
