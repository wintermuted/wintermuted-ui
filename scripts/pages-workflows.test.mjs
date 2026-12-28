import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

const readWorkflow = (name) =>
  readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), "utf8").replaceAll(
    "\r\n",
    "\n",
  );
const cleanup = readWorkflow("cleanup-showcase-preview");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
function githubScript(workflow) {
  const script = workflow
    .match(/^          script: \|\n((?: {12}[^\n]*(?:\n|$)|\n)*)/m)[1]
    .replace(/^ {12}/gm, "");
  return new AsyncFunction("github", "context", "core", script);
}
const removalStep = cleanup.slice(
  cleanup.indexOf("      - name: Remove preview directory from gh-pages"),
);
const cleanupScript = removalStep
  .match(/^        run: \|\r?\n((?: {10}[^\r\n]*(?:\r?\n|$)|\r?\n)*)/m)[1]
  .replace(/^ {10}/gm, "");
const remainingFiles = [
  ".nojekyll",
  "showcase/index.html",
  "storybook/index.html",
  "coverage/index.html",
  "releases/showcase-1.0.0/showcase/index.html",
  "previews/pr-8/showcase/index.html",
];

function fixture(t, publishBranch = true) {
  const root = mkdtempSync(join(tmpdir(), "wm-pages-cleanup-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, "source");
  mkdirSync(cwd);
  const git = (...args) =>
    execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  git("init", "--bare", "--quiet", join(root, "origin.git"));
  git("init", "--quiet");
  git("config", "user.name", "Pages test");
  git("config", "user.email", "pages-test@example.invalid");
  git("remote", "add", "origin", join(root, "origin.git"));
  for (const file of [
    ...remainingFiles,
    "previews/pr-7/storybook/index.html",
    "previews/pr-7/showcase/index.html",
    "previews/pr-7/coverage/index.html",
  ]) {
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
      env: { ...process.env, GITHUB_OUTPUT: output, PR_NUMBER: "7" },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return readFileSync(output, "utf8");
  };
  return { cwd, git, run };
}

const workflowNames = readdirSync(new URL("../.github/workflows/", import.meta.url))
  .filter((file) => file.endsWith(".yml"))
  .map((file) => file.slice(0, -".yml".length));
const triggers = (workflow) =>
  workflow.slice(
    workflow.indexOf("\non:\n"),
    workflow.search(/\n(?:permissions|concurrency|jobs):/),
  );
const rootManifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("CI runs on every pull request and ends in a CI job that requires every other job", () => {
  const workflow = readWorkflow("ci");
  const on = triggers(workflow);
  assert.match(on, /^  pull_request:\n/m);
  assert.match(on, /^  push:\n    branches: \[main\]\n/m);
  assert.doesNotMatch(on, /paths/);
  const jobs = workflow.slice(workflow.indexOf("\njobs:\n"));
  const ids = [...jobs.matchAll(/^  ([\w-]+):\n/gm)].map((match) => match[1]);
  const gate = jobs.slice(jobs.indexOf("\n  ci:\n"));
  assert.match(gate, /^    name: CI$/m);
  assert.match(gate, /^    if: always\(\)$/m);
  const needs = gate
    .match(/^    needs: \[([^\]]*)\]$/m)[1]
    .split(",")
    .map((id) => id.trim());
  assert.deepEqual(needs.toSorted(), ids.filter((id) => id !== "ci").toSorted());
  assert.ok(gate.includes("RESULTS: ${{ toJSON(needs) }}"));
  assert.ok(gate.includes('select(.value.result != "success" and .value.result != "skipped")'));
  for (const name of ["lint", "react-package", "package-sizes"]) {
    assert.ok(workflow.includes(`    uses: ./.github/workflows/${name}.yml\n`), name);
  }
});

test("CI runs the five standard scripts the root package defines", () => {
  const ci = ["ci", "lint", "react-package"].map(readWorkflow).join("\n");
  for (const name of ["lint", "format:check", "typecheck", "test", "build"]) {
    assert.ok(rootManifest.scripts[name], name);
    assert.match(ci, new RegExp(`\\bnpm (?:run )?${name}\\n`), name);
  }
});

test("CI's reusable workflows have no push or pull request triggers or concurrency of their own", () => {
  for (const name of ["lint", "react-package", "package-sizes"]) {
    const workflow = readWorkflow(name);
    assert.match(triggers(workflow), /^  workflow_call:\n/m, name);
    assert.doesNotMatch(triggers(workflow), /^  (?:push|pull_request):/m, name);
    // A called workflow's group is evaluated in CI's context, so it would collide with CI's own group.
    assert.doesNotMatch(workflow, /^concurrency:/m, name);
  }
});

test("workflows on both push and pull requests push only to main and never cancel main runs in progress", () => {
  let checked = 0;
  for (const name of workflowNames) {
    const workflow = readWorkflow(name);
    const on = triggers(workflow);
    if (!/^  push:/m.test(on) || !/^  pull_request:/m.test(on)) continue;
    const push = on.split("\n  push:\n")[1].split(/^  \w/m)[0];
    assert.match(push, /^    branches: \[main\]$|^    branches:\n      - main$/m, name);
    const concurrency = workflow.match(/^concurrency:\n(?:[ \t][^\n]*(?:\n|$))*/m)?.[0] ?? "";
    assert.ok(
      concurrency.includes(
        "  group: ${{ github.workflow }}-${{ github.event_name }}-${{ github.event.pull_request.number || github.ref }}\n",
      ),
      name,
    );
    assert.ok(
      concurrency.includes("  cancel-in-progress: ${{ github.event_name == 'pull_request' }}"),
      name,
    );
    checked += 1;
  }
  assert.ok(checked >= 2);
});

test("every Node setup reads .nvmrc except one job that tests the lowest supported line", () => {
  const lowest = rootManifest.engines.node.match(/^>=(\d+)$/)[1];
  assert.notEqual(lowest, readFileSync(new URL("../.nvmrc", import.meta.url), "utf8").trim());
  let lowestJobs = 0;
  for (const name of workflowNames) {
    const workflow = readWorkflow(name);
    const setups = workflow.match(/uses: actions\/setup-node@/g)?.length ?? 0;
    const versions = [...workflow.matchAll(/^\s+node-version(-file)?: (.*)$/gm)];
    assert.equal(versions.length, setups, `${name}: every setup-node step sets a version`);
    for (const [, file, value] of versions) {
      if (file) assert.equal(value, ".nvmrc", name);
      else {
        assert.equal(value, lowest, name);
        lowestJobs += 1;
      }
    }
  }
  assert.equal(lowestJobs, 1);
});

test("Pages deploy and cleanup queue pending runs instead of replacing cleanup events", () => {
  assert.match(
    cleanup,
    /^concurrency:\n  group: pages\n  cancel-in-progress: false\n  queue: max\n/m,
  );
  const jobs = readWorkflow("deploy-showcase-pages").split("\njobs:\n")[1];
  const settings = jobs.slice(0, jobs.indexOf("\n    steps:\n"));
  assert.match(
    settings,
    /^    concurrency:\n      group: pages\n      cancel-in-progress: false\n      queue: max$/m,
  );
});

test("only a pull request's newer push replaces a Pages run; every other run waits its turn", () => {
  const workflow = readWorkflow("deploy-showcase-pages");
  const settings = workflow.match(/^concurrency:\n((?:  [^\n]*\n)+)/m)[1];
  // Evaluates the workflow's own `${{ }}` expressions, which use only ==, &&, || and format().
  const expression = (key) => {
    const value = settings.match(new RegExp(`^  ${key}: (.+)$`, "m"))[1];
    const segments = [...value.matchAll(/\$\{\{ (.+?) \}\}/g)].map(([, source]) => {
      const javascript = source.replace(
        /\bgithub(?:\.\w+)+/g,
        (path) => `context.${path.split(".").join("?.")}`,
      );
      return new Function("context", "format", `return ${javascript};`);
    });
    return (context, format) => {
      let index = 0;
      const result = value.replace(/\$\{\{ (.+?) \}\}/g, () =>
        String(segments[index++](context, format)),
      );
      return result === "true" ? true : result === "false" ? false : result;
    };
  };
  const format = (template, ...values) =>
    template.replace(/\{(\d+)\}/g, (_, index) => values[index]);
  const group = expression("group");
  const cancel = expression("cancel-in-progress");
  const run = (event_name, run_id, pull_request) => ({
    github: {
      workflow: "Deploy Documentation to GitHub Pages",
      event_name,
      run_id,
      ref: "refs/heads/main",
      event: pull_request ? { pull_request: { number: pull_request } } : {},
    },
  });
  const evaluate = (context) => ({
    group: group(context, format),
    cancel: cancel(context, format),
  });

  const pushes = [run("pull_request", 1, 7), run("pull_request", 2, 7)].map(evaluate);
  assert.equal(pushes[0].group, pushes[1].group);
  assert.equal(pushes[1].cancel, true);
  assert.notEqual(evaluate(run("pull_request", 3, 8)).group, pushes[0].group);
  // Deploys after CI, after Auto Release and by hand each get their own group, so a waiting one is
  // never cancelled when the next arrives; the job's "pages" queue runs them in order.
  const production = [
    run("workflow_run", 4),
    run("workflow_run", 5),
    run("workflow_dispatch", 6),
  ].map(evaluate);
  assert.equal(
    new Set([...production, ...pushes].map((settings) => settings.group)).size,
    production.length + 1,
  );
  for (const settings of production) assert.equal(settings.cancel, false);
});

test("one Pages job stages, pushes and publishes, so cleanup cannot run in between", () => {
  const jobs = readWorkflow("deploy-showcase-pages").split("\njobs:\n")[1];
  assert.deepEqual(
    [...jobs.matchAll(/^  ([\w-]+):$/gm)].map((match) => match[1]),
    ["deploy"],
  );
  const order = [
    "git fetch origin gh-pages",
    "node scripts/stage-pages.mjs",
    "git push --force origin HEAD:refs/heads/gh-pages",
    "uses: actions/upload-pages-artifact@",
    "uses: actions/deploy-pages@",
  ].map((step) => jobs.indexOf(step));
  assert.ok(
    order.every((index, position) => index > (order[position - 1] ?? 0)),
    String(order),
  );
  assert.match(jobs, /name: github-pages-\$\{\{ github\.run_attempt \}\}/);
  assert.match(jobs, /artifact_name: github-pages-\$\{\{ github\.run_attempt \}\}/);
});

test("production Pages runs build main's current commit even when an older run starts last", () => {
  const workflow = readWorkflow("deploy-showcase-pages");
  const checkout = workflow
    .slice(workflow.indexOf("        uses: actions/checkout@v4"))
    .split("\n      - ")[0];
  assert.ok(
    checkout.includes("ref: ${{ github.event_name != 'pull_request' && 'refs/heads/main' || '' }}"),
  );
  assert.ok(
    workflow.indexOf('revision="$(git rev-parse HEAD)"') < workflow.indexOf("cd gh-pages-out"),
  );
  assert.ok(workflow.includes('git commit -m "Deploy (${{ github.event_name }}): $revision"'));
  assert.doesNotMatch(workflow, /\$\{\{ github\.sha \}\}/);
});

test("a cancelled preview closes its deployment record instead of leaving it pending", async () => {
  const workflow = readWorkflow("deploy-showcase-pages");
  const step = workflow.slice(
    workflow.indexOf("      - name: Mark PR deployment failure or cancellation\n"),
  );
  assert.match(
    step,
    /^        if: github\.event_name == 'pull_request' && \(failure\(\) \|\| cancelled\(\)\)$/m,
  );
  for (const [status, state] of [
    ["cancelled", "inactive"],
    ["failure", "failure"],
  ]) {
    const calls = [];
    await githubScript(
      step
        .replaceAll("${{ steps.create_deployment.outputs.deployment_id }}", "42")
        .replaceAll("${{ job.status }}", status),
    )(
      { rest: { repos: { createDeploymentStatus: async (args) => calls.push(args) } } },
      { repo: { owner: "owner", repo: "repo" } },
      {},
    );
    assert.equal(calls.length, 1, status);
    assert.equal(calls[0].deployment_id, 42);
    assert.equal(calls[0].state, state);
  }
});

test("Pages publishes measured coverage beside the matching production or preview site", () => {
  const workflow = readWorkflow("deploy-showcase-pages");
  assert.ok(
    workflow.indexOf("npm run test:coverage") < workflow.indexOf("node scripts/stage-pages.mjs"),
  );
  assert.match(
    workflow,
    /name: react-unit-coverage\n\s+path: coverage\n\s+if-no-files-found: error/,
  );
  assert.ok(
    workflow.includes(
      'node scripts/stage-pages.mjs "${{ github.event.pull_request.number }}"\n            cp -R coverage "gh-pages-out/previews/pr-${{ github.event.pull_request.number }}/coverage"',
    ),
  );
  assert.ok(
    workflow.includes(
      "node scripts/stage-pages.mjs\n            cp -R coverage gh-pages-out/coverage",
    ),
  );
  for (const event of ["pull_request"]) {
    const trigger = workflow.split(`  ${event}:\n`)[1].split(/^  \w/m)[0];
    assert.ok(trigger.includes('"tests/**"'), event);
    assert.ok(trigger.includes('"scripts/coverage-reporter*"'), event);
  }
});

test("Pages previews watch every library consumed by showcase and Storybook", () => {
  const libraries = new Set();
  for (const project of ["showcase", "storybook"]) {
    const manifest = JSON.parse(
      readFileSync(new URL(`../packages/${project}/package.json`, import.meta.url), "utf8"),
    );
    for (const dependency of Object.keys(manifest.dependencies)) {
      if (dependency.startsWith("@wintermuted/ui-")) libraries.add(dependency.split("/")[1]);
    }
  }
  const workflow = readWorkflow("deploy-showcase-pages");
  for (const event of ["pull_request"]) {
    const trigger = workflow.split(`  ${event}:\n`)[1].split(/^  \w/m)[0];
    for (const library of libraries) {
      assert.ok(trigger.includes(`"packages/${library}/**"`), `${event} must watch ${library}`);
    }
  }
});

test("agent guide changes invalidate the showcase build and trigger a preview", () => {
  const manifest = JSON.parse(
    readFileSync(new URL("../packages/showcase/package.json", import.meta.url), "utf8"),
  );
  const workflow = readWorkflow("deploy-showcase-pages");
  for (const source of [
    "docs/agent-usage.md",
    "docs/supported-platforms.md",
    "docs/migration-to-v1.md",
    "docs/recipes.md",
    "docs/customization.md",
    "docs/page-templates.md",
  ]) {
    assert.ok(manifest.nx.targets.build.inputs.includes(`{workspaceRoot}/${source}`));
    for (const event of ["pull_request"]) {
      const trigger = workflow.split(`  ${event}:\n`)[1].split(/^  \w/m)[0];
      assert.ok(trigger.includes(`"${source}"`), `${event} must watch ${source}`);
    }
  }
});

test("Pages restricts deployment to main or pull-request previews before any staging", () => {
  const workflow = readWorkflow("deploy-showcase-pages");
  const deployJob = workflow.slice(workflow.indexOf("\n  deploy:\n"));
  const jobSettings = deployJob.slice(0, deployJob.indexOf("\n    steps:\n"));
  assert.match(
    jobSettings,
    /github\.event_name != 'workflow_run'.*github\.ref == 'refs\/heads\/main'/,
  );
  assert.match(
    jobSettings,
    /github\.event_name == 'workflow_run' && github\.event\.workflow_run\.head_repository\.full_name == github\.repository && \(/,
  );
  assert.match(
    jobSettings,
    /github\.event\.workflow_run\.name == 'Auto Release' && github\.event\.workflow_run\.conclusion == 'success'/,
  );
  // CI deploys after main's push runs, failed ones included, but never a cancelled run or a PR's.
  assert.match(
    jobSettings,
    /github\.event\.workflow_run\.name == 'CI' && github\.event\.workflow_run\.event == 'push' &&\n\s+\(github\.event\.workflow_run\.conclusion == 'success' \|\| github\.event\.workflow_run\.conclusion == 'failure'\)/,
  );
  assert.doesNotMatch(deployJob, /always\(\)/);
  // A production deploy may only skip itself, when its badge source says another run deploys
  // instead or that no scan describes the commit it builds.
  const publication = deployJob
    .slice(deployJob.indexOf("      - name: Deploy to GitHub Pages\n"))
    .split("\n      - ")[0];
  assert.deepEqual(publication.match(/^        if: .*$/gm), [
    "        if: steps.source.outputs.proceed != 'false'",
  ]);
});

test("production Pages ships the WCAG checks badge from CI's scans of the commit it builds", () => {
  const workflow = readWorkflow("deploy-showcase-pages");
  const on = triggers(workflow);
  assert.doesNotMatch(on, /^  push:/m);
  assert.match(
    on,
    /^  workflow_run:\n    workflows: \["Auto Release", "CI"\]\n    types: \[completed\]\n    branches: \[main\]$/m,
  );
  const steps = workflow.slice(workflow.indexOf("\n    steps:\n")).split("\n      - ").slice(1);
  const index = (text) => steps.findIndex((step) => step.includes(text));
  const source = steps[index("run: node scripts/pages-badge-source.mjs")];
  assert.match(source, /^        id: source$/m);
  assert.match(source, /^        if: github\.event_name != 'pull_request'$/m);
  const download = steps[index("name: wcag-checks-badge")];
  assert.match(download, /^        continue-on-error: true$/m);
  assert.match(download, /^          run-id: \$\{\{ steps\.source\.outputs\.run_id \}\}$/m);
  // Every step from the build to publication skips when the source step says another run deploys.
  for (const step of steps.slice(index("npm ci"), index("uses: actions/deploy-pages@") + 1)) {
    if (/if: github\.event_name == 'pull_request'/.test(step)) continue;
    assert.ok(step.includes("if: steps.source.outputs.proceed != 'false'"), step.split("\n")[0]);
  }
  assert.ok(index("run: node scripts/pages-badge-source.mjs") < index("npm ci"));
  // Only the root gets the badge, after root staging replaces the old site; previews never touch it.
  assert.ok(
    workflow.includes(
      "node scripts/stage-pages.mjs\n            cp -R coverage gh-pages-out/coverage\n" +
        '            # The badge from the CI run chosen above, or "failing · no scans ran" when it\'s missing.\n' +
        "            node scripts/showcase-axe-badge.mjs --stage wcag-badge/accessibility.json --out gh-pages-out/badges/accessibility.json\n",
    ),
  );
  assert.equal(workflow.match(/showcase-axe-badge\.mjs --stage/g).length, 1);
});

test("CI writes the WCAG checks badge from both React lanes' showcase scans", () => {
  assert.match(
    rootManifest.scripts["test:showcase-axe"],
    /--test-reporter=\.\/scripts\/showcase-axe-reporter\.mjs --test-reporter-destination=stdout browser-tests\/every-page\/axe\.test\.js$/,
  );
  const compatibility = readWorkflow("react-package");
  const upload = compatibility
    .slice(compatibility.indexOf("        run: npm run test:showcase-axe\n"))
    .split("\n      - ")[1];
  assert.match(upload, /^        if: \$\{\{ !cancelled\(\) \}\}$/m);
  assert.match(
    upload,
    /^          name: showcase-axe-report-react-\$\{\{ matrix\.react \}\}\n          path: test-results\/showcase-axe\.json$/m,
  );
  const ci = readWorkflow("ci");
  const job = ci.slice(
    ci.indexOf("\n  wcag-checks:\n"),
    ci.indexOf("\n  # The one check to require on main."),
  );
  assert.match(job, /^    name: WCAG 2\.2 AA checks badge$/m);
  assert.match(job, /^    needs: compatibility$/m);
  assert.match(job, /^    if: \$\{\{ !cancelled\(\) \}\}$/m);
  assert.match(
    job,
    /node scripts\/showcase-axe-badge\.mjs --exit-code --out badge\/accessibility\.json/,
  );
  for (const react of [18, 19])
    assert.ok(
      job.includes(
        `--report showcase-axe-reports/showcase-axe-report-react-${react}/showcase-axe.json`,
      ),
      react,
    );
  assert.match(
    job,
    /name: wcag-checks-badge\n          path: badge\/accessibility\.json\n          if-no-files-found: error/,
  );
});

test("only publication holds the release lock, retaining recovery jobs without cancelling active publication", () => {
  const workflow = readWorkflow("auto-release");
  assert.doesNotMatch(workflow, /^concurrency:/m);
  const compatibility = workflow.slice(
    workflow.indexOf("\n  compatibility:\n"),
    workflow.indexOf("\n  release:\n"),
  );
  assert.doesNotMatch(compatibility, /concurrency:/);
  assert.match(compatibility, /if: inputs.recovery_run == ''/);
  assert.match(compatibility, /uses: \.\/\.github\/workflows\/react-package.yml/);
  const release = workflow.slice(
    workflow.indexOf("\n  release:\n"),
    workflow.indexOf("\n  downstream:\n"),
  );
  const settings = release.slice(0, release.indexOf("\n    steps:\n"));
  assert.match(
    settings,
    /^    concurrency:\n      group: auto-release\n      cancel-in-progress: false\n      queue: max$/m,
  );
  assert.match(settings, /^    needs: compatibility$/m);
  assert.match(settings, /needs.compatibility.result == 'success'/);
  assert.match(settings, /needs.compatibility.result == 'skipped' && inputs.recovery_run != ''/);
  assert.doesNotMatch(workflow.slice(workflow.indexOf("\n  downstream:\n")), /concurrency:/);
  const recovery = readWorkflow("publish-package");
  const concurrency = recovery.match(/^concurrency:\n(?:[ \t][^\n]*(?:\n|$)|\n)*/m)?.[0] ?? "";
  assert.match(concurrency, /^  group: auto-release$/m);
  assert.match(concurrency, /^  cancel-in-progress: false$/m);
  assert.match(concurrency, /^  queue: max$/m);
});

test("compatibility deadlines bound stalled tests without dropping either React peer", () => {
  const workflow = readWorkflow("react-package");
  const packageJob = workflow.slice(
    workflow.indexOf("\n  package:\n"),
    workflow.indexOf("\n  visual:\n"),
  );
  const settings = packageJob.slice(0, packageJob.indexOf("\n    steps:\n"));
  assert.match(settings, /^    timeout-minutes: 30$/m);
  assert.match(settings, /fail-fast: false/);
  assert.match(settings, /react: \[18, 19\]/);
  for (const [name, maximum] of [
    ["Run React behavior, package boundaries, and showcase tests", 5],
    ["Scan every built showcase page with axe in light and dark", 10],
    ["Run native browser behavior tests", 15],
    ["Run complete unit and release integration suite", 10],
  ]) {
    const step = packageJob
      .slice(packageJob.indexOf(`      - name: ${name}\n`))
      .split("\n      - ")[0];
    const minutes = Number(step.match(/^        timeout-minutes: (\d+)$/m)?.[1]);
    assert.ok(minutes > 0 && minutes <= maximum, `${name} must time out within ${maximum} minutes`);
    assert.match(
      step,
      /run: (?:node --test|npm test|npm run test:browser|npm run test:showcase-axe)/,
    );
  }
  const scripts = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  ).scripts;
  for (const script of ["test:browser", "test:showcase-axe"]) {
    assert.match(
      scripts[script],
      /^node --test --test-force-exit /,
      "a timed-out browser test must not keep its browser and server alive",
    );
  }
  for (const run of packageJob.match(/run: node --test [^\n]*browser-tests\/[^\n]*/g)) {
    assert.match(run, /--test-force-exit/, run);
  }
  const visual = workflow.slice(workflow.indexOf("\n  visual:\n"));
  assert.match(visual, /^    timeout-minutes: 15$/m);
  assert.match(visual, /^    needs: package$/m);
});

test("both React peers run the browser suite with the lockfile's Playwright", () => {
  const workflow = readWorkflow("react-package");
  const packageJob = workflow.slice(
    workflow.indexOf("\n  package:\n"),
    workflow.indexOf("\n  visual:\n"),
  );
  const step = (name) =>
    packageJob.slice(packageJob.indexOf(`      - name: ${name}\n`)).split("\n      - ")[0];
  const react18 = step("Use React 18 peers for source behavior and declarations");
  assert.match(react18, /packages\['node_modules\/playwright'\]\.version/);
  assert.match(react18, /npm install [^\n]*react@18\.3\.1[^\n]* "playwright@\$playwright"/);
  const confirm = step("Confirm the lockfile's Playwright version is installed");
  assert.doesNotMatch(
    confirm,
    /^        if:/m,
    "both React peers must confirm the installed Playwright",
  );
  assert.match(confirm, /if \(installed !== locked\) process\.exit\(1\)/);
  assert.ok(packageJob.indexOf(react18) < packageJob.indexOf(confirm));
  assert.match(confirm, /for \(const browser of \["chromium", "firefox", "webkit"\]\)/);
  assert.match(confirm, /existsSync\(executable\)/);
  assert.ok(packageJob.indexOf(confirm) < packageJob.indexOf("browser-tests/"));
});

test("compatibility jobs use the lockfile's Playwright image rather than installing browsers through apt", () => {
  const workflow = readWorkflow("react-package");
  const locked = JSON.parse(readFileSync(new URL("../package-lock.json", import.meta.url), "utf8"))
    .packages["node_modules/playwright"].version;
  const image = `mcr.microsoft.com/playwright:v${locked}-noble`;
  const packageJob = workflow.slice(
    workflow.indexOf("\n  package:\n"),
    workflow.indexOf("\n  visual:\n"),
  );
  const visual = workflow.slice(workflow.indexOf("\n  visual:\n"));
  assert.ok(
    packageJob.includes(
      `    container:\n      image: ${image}\n      options: --user 1001 --ipc=host\n`,
    ),
    "package",
  );
  assert.ok(
    visual.includes(`    container:\n      image: ${image}\n      options: --ipc=host\n`),
    "visual",
  );
  assert.ok(visual.includes(`      WM_VISUAL_ENV: playwright-${locked}-noble\n`));
  assert.doesNotMatch(workflow, /playwright install|install-deps|apt-get/);
});

test("release source selection checks compatibility evidence before switching to the exact selected SHA", () => {
  const release = readWorkflow("auto-release");
  const selection = release.slice(
    release.indexOf("      - name: Select the compatibility-verified release source"),
    release.indexOf("      - name: Install npm with trusted publishing support"),
  );
  assert.ok(selection.includes('source="$(node scripts/release-source.mjs)"'));
  assert.ok(selection.includes("git fetch --tags origin main"));
  assert.ok(
    selection.indexOf("node scripts/release-source.mjs") <
      selection.indexOf('git checkout --detach "$source"'),
  );
  assert.ok(selection.includes('git merge-base --is-ancestor "$source" origin/main'));
  assert.doesNotMatch(release, /git checkout --detach origin\/main/);
});

test("release and recovery jobs set up Node from the workflow revision before switching to an older source", () => {
  const release = readWorkflow("auto-release");
  const setup = release.indexOf(
    "      - uses: actions/setup-node@v4\n        with:\n          node-version-file: .nvmrc\n",
  );
  assert.ok(setup > release.indexOf("\n  release:\n"));
  assert.ok(
    setup < release.indexOf("      - name: Select the compatibility-verified release source"),
  );
  const publish = readWorkflow("publish-package");
  const job = publish.slice(publish.indexOf("\n  publish:\n"));
  const tagCheckout = job.indexOf(
    "          ref: ${{ inputs.verify_only && github.sha || inputs.release_tag }}",
  );
  assert.ok(tagCheckout > 0);
  for (const step of job
    .split(/^      - /m)
    .filter((step) => step.startsWith("uses: actions/setup-node@"))) {
    assert.ok(job.indexOf(step) < tagCheckout, step);
  }
});

test("covered sources exit successfully before installation or preparation and cannot publish or notify", () => {
  const workflow = readWorkflow("auto-release");
  const selection = workflow.slice(
    workflow.indexOf("      - name: Select the compatibility-verified release source"),
    workflow.indexOf("      - name: Install npm with trusted publishing support"),
  );
  assert.match(selection, /id: source/);
  assert.match(selection, /if \[ -z "\$source" \]; then\n            exit 0\n          fi/);
  const preparation = workflow.slice(
    workflow.indexOf("      - name: Install npm with trusted publishing support"),
    workflow.indexOf("      - name: Stage public packages"),
  );
  for (const step of preparation.split(/^      - /m).filter(Boolean)) {
    assert.match(step, /if: steps.source.outputs.proceed == 'true'/);
  }
  assert.match(workflow, /released: \$\{\{ steps.release.outputs.released \|\| 'false' \}\}/);
  const publication = workflow.slice(
    workflow.indexOf("      - name: Publish and verify"),
    workflow.indexOf("      - name: Seal and archive"),
  );
  assert.match(publication, /if: steps.release.outputs.projects != ''/);
  const downstream = workflow.slice(workflow.indexOf("\n  downstream:\n"));
  assert.match(downstream, /needs.release.outputs.theme_released == 'true'/);
});

test("release archives are sealed after publication and refreshed without workflow-token release events", () => {
  const release = readWorkflow("auto-release");
  assert.ok(
    release.indexOf("node scripts/release-publication.mjs") <
      release.indexOf("node scripts/release-documentation.mjs"),
  );
  assert.ok(
    release.indexOf("node scripts/release-documentation.mjs") <
      release.indexOf('node "$RUNNER_TEMP/release-push.mjs"'),
  );
  assert.ok(release.includes("node scripts/release-documentation.mjs --upload"));
  assert.doesNotMatch(release, /--clobber/);
  const deploy = readWorkflow("deploy-showcase-pages");
  assert.match(
    deploy,
    /workflow_run:\n    workflows: \["Auto Release", "CI"\]\n    types: \[completed\]\n    branches: \[main\]/,
  );
  assert.ok(
    deploy.includes(
      'if [ "${{ github.event_name }}" != "pull_request" ]; then\n            node scripts/stage-release-docs.mjs',
    ),
  );
});

test("downstream theme notifications wait for successful release completion and exclude other package releases", () => {
  const release = readWorkflow("auto-release");
  const downstream = release.slice(release.indexOf("\n  downstream:\n"));
  assert.match(downstream, /^    needs: release$/m);
  assert.match(
    downstream,
    /^    if: \$\{\{ !cancelled\(\) && needs.release.result == 'success' && needs.release.outputs.theme_released == 'true' \}\}$/m,
  );
  assert.doesNotMatch(downstream, /always\(\)/);
  assert.match(downstream, /uses: \.\/\.github\/workflows\/bump-downstream.yml/);
  assert.match(downstream, /version: \$\{\{ needs.release.outputs.version \}\}/);
  assert.match(downstream, /release_tag: \$\{\{ needs.release.outputs.tag \}\}/);
  assert.match(downstream, /^    secrets: inherit$/m);
  const workflow = readWorkflow("bump-downstream");
  assert.match(workflow, /release:\n    types: \[published\]/);
  assert.match(
    workflow,
    /^    if: github.event_name != 'release' \|\| startsWith\(github.event.release.tag_name, 'ui-theme@'\) \|\| startsWith\(github.event.release.tag_name, 'v'\)$/m,
  );
  assert.match(workflow, /github-token: \$\{\{ secrets.DOWNSTREAM_PAT \}\}/);
});

test("downstream dispatch preserves all consumers and sends the receiver contract without a live API call", async () => {
  const workflow = readWorkflow("bump-downstream");
  assert.match(workflow, /^    strategy:\n      fail-fast: false\n      matrix:/m);
  const recipients = [...workflow.matchAll(/^          - (wintermuted\/[^\n]+)$/gm)].map(
    (match) => match[1],
  );
  assert.deepEqual(recipients, [
    "wintermuted/cv",
    "wintermuted/sub-killer",
    "wintermuted/jsonresume-theme-wintermuted",
  ]);
  for (const recipient of recipients) {
    for (const releaseTag of ["ui-theme@1.2.3", "v1.2.3"]) {
      const rendered = workflow
        .replaceAll("${{ matrix.repo }}", recipient)
        .replaceAll("${{ steps.ver.outputs.version }}", "1.2.3")
        .replaceAll("${{ steps.ver.outputs.release_tag }}", releaseTag);
      const calls = [];
      await githubScript(rendered)({
        rest: { repos: { createDispatchEvent: async (payload) => calls.push(payload) } },
      });
      assert.deepEqual(calls, [
        {
          owner: "wintermuted",
          repo: recipient.split("/")[1],
          event_type: "ui-theme-release",
          client_payload: { version: "1.2.3", release_tag: releaseTag },
        },
      ]);
    }
  }
});

test("cleanup limits Pages and OIDC permissions to the publication job", () => {
  assert.match(cleanup, /^permissions: \{\}$/m);
  const publishStart = cleanup.indexOf("\n  publish:\n");
  assert.ok(publishStart > 0);
  const cleanupJob = cleanup.slice(cleanup.indexOf("\n  cleanup:\n"), publishStart);
  const publishJob = cleanup.slice(publishStart);
  assert.match(
    cleanupJob,
    /^    permissions:\n      contents: write\n      pull-requests: read\n/m,
  );
  assert.doesNotMatch(cleanupJob, /pages: write|id-token: write|actions: write/);
  assert.doesNotMatch(cleanupJob, /actions\/configure-pages/);
  assert.match(publishJob, /permissions:\n      pages: write\n      id-token: write/);
  assert.doesNotMatch(publishJob, /contents: write/);
  assert.ok(publishJob.includes("uses: actions/configure-pages@v5"));
  assert.ok(
    publishJob.indexOf("actions/configure-pages@v5") <
      publishJob.indexOf("actions/deploy-pages@v4"),
  );
});

test("cleanup uses only trusted relay completions or default-branch dispatches and gates mutation", () => {
  assert.match(
    cleanup,
    /workflow_run:\n    workflows: \["Pull Request Closed"\]\n    types: \[completed\]\n  workflow_dispatch:/,
  );
  assert.match(cleanup, /workflow_dispatch:\n    inputs:\n      pr_number:/);
  assert.doesNotMatch(cleanup, /^  pull_request(_target)?:/m);
  assert.match(
    cleanup,
    /^    if: github.ref == format\('refs\/heads\/\{0\}', github.event.repository.default_branch\) && \(github.event_name == 'workflow_dispatch' \|\| \(github.event.workflow_run.event == 'pull_request' && github.event.workflow_run.head_repository.full_name == github.repository\)\)$/m,
  );
  assert.match(
    cleanup,
    /uses: actions\/checkout@v4\n        with:\n          ref: \$\{\{ github.event.repository.default_branch \}\}/,
  );
  for (const name of [
    "Checkout",
    "Configure git identity",
    "Remove preview directory from gh-pages",
  ]) {
    const step = cleanup
      .slice(cleanup.indexOf(`      - name: ${name}\n`))
      .split("\n      - name: ")[0];
    assert.ok(step.includes("if: steps.validate.outputs.pr_number != ''"), name);
  }
  assert.doesNotMatch(
    removalStep,
    /github\.event\.(pull_request|workflow_run)|inputs\.pr_number|git push --force/,
  );
  assert.match(removalStep, /PR_NUMBER: \$\{\{ steps.validate.outputs.pr_number \}\}/);
  assert.doesNotMatch(cleanupScript, /\$\{\{/);
  assert.doesNotMatch(cleanup, /pull_request\.head|head_ref|npm |download-artifact|actions: write/);
  assert.ok(
    cleanup.indexOf("Verify closed pull request") < cleanup.indexOf("      - name: Checkout"),
  );
});

test("the close relay is unprivileged and only names the closed pull request", () => {
  const relay = readWorkflow("pull-request-closed");
  assert.match(relay, /^name: Pull Request Closed$/m);
  assert.match(
    relay,
    /^run-name: "Pull request #\$\{\{ github\.event\.pull_request\.number \}\} closed"$/m,
  );
  assert.match(relay, /^on:\n  pull_request:\n    types: \[closed\]\n    branches: \[main\]\n\n/m);
  assert.match(relay, /^permissions: \{\}$/m);
  const steps = relay.slice(relay.indexOf("    steps:\n"));
  assert.doesNotMatch(steps, /uses:|\$\{\{|secrets\./);
  assert.doesNotMatch(
    relay.replace(/^\s*#.*\n/gm, ""),
    /pull_request_target|workflow_run|actions\/checkout|upload-artifact/,
  );
});

test("cleanup validates numbers before API access and leaves open PRs untouched", async () => {
  const validate = githubScript(cleanup);
  for (const input of [
    "",
    "0",
    "-7",
    "7/../8",
    "7; echo unsafe",
    "7.0",
    "1e2",
    "9007199254740992",
  ]) {
    await assert.rejects(
      validate(
        { rest: { pulls: { get: () => assert.fail("Invalid input reached the API") } } },
        { payload: { inputs: { pr_number: input } } },
        {},
      ),
      /positive safe integer/,
    );
  }
  for (const state of ["open", "closed"]) {
    const outputs = [];
    const messages = [];
    await validate(
      {
        rest: {
          pulls: {
            get: async (args) => {
              assert.deepEqual(args, { owner: "owner", repo: "repo", pull_number: 7 });
              return { data: { state, merged: false } };
            },
          },
        },
      },
      { repo: { owner: "owner", repo: "repo" }, payload: { inputs: { pr_number: "7" } } },
      { setOutput: (...args) => outputs.push(args), info: (message) => messages.push(message) },
    );
    assert.deepEqual(outputs, state === "closed" ? [["pr_number", "7"]] : []);
    if (state === "open") assert.match(messages[0], /leaving its preview untouched/);
  }
  const relay = (overrides = {}) => ({
    event: "pull_request",
    display_title: "Pull request #7 closed",
    head_sha: "abc123",
    head_repository: { full_name: "owner/repo" },
    ...overrides,
  });
  const closedPull = {
    state: "closed",
    merged: true,
    head: { sha: "abc123", repo: { full_name: "owner/repo" } },
  };
  const eventOutputs = [];
  await validate(
    {
      rest: {
        pulls: {
          get: async ({ pull_number }) => {
            assert.equal(pull_number, 7);
            return { data: closedPull };
          },
        },
      },
    },
    { eventName: "workflow_run", repo: {}, payload: { workflow_run: relay() } },
    { setOutput: (...args) => eventOutputs.push(args) },
  );
  assert.deepEqual(eventOutputs, [["pr_number", "7"]]);
  for (const display_title of [
    "Pull request #0 closed",
    "Pull request #7; echo unsafe closed",
    "Pull request #7 reopened",
    "Cleanup",
  ]) {
    await assert.rejects(
      validate(
        { rest: { pulls: { get: () => assert.fail("Invalid relay title reached the API") } } },
        {
          eventName: "workflow_run",
          repo: {},
          payload: { workflow_run: relay({ display_title }) },
        },
        {},
      ),
      /positive safe integer/,
    );
  }
  for (const spoofed of [{ head_sha: "other" }, { head_repository: { full_name: "fork/repo" } }]) {
    await assert.rejects(
      validate(
        { rest: { pulls: { get: async () => ({ data: closedPull }) } } },
        { eventName: "workflow_run", repo: {}, payload: { workflow_run: relay(spoofed) } },
        { setOutput: () => assert.fail("A relay for another head authorized cleanup") },
      ),
      /does not match the head of PR #7/,
    );
  }
  const reopened = [];
  await validate(
    {
      rest: {
        pulls: {
          get: async () => ({ data: { ...closedPull, state: "open", head: { sha: "newer" } } }),
        },
      },
    },
    { eventName: "workflow_run", repo: {}, payload: { workflow_run: relay() } },
    {
      setOutput: () => assert.fail("A reopened PR lost its preview"),
      info: (message) => reopened.push(message),
    },
  );
  assert.match(reopened[0], /leaving its preview untouched/);
  await assert.rejects(
    validate(
      {
        rest: {
          pulls: {
            get: async () => {
              throw new Error("API unavailable");
            },
          },
        },
      },
      { payload: { inputs: { pr_number: "7" } } },
      { setOutput: () => assert.fail("API failure authorized cleanup") },
    ),
    /API unavailable/,
  );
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
  assert.match(
    cleanup,
    /artifact_name: \$\{\{ format\('github-pages-\{0\}', github\.run_attempt\) \}\}/,
  );
  assert.match(cleanup, /name: github-pages-\$\{\{ github\.run_attempt \}\}/);
  assert.match(cleanup, /artifact_name: \$\{\{ needs\.cleanup\.outputs\.artifact_name \}\}/);
  assert.ok(
    cleanup.includes(
      "- name: Upload cleaned Pages artifact\n        if: steps.remove.outputs.ready == 'true'",
    ),
  );
});

test("cleanup skips Pages publication only when the gh-pages branch does not exist", (t) => {
  const { cwd, run } = fixture(t, false);
  assert.equal(run(), "");
  assert.ok(!existsSync(join(cwd, "gh-pages-out")));
});
