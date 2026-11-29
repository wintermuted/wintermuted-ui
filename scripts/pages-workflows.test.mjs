import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

const readWorkflow = (name) => readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const cleanup = readWorkflow("cleanup-showcase-preview");
const request = readWorkflow("request-showcase-preview-cleanup");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
function githubScript(workflow) {
  const script = workflow.match(/^          script: \|\n((?: {12}[^\n]*(?:\n|$)|\n)*)/m)[1].replace(/^ {12}/gm, "");
  return new AsyncFunction("github", "context", "core", script);
}
const removalStep = cleanup.slice(cleanup.indexOf("      - name: Remove preview directory from gh-pages"));
const cleanupScript = removalStep.match(/^        run: \|\r?\n((?: {10}[^\r\n]*(?:\r?\n|$)|\r?\n)*)/m)[1]
  .replace(/^ {10}/gm, "")
  .replaceAll("${{ steps.validate.outputs.pr_number }}", "7");
const remainingFiles = [".nojekyll", "showcase/index.html", "storybook/index.html", "coverage/index.html", "releases/showcase-1.0.0/showcase/index.html", "previews/pr-8/showcase/index.html"];

function fixture(t, publishBranch = true) {
  const root = mkdtempSync(join(tmpdir(), "wm-pages-cleanup-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, "source");
  mkdirSync(cwd);
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  git("init", "--bare", "--quiet", join(root, "origin.git"));
  git("init", "--quiet");
  git("config", "user.name", "Pages test");
  git("config", "user.email", "pages-test@example.invalid");
  git("remote", "add", "origin", join(root, "origin.git"));
  for (const file of [...remainingFiles, "previews/pr-7/storybook/index.html", "previews/pr-7/showcase/index.html", "previews/pr-7/coverage/index.html"]) {
    const path = join(cwd, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file);
  }
  git("add", ".");
  git("commit", "--quiet", "-m", "fixture");
  if (publishBranch) git("push", "--quiet", "origin", "HEAD:refs/heads/gh-pages");
  const output = join(cwd, "cleanup-output");
  const run = () => {
    writeFileSync(output, "");
    execFileSync("bash", ["-e", "-o", "pipefail", "-c", cleanupScript], {
      cwd,
      env: { ...process.env, GITHUB_OUTPUT: output },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return readFileSync(output, "utf8");
  };
  return { cwd, git, run };
}

test("Pages deploy and cleanup queue pending runs instead of replacing cleanup events", () => {
  for (const name of ["deploy-showcase-pages", "cleanup-showcase-preview"]) {
    const workflow = readWorkflow(name);
    const concurrency = workflow.match(/^concurrency:\r?\n(?:[ \t][^\r\n]*(?:\r?\n|$)|\r?\n)*/m)?.[0] ?? "";
    assert.match(concurrency, /^  group: pages$/m, name);
    assert.match(concurrency, /^  cancel-in-progress: false$/m, name);
    assert.match(concurrency, /^  queue: max$/m, name);
  }
});

test("Pages publishes measured coverage beside the matching production or preview site", () => {
  const workflow = readWorkflow("deploy-showcase-pages");
  assert.ok(workflow.indexOf("npm run test:coverage") < workflow.indexOf("node scripts/stage-pages.mjs"));
  assert.match(workflow, /name: react-unit-coverage\n\s+path: coverage\n\s+if-no-files-found: error/);
  assert.ok(workflow.includes('node scripts/stage-pages.mjs "${{ github.event.pull_request.number }}"\n            cp -R coverage "gh-pages-out/previews/pr-${{ github.event.pull_request.number }}/coverage"'));
  assert.ok(workflow.includes("node scripts/stage-pages.mjs\n            cp -R coverage gh-pages-out/coverage"));
  for (const event of ["push", "pull_request"]) {
    const trigger = workflow.split(`  ${event}:\n`)[1].split(/^  \w/m)[0];
    assert.ok(trigger.includes('"tests/**"'), event);
    assert.ok(trigger.includes('"scripts/coverage-reporter*"'), event);
  }
});

test("Pages watches every library consumed by showcase and Storybook for production and previews", () => {
  const libraries = new Set();
  for (const project of ["showcase", "storybook"]) {
    const manifest = JSON.parse(readFileSync(new URL(`../packages/${project}/package.json`, import.meta.url), "utf8"));
    for (const dependency of Object.keys(manifest.dependencies)) {
      if (dependency.startsWith("@wintermuted/ui-")) libraries.add(dependency.split("/")[1]);
    }
  }
  const workflow = readWorkflow("deploy-showcase-pages");
  for (const event of ["push", "pull_request"]) {
    const trigger = workflow.split(`  ${event}:\n`)[1].split(/^  \w/m)[0];
    for (const library of libraries) {
      assert.ok(trigger.includes(`"packages/${library}/**"`), `${event} must watch ${library}`);
    }
  }
});

test("agent guide changes invalidate the showcase build and trigger both deployment types", () => {
  const manifest = JSON.parse(readFileSync(new URL("../packages/showcase/package.json", import.meta.url), "utf8"));
  const workflow = readWorkflow("deploy-showcase-pages");
  for (const source of ["docs/agent-usage.md", "docs/migration-to-v1.md", "docs/recipes.md"]) {
    assert.ok(manifest.nx.targets.build.inputs.includes(`{workspaceRoot}/${source}`));
    for (const event of ["push", "pull_request"]) {
      const trigger = workflow.split(`  ${event}:\n`)[1].split(/^  \w/m)[0];
      assert.ok(trigger.includes(`"${source}"`), `${event} must watch ${source}`);
    }
  }
});

test("Pages restricts deployment to main or pull-request previews before any staging", () => {
  const workflow = readWorkflow("deploy-showcase-pages");
  const deployJob = workflow.slice(workflow.indexOf("\n  deploy:\n"), workflow.indexOf("\n  publish:\n"));
  const jobSettings = deployJob.slice(0, deployJob.indexOf("\n    steps:\n"));
  assert.match(jobSettings, /github\.event_name != 'workflow_run'.*github\.ref == 'refs\/heads\/main'/);
  assert.match(jobSettings, /github\.event\.workflow_run\.conclusion == 'success'.*head_repository\.full_name == github\.repository/);
  const publishJob = workflow.slice(workflow.indexOf("\n  publish:\n"));
  assert.match(publishJob, /^    needs: deploy$/m);
  assert.doesNotMatch(publishJob, /always\(\)/);
});

test("release archives are sealed after publication and refreshed without workflow-token release events", () => {
  const release = readWorkflow("auto-release");
  assert.ok(release.indexOf("node scripts/release-publication.mjs") < release.indexOf("node scripts/release-documentation.mjs"));
  assert.ok(release.indexOf("node scripts/release-documentation.mjs") < release.indexOf("git push --atomic"));
  assert.ok(release.includes("node scripts/release-documentation.mjs --upload"));
  assert.doesNotMatch(release, /--clobber/);
  const deploy = readWorkflow("deploy-showcase-pages");
  assert.match(deploy, /workflow_run:\n    workflows: \["Auto Release"\]\n    types: \[completed\]\n    branches: \[main\]/);
  assert.ok(deploy.includes('if [ "${{ github.event_name }}" != "pull_request" ]; then\n            node scripts/stage-release-docs.mjs'));
});

test("cleanup limits Pages and OIDC permissions to the publication job", () => {
  assert.match(cleanup, /^permissions: \{\}$/m);
  const publishStart = cleanup.indexOf("\n  publish:\n");
  assert.ok(publishStart > 0);
  const cleanupJob = cleanup.slice(cleanup.indexOf("\n  cleanup:\n"), publishStart);
  const publishJob = cleanup.slice(publishStart);
  assert.match(cleanupJob, /^    permissions:\n      contents: write\n      pull-requests: read\n/m);
  assert.doesNotMatch(cleanupJob, /pages: write|id-token: write|actions: write/);
  assert.doesNotMatch(cleanupJob, /actions\/configure-pages/);
  assert.match(publishJob, /permissions:\n      pages: write\n      id-token: write/);
  assert.doesNotMatch(publishJob, /contents: write/);
  assert.ok(publishJob.includes("uses: actions/configure-pages@v5"));
  assert.ok(publishJob.indexOf("actions/configure-pages@v5") < publishJob.indexOf("actions/deploy-pages@v4"));
});

test("closed-PR dispatch uses only metadata and explicitly selects the default branch", async () => {
  assert.match(request, /pull_request_target:\n    types: \[closed\]/);
  assert.match(request, /^permissions: \{\}$/m);
  assert.match(request, /^    permissions:\n      actions: write\n/m);
  assert.doesNotMatch(request, /actions\/checkout|^\s+run:|contents: write|pages: write|id-token: write|\$\{\{/m);
  const calls = [];
  await githubScript(request)(
    { rest: { actions: { createWorkflowDispatch: async (args) => calls.push(args) } } },
    { repo: { owner: "owner", repo: "repo" }, payload: { repository: { default_branch: "trunk" }, pull_request: { number: 7, head: { ref: "untrusted" } } } },
    {},
  );
  assert.deepEqual(calls, [{
    owner: "owner", repo: "repo", workflow_id: "cleanup-showcase-preview.yml",
    ref: "trunk", inputs: { pr_number: "7" },
  }]);
  await assert.rejects(githubScript(request)(
    { rest: { actions: { createWorkflowDispatch: async () => { throw new Error("Dispatch rejected"); } } } },
    { repo: {}, payload: { repository: { default_branch: "trunk" }, pull_request: { number: 7 } } },
    {},
  ), /Dispatch rejected/);
  const deploy = readWorkflow("deploy-showcase-pages");
  for (const event of ["push", "pull_request"]) {
    const trigger = deploy.split(`  ${event}:\n`)[1].split(/^  \w/m)[0];
    assert.ok(trigger.includes('".github/workflows/request-showcase-preview-cleanup.yml"'), event);
  }
});

test("cleanup accepts only default-branch dispatches and gates mutation on validated closed PRs", () => {
  assert.match(cleanup, /on:\n  workflow_dispatch:\n    inputs:\n      pr_number:/);
  assert.doesNotMatch(cleanup, /^  pull_request(?:_target)?:/m);
  assert.match(cleanup, /^    if: github.ref == format\('refs\/heads\/\{0\}', github.event.repository.default_branch\)$/m);
  assert.match(cleanup, /uses: actions\/checkout@v4\n        with:\n          ref: \$\{\{ github.event.repository.default_branch \}\}/);
  for (const name of ["Checkout", "Configure git identity", "Remove preview directory from gh-pages"]) {
    const step = cleanup.slice(cleanup.indexOf(`      - name: ${name}\n`)).split("\n      - name: ")[0];
    assert.ok(step.includes("if: steps.validate.outputs.pr_number != ''"), name);
  }
  assert.doesNotMatch(removalStep, /github\.event\.pull_request|inputs\.pr_number|git push --force/);
  assert.ok(cleanup.indexOf("Verify closed pull request") < cleanup.indexOf("      - name: Checkout"));
});

test("cleanup validates numbers before API access and leaves open PRs untouched", async () => {
  const validate = githubScript(cleanup);
  for (const input of ["", "0", "-7", "7/../8", "7; echo unsafe", "7.0", "1e2", "9007199254740992"]) {
    await assert.rejects(validate(
      { rest: { pulls: { get: () => assert.fail("Invalid input reached the API") } } },
      { payload: { inputs: { pr_number: input } } }, {},
    ), /positive safe integer/);
  }
  for (const state of ["open", "closed"]) {
    const outputs = [];
    const messages = [];
    await validate(
      { rest: { pulls: { get: async (args) => {
        assert.deepEqual(args, { owner: "owner", repo: "repo", pull_number: 7 });
        return { data: { state, merged: false } };
      } } } },
      { repo: { owner: "owner", repo: "repo" }, payload: { inputs: { pr_number: "7" } } },
      { setOutput: (...args) => outputs.push(args), info: (message) => messages.push(message) },
    );
    assert.deepEqual(outputs, state === "closed" ? [["pr_number", "7"]] : []);
    if (state === "open") assert.match(messages[0], /leaving its preview untouched/);
  }
  await assert.rejects(validate(
    { rest: { pulls: { get: async () => { throw new Error("API unavailable"); } } } },
    { payload: { inputs: { pr_number: "7" } } },
    { setOutput: () => assert.fail("API failure authorized cleanup") },
  ), /API unavailable/);
});

test("cleanup republishes an existing Pages tree on retry even after its preview was removed", (t) => {
  const { cwd, git, run } = fixture(t);
  assert.match(run(), /^ready=true$/m);
  const path = join(cwd, "gh-pages-out");
  const checkRemainingSite = () => {
    assert.ok(!existsSync(join(path, "previews/pr-7")));
    for (const file of remainingFiles) {
      assert.equal(readFileSync(join(path, file), "utf8"), file);
    }
  };
  checkRemainingSite();
  const cleanedHead = git("rev-parse", "refs/remotes/origin/gh-pages");
  git("worktree", "remove", path);
  assert.match(run(), /^ready=true$/m);
  checkRemainingSite();
  assert.equal(git("rev-parse", "refs/remotes/origin/gh-pages"), cleanedHead);
  assert.match(cleanup, /ready: \$\{\{ steps\.remove\.outputs\.ready \}\}/);
  assert.match(cleanup, /if: needs\.cleanup\.outputs\.ready == 'true'/);
  assert.match(cleanup, /artifact_name: \$\{\{ format\('github-pages-\{0\}', github\.run_attempt\) \}\}/);
  assert.match(cleanup, /name: github-pages-\$\{\{ github\.run_attempt \}\}/);
  assert.match(cleanup, /artifact_name: \$\{\{ needs\.cleanup\.outputs\.artifact_name \}\}/);
  assert.ok(cleanup.includes("- name: Upload cleaned Pages artifact\n        if: steps.remove.outputs.ready == 'true'"));
});

test("cleanup skips Pages publication only when the gh-pages branch does not exist", (t) => {
  const { cwd, run } = fixture(t, false);
  assert.equal(run(), "");
  assert.ok(!existsSync(join(cwd, "gh-pages-out")));
});
