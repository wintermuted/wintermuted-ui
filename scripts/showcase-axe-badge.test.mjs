import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  badgeFor,
  colors,
  isBadge,
  label,
  readReport,
  stagedBadge,
} from "./showcase-axe-badge.mjs";
import { badgeSource, releaseCommit } from "./pages-badge-source.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

/** Runs the fixture suite with the showcase reporter and returns the report it wrote. */
function runFixture(mode, directory) {
  const result = spawnSync(
    process.execPath,
    // The same reporters and --test-force-exit as `npm run test:showcase-axe`.
    [
      "--test",
      "--test-force-exit",
      "--test-reporter=spec",
      "--test-reporter-destination=stdout",
      "--test-reporter=./scripts/showcase-axe-reporter.mjs",
      "--test-reporter-destination=stdout",
      "scripts/fixtures/showcase-axe/scans.fixture.mjs",
    ],
    // NODE_TEST_CONTEXT would make the child stream its results to this run instead of the reporter.
    {
      cwd: directory,
      encoding: "utf8",
      env: { ...process.env, NODE_TEST_CONTEXT: undefined, SCAN_FIXTURE: mode },
    },
  );
  return {
    status: result.status,
    report: readReport(join(directory, "test-results/showcase-axe.json")),
  };
}

const message = (badge) => badge.message;

test("the reporter records each scan and the failures outside them, and the badge follows the standard", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "showcase-axe-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  // Run from a copy of the paths the command uses, so the test leaves no report in the checkout.
  for (const file of [
    "scripts/showcase-axe-reporter.mjs",
    "scripts/fixtures/showcase-axe/scans.fixture.mjs",
  ]) {
    const target = join(directory, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, readFileSync(join(root, file)));
  }
  writeFileSync(join(directory, "package.json"), '{"type":"module"}');

  const pass = runFixture("pass", directory);
  assert.equal(pass.status, 0);
  assert.equal(pass.report.scans.length, 4);
  assert.deepEqual(pass.report.errors, []);
  assert.equal(pass.report.complete, true);
  assert.deepEqual(badgeFor([pass.report]), {
    schemaVersion: 1,
    label,
    message: "passing · 2 pages · 2 themes",
    color: colors.passing,
  });

  const fail = runFixture("fail", directory);
  assert.notEqual(fail.status, 0);
  assert.deepEqual(
    fail.report.scans.filter((scan) => !scan.passed),
    [{ page: "buttons.html", theme: "dark", passed: false }],
  );
  assert.deepEqual(badgeFor([fail.report]), {
    schemaVersion: 1,
    label,
    message: "failing · 1 of 4 tests",
    color: colors.failing,
  });
  // A scan that ran in both React lanes counts once and fails if it failed in either.
  assert.equal(message(badgeFor([pass.report, fail.report])), "failing · 1 of 4 tests");

  assert.equal(
    message(badgeFor([runFixture("teardown", directory).report])),
    "failing · run error",
  );
  assert.equal(message(badgeFor([runFixture("load", directory).report])), "failing · no scans ran");
});

test("the badge fails when a report is missing or empty", () => {
  const passed = {
    schemaVersion: 1,
    complete: true,
    scans: [{ page: "a.html", theme: "light", passed: true }],
    errors: [],
  };
  assert.equal(message(badgeFor([passed])), "passing · 1 page · 1 theme");
  assert.equal(message(badgeFor([])), "failing · no scans ran");
  assert.equal(message(badgeFor([passed, undefined])), "failing · no scans ran");
  assert.equal(message(badgeFor([passed, { ...passed, scans: [] }])), "failing · no scans ran");
  assert.equal(
    message(badgeFor([{ ...passed, errors: ["browser-tests/every-page/axe.test.js"] }])),
    "failing · run error",
  );
  // A report the run didn't finish writing.
  assert.equal(message(badgeFor([{ ...passed, complete: false }])), "failing · run error");
  // Pages that didn't run in every theme are counted as tests.
  const uneven = {
    ...passed,
    scans: [...passed.scans, { page: "b.html", theme: "dark", passed: true }],
  };
  assert.equal(message(badgeFor([uneven])), "passing · 2 tests");
});

