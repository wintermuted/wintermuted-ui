import assert from "node:assert/strict";
import { test } from "node:test";
import { releaseSource } from "./release-source.mjs";

const sha = "4af31d33ecfebb981b654819f1658a6748355504";
const newer = "64c3541b160030e6f21735e274ba6ddc00f57f1a";

function fixture() {
  const context = { recoveryRun: "123", repository: "wintermuted/wintermuted-ui" };
  const run = { id: 123, path: ".github/workflows/auto-release.yml",
    head_repository: { full_name: context.repository }, head_branch: "main",
    status: "completed", conclusion: "failure", head_sha: sha, run_attempt: 2 };
  const jobs = ["compatibility / package (18)", "compatibility / package (19)", "compatibility / visual"]
    .map((name) => ({ name, run_id: 123, run_attempt: 2, head_sha: sha, status: "completed", conclusion: "success" }));
  const calls = [];
  const gh = (args) => {
    calls.push(args);
    return JSON.stringify(args[1].endsWith("/jobs") ? [{ jobs: jobs.slice(0, 1) }, { jobs: jobs.slice(1) }] : run);
  };
  return { context, run, jobs, calls, gh };
}

test("normal releases pin the tested triggering main SHA without querying a moving branch", () => {
  const result = releaseSource({ ref: "refs/heads/main", sha },
    () => { throw new Error(`Must not replace the triggering SHA with newer main ${newer}`); });
  assert.equal(result, sha);
  for (const ref of ["refs/heads/feature", "refs/tags/main", undefined]) {
    assert.throws(() => releaseSource({ ref, sha }), /Normal releases must target main/);
  }
});

test("recovery requires successful paginated compatibility evidence from the original run attempt and SHA", () => {
  const { context, run, calls, gh } = fixture();
  assert.equal(releaseSource(context, gh), sha);
  assert.deepEqual(calls[1], ["api",
    `repos/${context.repository}/actions/runs/${run.id}/attempts/2/jobs`, "--paginate", "--slurp"]);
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
    assert.throws(() => releaseSource(incomplete.context, incomplete.gh), /Compatibility job is incomplete/);
    const missing = fixture();
    missing.jobs.splice(index, 1);
    assert.throws(() => releaseSource(missing.context, missing.gh), /Missing or duplicate compatibility evidence/);
  }
});

test("compatibility evidence from another source, run, or attempt cannot authorize recovery", () => {
  for (const [field, value] of [["head_sha", newer], ["run_id", 456], ["run_attempt", 1]]) {
    const { context, jobs, gh } = fixture();
    jobs[0][field] = value;
    assert.throws(() => releaseSource(context, gh), /Compatibility evidence/);
  }
  const { context, jobs, gh } = fixture();
  jobs.push({ ...jobs[0], name: "compatibility / extra check", conclusion: "failure" });
  assert.throws(() => releaseSource(context, gh), /Compatibility job did not pass/);
});

test("unrelated or unfinished recovery runs and API failures fail closed", () => {
  for (const [field, value] of [["id", 456], ["path", ".github/workflows/other.yml"],
    ["head_branch", "feature"], ["status", "in_progress"], ["conclusion", "success"], ["run_attempt", 0]]) {
    const { context, run, gh } = fixture();
    run[field] = value;
    assert.throws(() => releaseSource(context, gh));
  }
  const { context, run, gh } = fixture();
  run.head_repository.full_name = "someone/else";
  assert.throws(() => releaseSource(context, gh));
  assert.throws(() => releaseSource(context, () => { throw new Error("GitHub API unavailable"); }), /GitHub API unavailable/);
});
