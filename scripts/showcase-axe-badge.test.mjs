import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
import { badgeSource, isReleaseCommit, releaseCommit } from "./pages-badge-source.mjs";
import { stagePages } from "./stage-pages.mjs";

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

test("the CI command writes a failing badge before failing when compatibility reports are missing", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "showcase-axe-missing-report-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const file = join(directory, "accessibility.json");
  const result = spawnSync(
    process.execPath,
    [
      join(root, "scripts/showcase-axe-badge.mjs"),
      "--report",
      join(directory, "react-18.json"),
      "--report",
      join(directory, "react-19.json"),
      "--out",
      file,
      "--exit-code",
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), {
    schemaVersion: 1,
    label,
    message: "failing · no scans ran",
    color: colors.failing,
  });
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
  // Files as Nx Release's version commits on main change them.
  const released = [
    "package-lock.json",
    "packages/showcase/CHANGELOG.md",
    "packages/showcase/package.json",
  ];
  const commit = (message, parents, files = ["src/a.js"]) => ({
    commit: { message },
    parents: parents.map((sha) => ({ sha })),
    files: files.map((filename) => ({ filename })),
  });
  const runs = {
    "repos/o/r/actions/runs/7": { run_attempt: 1 },
    "repos/o/r/actions/runs/8": { run_attempt: 2 },
    "repos/o/r/actions/runs/12": { run_attempt: 1, conclusion: "failure" },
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
    // s has the release subject but also changes the theme, so it's not a release commit.
    "repos/o/r/commits/r2": commit(
      "chore(release): publish [skip ci]\n\nCo-authored-by: x",
      ["r"],
      released,
    ),
    "repos/o/r/commits/r": commit("chore(release): publish [skip ci]", ["a"], released),
    "repos/o/r/commits/a": commit("fix: a", ["b"]),
    "repos/o/r/commits/d": commit("fix: d", ["r2"]),
    "repos/o/r/commits/s": commit(
      "chore(release): publish [skip ci]",
      ["a"],
      [...released, "packages/ui-theme/styles/base.css"],
    ),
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
  // A failed CI run with a retained failing badge remains the direct deploy's source.
  assert.deepEqual(await badgeSource({ ...ci, runId: "12" }), {
    proceed: true,
    runId: "12",
    reason: "CI run 12 scanned x",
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
  // s changes more than release files, so CI's scan of a doesn't describe its site.
  assert.deepEqual(await badgeSource({ ...ci, headSha: "a", mainSha: "s" }), {
    proceed: false,
    runId: "",
    reason: "main is at s, not a; its own CI run deploys it",
  });
  for (const workflow of ["Auto Release", undefined]) {
    for (const mainSha of ["r2", "r", "a"]) {
      const source = await badgeSource({ repository: "o/r", workflow, mainSha, api });
      assert.deepEqual([source.proceed, source.runId], [true, "10"], `${workflow} ${mainSha}`);
    }
    // Run 20 has a newer passing badge, but for b, not the commit this deploy builds, and no run
    // scanned d or s. Rather than publish "failing · no scans ran", the deploy keeps the live site.
    for (const mainSha of ["d", "s"]) {
      assert.deepEqual(
        await badgeSource({ repository: "o/r", workflow, mainSha, api }),
        {
          proceed: false,
          runId: "",
          reason: `no finished CI push run with a badge scanned ${mainSha}, so the published site and badge stay; main's CI run deploys when it finishes`,
        },
        `${workflow} ${mainSha}`,
      );
    }
  }
});

test("a release commit has Nx Release's subject, one parent and only release files", () => {
  const release = {
    commit: { message: "chore(release): publish [skip ci]" },
    parents: [{ sha: "a" }],
    files: [
      { filename: "package-lock.json" },
      { filename: "packages/ui-theme/CHANGELOG.md" },
      { filename: "packages/ui-theme/package.json" },
    ],
  };
  assert.equal(isReleaseCommit(release), true);
  for (const [name, change] of [
    ["another subject", { commit: { message: "fix: bump package.json" } }],
    ["a merge", { parents: [{ sha: "a" }, { sha: "b" }] }],
    [
      "a source file",
      { files: [...release.files, { filename: "packages/ui-theme/styles/base.css" }] },
    ],
    [
      "a renamed source file",
      { files: [{ filename: "package.json", previous_filename: "src/index.js" }] },
    ],
    ["no file list", { files: undefined }],
    ["no files", { files: [] }],
    [
      "a truncated file list",
      { files: Array.from({ length: 300 }, () => ({ filename: "package.json" })) },
    ],
  ]) {
    assert.equal(isReleaseCommit({ ...release, ...change }), false, name);
  }
});

test("the deploy puts CI's badge, a failing one included, in a freshly staged site", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "showcase-axe-site-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const write = (path, content) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  write("showcase-output/showcase/index.html", "showcase");
  write("storybook-output/index.html", "<p>manager</p>");
  write("storybook-output/iframe.html", "<p>preview</p>");
  write(
    "storybook-output/index.json",
    JSON.stringify({ entries: { "button--primary": { type: "story" } } }),
  );
  const passing = {
    schemaVersion: 1,
    label,
    message: "passing · 122 pages · 2 themes",
    color: colors.passing,
  };
  const failing = {
    schemaVersion: 1,
    label,
    message: "failing · 3 of 244 tests",
    color: colors.failing,
  };
  // An earlier site, with a passing badge.
  write("dist/site/badges/accessibility.json", JSON.stringify(passing));
  // CI's artifact for the commit this deploy builds.
  write("wcag-badge/accessibility.json", JSON.stringify(failing));
  const site = (path) => JSON.parse(readFileSync(join(directory, "dist/site", path), "utf8"));
  const options = {
    showcaseDir: join(directory, "showcase-output"),
    storybookDir: join(directory, "storybook-output"),
    siteDir: join(directory, "dist/site"),
  };

  // Staging, then the deploy's badge command exactly as the workflow runs it.
  const workflow = readFileSync(
    join(root, ".github/workflows/deploy-showcase-pages.yml"),
    "utf8",
  ).replaceAll("\r\n", "\n");
  const command = workflow
    .match(/^ +node (scripts\/showcase-axe-badge\.mjs --stage .+)$/m)[1]
    .split(" ");
  stagePages(options);
  assert.equal(existsSync(join(options.siteDir, "badges/accessibility.json")), false);
  const result = spawnSync(process.execPath, [join(root, command[0]), ...command.slice(1)], {
    cwd: directory,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(site("badges/accessibility.json"), failing);
});

test("the deploy recognises Nx Release's version commits", () => {
  const nx = JSON.parse(readFileSync(join(root, "nx.json"), "utf8"));
  assert.match(nx.release.git.commitMessage, releaseCommit);
  assert.doesNotMatch("chore(release-docs): publish", releaseCommit);
});