test("staging publishes only a well-formed badge and otherwise says no scans ran", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "showcase-axe-stage-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const file = join(directory, "accessibility.json");
  const good = {
    schemaVersion: 1,
    label,
    message: "failing · 3 of 244 tests",
    color: colors.failing,
  };
  writeFileSync(file, JSON.stringify(good));
  assert.deepEqual(stagedBadge(file), good);
  for (const bad of [
    { ...good, color: colors.passing },
    { ...good, message: "passing · everything" },
    { ...good, label: "Something else" },
    { ...good, link: "https://example.com" },
  ]) {
    assert.equal(isBadge(bad), false, JSON.stringify(bad));
    writeFileSync(file, JSON.stringify(bad));
    assert.equal(stagedBadge(file).message, "failing · no scans ran");
  }
  writeFileSync(file, "not json");
  assert.equal(stagedBadge(file).message, "failing · no scans ran");
  assert.equal(stagedBadge(join(directory, "missing.json")).message, "failing · no scans ran");
});

test("a production deploy publishes the badge of the scans behind the site it builds", async () => {
  const commit = (message, ...parents) => ({
    commit: { message },
    parents: parents.map((sha) => ({ sha })),
  });
  const runs = {
    "repos/o/r/actions/runs/7": { run_attempt: 1 },
    "repos/o/r/actions/runs/8": { run_attempt: 2 },
    "repos/o/r/actions/workflows/ci.yml/runs?branch=main&event=push&status=completed&per_page=30": {
      workflow_runs: [
        { id: 30, conclusion: "cancelled", head_sha: "a" },
        { id: 20, conclusion: "success", head_sha: "b" },
        { id: 12, conclusion: "failure", head_sha: "a" },
        { id: 10, conclusion: "success", head_sha: "a" },
      ],
    },
    "repos/o/r/actions/runs/20/artifacts?name=wcag-checks-badge": {
      artifacts: [{ expired: false }],
    },
    "repos/o/r/actions/runs/12/artifacts?name=wcag-checks-badge": {
      artifacts: [{ expired: true }],
    },
    "repos/o/r/actions/runs/10/artifacts?name=wcag-checks-badge": {
      artifacts: [{ expired: false }],
    },
    // r2 and r are release commits on top of a; d is a newer commit whose CI hasn't finished.
    "repos/o/r/commits/r2": commit("chore(release): publish [skip ci]\n\nCo-authored-by: x", "r"),
    "repos/o/r/commits/r": commit("chore(release): publish [skip ci]", "a"),
    "repos/o/r/commits/a": commit("fix: a", "b"),
    "repos/o/r/commits/d": commit("fix: d", "r2"),
  };
  const api = async (path) => {
    assert.ok(path in runs, path);
    return runs[path];
  };
  const ci = {
    repository: "o/r",
    workflow: "CI",
    runId: "7",
    runAttempt: "1",
    headSha: "x",
    mainSha: "x",
    api,
  };
  assert.deepEqual(await badgeSource(ci), {
    proceed: true,
    runId: "7",
    reason: "CI run 7 scanned x",
  });
  assert.equal((await badgeSource({ ...ci, mainSha: "d" })).proceed, false);
  // Auto Release pushed r2 and r on top of a before CI on a finished, so CI's deploy still runs.
  for (const mainSha of ["r2", "r"]) {
    assert.deepEqual(
      await badgeSource({ ...ci, headSha: "a", mainSha }),
      {
        proceed: true,
        runId: "7",
        reason: `CI run 7 scanned a, which ${mainSha} was released from`,
      },
      mainSha,
    );
  }
  assert.equal((await badgeSource({ ...ci, headSha: "b", mainSha: "r" })).proceed, false);
  assert.equal((await badgeSource({ ...ci, runId: "8", runAttempt: "1" })).proceed, false);
  for (const workflow of ["Auto Release", undefined]) {
    for (const mainSha of ["r2", "r", "a"]) {
      const source = await badgeSource({ repository: "o/r", workflow, mainSha, api });
      assert.deepEqual([source.proceed, source.runId], [true, "10"], `${workflow} ${mainSha}`);
    }
    // Run 20 has a newer passing badge, but for b, not the commit this deploy builds.
    const source = await badgeSource({ repository: "o/r", workflow, mainSha: "d", api });
    assert.deepEqual([source.proceed, source.runId], [true, ""], `${workflow} d`);
  }
});

test("the deploy recognises Nx Release's version commits", () => {
  const nx = JSON.parse(readFileSync(join(root, "nx.json"), "utf8"));
  assert.match(nx.release.git.commitMessage, releaseCommit);
  assert.doesNotMatch("chore(release-docs): publish", releaseCommit);
});
