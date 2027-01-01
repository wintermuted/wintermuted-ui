import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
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
import { delimiter, dirname, join } from "node:path";
import { test } from "node:test";
import { buildMovedSite } from "./build-moved-site.mjs";

const readWorkflow = (name) =>
  readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), "utf8").replaceAll(
    "\r\n",
    "\n",
  );
const moved = readWorkflow("publish-moved-notice");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
function githubScript(workflow) {
  const script = workflow
    .match(/^          script: \|\n((?: {12}[^\n]*(?:\n|$)|\n)*)/m)[1]
    .replace(/^ {12}/gm, "");
  return new AsyncFunction("github", "context", "core", script);
}
const workflowNames = readdirSync(new URL("../.github/workflows/", import.meta.url))
  .filter((file) => file.endsWith(".yml"))
  .map((file) => file.slice(0, -".yml".length));
const triggers = (workflow) =>
  workflow.slice(
    workflow.indexOf("\non:\n"),
    workflow.search(/\n(?:permissions|concurrency|jobs):/),
  );
// One job of a workflow, from its id to the next job.
function workflowJob(name, id) {
  const jobs = `\n${readWorkflow(name).split("\njobs:\n")[1]}`;
  const start = jobs.indexOf(`\n  ${id}:\n`);
  assert.ok(start >= 0, id);
  const next = jobs.slice(start + 1).search(/\n  [\w-]+:\n/);
  return next < 0 ? jobs.slice(start) : jobs.slice(start, start + 1 + next);
}
const deployJob = (id) => workflowJob("deploy-showcase-pages", id);
// The site job's "Assemble the site" script, unindented.
function assembly() {
  const site = deployJob("site");
  return site
    .slice(site.indexOf("        id: assemble\n"))
    .match(/^        run: \|\n((?: {10}[^\n]*\n|\n)*)/m)[1]
    .replace(/^ {10}/gm, "");
}
const rootManifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("CI runs on pull requests, main and nightly with an event-specific required validation lane", () => {
  const workflow = readWorkflow("ci");
  const on = triggers(workflow);
  assert.match(on, /^  pull_request:\n/m);
  assert.match(on, /^  push:\n    branches: \[main\]\n/m);
  assert.match(on, /^  schedule:\n    - cron: ["']0 9 \* \* \*["']\n/m);
  assert.doesNotMatch(on, /paths/);
  const compatibility = workflowJob("ci", "compatibility");
  assert.match(
    compatibility,
    /if: \$\{\{ github\.event_name == 'push'.*github\.event_name == 'schedule'.*refs\/heads\/main'/,
  );
  const focused = workflowJob("ci", "focused-pr-checks");
  assert.match(focused, /github\.event_name == 'pull_request'/);
  assert.match(focused, /github\.event_name == 'workflow_dispatch'.*refs\/heads\/main/);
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
  assert.match(gate, /REQUIRED_LANE: \$\{\{ .*'focused-pr-checks'.*'compatibility' \}\}/);
  assert.match(gate, /required_result" != "success"/);
  assert.ok(gate.includes('select(.value.result != "success" and .value.result != "skipped")'));
  for (const name of ["lint", "react-package", "react-pr-checks", "package-sizes"]) {
    assert.ok(workflow.includes(`    uses: ./.github/workflows/${name}.yml\n`), name);
  }
});

test("CI runs the five standard scripts the root package defines", () => {
  const ci = ["ci", "lint", "react-package", "react-pr-checks"].map(readWorkflow).join("\n");
  for (const name of ["lint", "format:check", "typecheck", "test", "build"]) {
    assert.ok(rootManifest.scripts[name], name);
    assert.match(ci, new RegExp(`\\bnpm (?:run )?${name}\\n`), name);
  }
});

test("CI's reusable workflows have no push or pull request triggers or concurrency of their own", () => {
  for (const name of ["lint", "react-package", "react-pr-checks", "package-sizes"]) {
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

test("the moved notice, the release import and the Cloudflare deploy each queue pending runs instead of replacing them", () => {
  assert.match(
    moved,
    /^concurrency:\n  group: pages\n  cancel-in-progress: false\n  queue: max\n/m,
  );
  for (const [id, group] of [
    ["releases", "release-docs"],
    ["cloudflare", "cloudflare"],
  ]) {
    const settings = deployJob(id).split("\n    steps:\n")[0];
    assert.match(
      settings,
      new RegExp(
        `^    concurrency:\\n      group: ${group}\\n      cancel-in-progress: false\\n      queue: max$`,
        "m",
      ),
      id,
    );
  }
  // Nothing in the deploy publishes to Pages, so it doesn't share the moved notice's queue.
  assert.doesNotMatch(readWorkflow("deploy-showcase-pages"), /group: pages/);
});

test("only the moved notice deploys to GitHub Pages or pushes to gh-pages", () => {
  const publishers = workflowNames.filter((name) =>
    /actions\/upload-pages-artifact@|actions\/deploy-pages@|refs\/heads\/gh-pages/.test(
      readWorkflow(name),
    ),
  );
  assert.deepEqual(publishers, ["publish-moved-notice"]);
  assert.deepEqual(
    workflowNames.filter((name) => /^  group: pages$/m.test(readWorkflow(name))),
    ["publish-moved-notice"],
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
      workflow: workflow.match(/^name: (.+)$/m)[1],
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
  // never cancelled when the next arrives; the releases and cloudflare jobs' queues run them in order.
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

test("only the releases job can push and only the cloudflare job holds the token, and neither runs npm", () => {
  const workflow = readWorkflow("deploy-showcase-pages");
  assert.match(workflow, /^permissions: \{\}$/m);
  assert.deepEqual(
    [...workflow.split("\njobs:\n")[1].matchAll(/^  ([\w-]+):$/gm)].map((match) => match[1]),
    ["releases", "site", "cloudflare", "cloudflare-health"],
  );
  const permissions = (id) =>
    deployJob(id).match(/^    permissions:(?: \{\}|\n((?:      [^\n]*\n)+))/m)[1] ?? "";
  assert.equal(permissions("releases"), "      contents: write\n");
  assert.equal(permissions("site"), "      actions: read\n      contents: read\n");
  assert.equal(permissions("cloudflare"), "      actions: read\n      contents: read\n");
  assert.equal(permissions("cloudflare-health"), "");
  for (const [id, needs] of [
    ["site", "releases"],
    ["cloudflare", "site"],
    ["cloudflare-health", "cloudflare"],
  ])
    assert.match(deployJob(id), new RegExp(`^    needs: ${needs}$`, "m"), id);
  // The write token imports releases with Node's built-in modules only.
  const releases = deployJob("releases");
  assert.doesNotMatch(releases.replace(/^\s*#.*\n/gm, ""), /\bnpm\b|npx|secrets\.CLOUDFLARE/);
  assert.match(releases, /^        run: node scripts\/stage-release-docs\.mjs --publish$/m);
  assert.match(releases, /^          ref: refs\/heads\/main$/m);
  assert.doesNotMatch(
    workflow.replace(/^\s*#.*\n/gm, ""),
    /actions\/(?:configure-pages|upload-pages-artifact|deploy-pages)@|gh-pages/,
  );
});

test("production builds main's current commit even when an older run starts last", () => {
  const site = deployJob("site");
  const checkout = site
    .slice(site.indexOf("        uses: actions/checkout@v4"))
    .split("\n      - ")[0];
  assert.ok(
    checkout.includes("ref: ${{ github.event_name != 'pull_request' && 'refs/heads/main' || '' }}"),
  );
  assert.ok(site.includes('echo "revision=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"'));
  assert.match(site, /^      revision: \$\{\{ steps\.assemble\.outputs\.revision \}\}$/m);
  assert.doesNotMatch(readWorkflow("deploy-showcase-pages"), /\$\{\{ github\.sha \}\}/);
});

test("Cloudflare deploys only main's head with every stored release, in the run's latest attempt", (t) => {
  const job = deployJob("cloudflare");
  assert.match(job, /^ {10}REVISION: \$\{\{ needs\.site\.outputs\.revision \}\}$/m);
  assert.match(job, /^ {10}RELEASES: \$\{\{ needs\.site\.outputs\.releases \}\}$/m);
  const steps = job.split("\n      - ").slice(1);
  const current = steps.findIndex((step) => /^        id: current$/m.test(step));
  const script = `${steps[current]}\n`
    .match(/^        run: \|\n((?: {10}[^\n]*\n|\n)*)/m)[1]
    .replace(/^ {10}/gm, "");
  for (const step of steps.slice(current + 1))
    assert.match(step, /^(?: {8})?if: steps\.current\.outputs\.current == 'true'$/m, step);
  const directory = mkdtempSync(join(tmpdir(), "wm-cloudflare-current-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  writeFileSync(
    join(directory, "gh"),
    '#!/bin/sh\ncase "$*" in\n  *heads/main*) echo "$MAIN" ;;\n  *heads/release-docs*) echo "$STORE" ;;\n  "run view"*) echo "$ATTEMPT" ;;\n  *) exit 1 ;;\nesac\n',
    { mode: 0o755 },
  );
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => key.toUpperCase() !== "PATH"),
  );
  const run = (overrides) => {
    const output = join(directory, "output");
    writeFileSync(output, "");
    execFileSync("bash", ["-e", "-o", "pipefail", "-c", script], {
      env: {
        ...env,
        PATH: `${directory}${delimiter}${process.env.PATH}`,
        GITHUB_OUTPUT: output,
        REVISION: "a1",
        RELEASES: "b1",
        RUN_ATTEMPT: "2",
        MAIN: "a1",
        STORE: "b1",
        ATTEMPT: "2",
        ...overrides,
      },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return readFileSync(output, "utf8");
  };
  assert.equal(run({}), "current=true\n");
  // A newer commit on main, a release another run added since this site read the store, or a
  // later attempt of this run: that run deploys instead.
  for (const overrides of [{ MAIN: "a2" }, { STORE: "b2" }, { ATTEMPT: "3" }])
    assert.equal(run(overrides), "current=false\n", JSON.stringify(overrides));
});

// Runs one of the deploy workflow's bash scripts in `directory`.
function runScript(script, directory, env = {}) {
  return spawnSync("bash", ["-e", "-o", "pipefail", "-c", script], {
    cwd: directory,
    env: { ...process.env, ...env },
    encoding: "utf8",
  });
}
// A step's `run: |` script, unindented.
const stepScript = (step) =>
  `${step}\n`.match(/^        run: \|\n((?: {10}[^\n]*\n|\n)*)/m)[1].replace(/^ {10}/gm, "");

// A shallow clone dates every file to the newest commit, so the sitemap would leave lastmod out.
test("the site job writes robots.txt and the sitemap from the full history, once releases/ is staged, and checks them", (t) => {
  const site = deployJob("site");
  const steps = site.split("\n      - ").slice(1);
  const index = (text) => steps.findIndex((step) => step.includes(text));
  assert.match(steps[index("uses: actions/checkout@v4")], /^          fetch-depth: 0$/m);
  assert.match(site, /^      - run: node --test .* scripts\/search-files\.test\.mjs$/m);
  const write = index("name: Write robots.txt and the sitemap");
  const check = index("name: Check robots.txt and the sitemap");
  assert.ok(index("id: assemble") < write && write < check && check < index("Upload the site"));
  assert.match(steps[write], /^        run: node scripts\/search-files\.mjs dist\/site$/m);
  assert.ok(assembly().indexOf("stage-release-docs.mjs") > 0);

  const directory = mkdtempSync(join(tmpdir(), "wm-search-files-check-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const address = "https://wintermuted-ui.jnyeholt.io/";
  const files = {
    "robots.txt": `User-agent: *\nAllow: /\n\nSitemap: ${address}sitemap.xml\n`,
    "sitemap.xml": `<urlset>\n  <url>\n    <loc>${address}showcase/</loc>\n    <lastmod>2026-12-29T11:01:03-08:00</lastmod>\n  </url>\n</urlset>\n`,
  };
  const run = (changes) => {
    mkdirSync(join(directory, "dist/site"), { recursive: true });
    for (const [file, text] of Object.entries({ ...files, ...changes }))
      writeFileSync(join(directory, "dist/site", file), text);
    return runScript(stepScript(steps[check]), directory, { SITE_URL: address });
  };
  assert.equal(run({}).status, 0);
  for (const [changes, error] of [
    [{ "robots.txt": "User-agent: *\nAllow: /\n" }, "robots.txt doesn't name"],
    [{ "sitemap.xml": files["sitemap.xml"].replace("showcase/", "") }, "doesn't list"],
    [{ "sitemap.xml": files["sitemap.xml"].replace(/ *<lastmod>.*\n/, "") }, "has no lastmod"],
  ]) {
    const { status, stdout } = run(changes);
    assert.equal(status, 1, error);
    assert.ok(
      stdout.split("\n").some((line) => line.startsWith("::error::") && line.includes(error)),
      stdout,
    );
  }
});

test("the health check needs robots.txt and the sitemap at the new address, as text and XML", (t) => {
  const health = deployJob("cloudflare-health");
  assert.match(health, /^ {10}check robots\.txt "Sitemap: \$\{SITE\}sitemap\.xml" text\/plain$/m);
  assert.match(
    health,
    /^ {10}check sitemap\.xml "<loc>\$\{SITE\}showcase\/<\/loc>" application\/xml$/m,
  );
  const directory = mkdtempSync(join(tmpdir(), "wm-cloudflare-health-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const address = "https://wintermuted-ui.jnyeholt.io/";
  // Functions, which bash runs before anything on PATH, so the check never reaches the network.
  // curl serves the files in site/, typed by extension, and XML_TYPE overrides the sitemap's type.
  const fakes = [
    "curl() {",
    '  local out="" url="" path type',
    '  while [ $# -gt 0 ]; do case "$1" in -o) out="$2"; shift ;; -w) shift ;; -*) ;; *) url="$1" ;; esac; shift; done',
    '  path="${url#"$SITE"}"',
    '  case "$path" in ""|*/) path="${path}index.html" ;; esac',
    '  if [ ! -f "site/$path" ]; then : > "$out"; printf "404 text/html"; return 0; fi',
    '  cp "site/$path" "$out"',
    '  case "$path" in *.txt) type="text/plain; charset=utf-8" ;; *.xml) type="${XML_TYPE:-application/xml}" ;; *.json) type=application/json ;; *) type=text/html ;; esac',
    '  printf "200 %s" "$type"',
    "}",
    "sleep() { :; }",
    "",
  ].join("\n");
  const pages = {
    "index.html": '<a href="./showcase/">',
    "showcase/index.html": `<meta property="og:url" content="${address}showcase/" />`,
    "storybook/index.json": '{"entries":{}}',
    "coverage/lines.json": '{"label":"React unit lines"}',
    "badges/accessibility.json": '{"label":"WCAG 2.2 AA checks"}',
    "releases/index.json": '{"snapshots":[]}',
    "robots.txt": `User-agent: *\nSitemap: ${address}sitemap.xml\n`,
    "sitemap.xml": `<urlset><url><loc>${address}showcase/</loc></url></urlset>\n`,
  };
  const run = (served, env = {}) => {
    rmSync(join(directory, "site"), { recursive: true, force: true });
    for (const [file, text] of Object.entries(served)) {
      mkdirSync(dirname(join(directory, "site", file)), { recursive: true });
      writeFileSync(join(directory, "site", file), text);
    }
    return runScript(fakes + stepScript(health), directory, { SITE: address, ...env });
  };
  const passed = run(pages);
  assert.equal(passed.status, 0, passed.stdout + passed.stderr);
  const withoutRobots = Object.fromEntries(
    Object.entries(pages).filter(([file]) => file !== "robots.txt"),
  );
  for (const [served, env, error] of [
    [withoutRobots, {}, `${address}robots.txt didn't return 200 as text/plain with Sitemap:`],
    [
      pages,
      { XML_TYPE: "text/html" },
      `${address}sitemap.xml didn't return 200 as application/xml`,
    ],
  ]) {
    const { status, stdout } = run(served, env);
    assert.equal(status, 1, stdout);
    assert.ok(stdout.includes(`::error::${error}`), stdout);
  }
});

test("Cloudflare previews publish the deploy workflow's site artifact from wrangler.jsonc's assets directory", () => {
  const deploy = readWorkflow("deploy-showcase-pages");
  const preview = readWorkflow("cloudflare-preview");
  const assets = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8").match(
    /^\s+"directory": "\.\/([^"]+)",$/m,
  )[1];
  assert.match(
    preview,
    new RegExp(`^    workflows: \\[${deploy.match(/^name: (.+)$/m)[1]}\\]$`, "m"),
  );
  const site = deployJob("site");
  const upload = site.slice(site.indexOf("      - name: Upload the site\n"));
  const artifact = upload.match(/^          name: ([\w-]+) #/m)[1];
  assert.match(upload, new RegExp(`^          path: ${assets} #`, "m"));
  assert.match(preview, new RegExp(`^      SITE_ARTIFACT: ${artifact} #`, "m"));
  assert.match(preview, new RegExp(`^          path: ${assets} #`, "m"));
  const cloudflare = deployJob("cloudflare");
  const download = cloudflare.slice(cloudflare.indexOf("uses: actions/download-artifact@"));
  assert.match(download, new RegExp(`^          name: ${artifact} #`, "m"));
  assert.match(download, new RegExp(`^          path: ${assets} #`, "m"));
  // A pull request's previews and its cleanup run one at a time, in order.
  for (const [workflow, number] of [
    [preview, "github.event.workflow_run.pull_requests[0].number"],
    [readWorkflow("cloudflare-preview-cleanup"), "github.event.pull_request.number"],
  ])
    assert.ok(
      workflow.includes(
        `    concurrency:\n      group: cloudflare-preview-\${{ ${number} }}\n      cancel-in-progress: false\n      queue: max\n`,
      ),
      number,
    );
});

test("only jobs in the cloudflare environment read the Cloudflare token, with only Wrangler's files checked out", () => {
  const checked = [];
  for (const name of workflowNames) {
    const jobs =
      readWorkflow(name)
        .split("\njobs:\n")[1]
        ?.split(/\n(?= {2}[\w-]+:\n)/) ?? [];
    for (const job of jobs) {
      if (!job.includes("secrets.CLOUDFLARE_API_TOKEN")) continue;
      assert.match(job, /^ {4}environment:(?: cloudflare|\n {6}name: cloudflare)$/m, name);
      assert.doesNotMatch(job, /\bnpm (?:ci|install|run)\b/, name);
      assert.ok(
        job.includes(
          "          sparse-checkout: |\n            wrangler.jsonc\n            package-lock.json\n            .nvmrc\n          sparse-checkout-cone-mode: false\n          persist-credentials: false\n",
        ),
        name,
      );
      assert.equal(job.match(/uses: actions\/checkout@/g).length, 1, name);
      checked.push(name);
    }
  }
  assert.deepEqual(checked.sort(), [
    "cloudflare-preview",
    "cloudflare-preview-cleanup",
    "deploy-showcase-pages",
  ]);
});

test("the site publishes measured coverage, in production and in previews", () => {
  const workflow = readWorkflow("deploy-showcase-pages");
  assert.ok(
    workflow.indexOf("npm run test:coverage") < workflow.indexOf("node scripts/stage-pages.mjs"),
  );
  assert.match(
    workflow,
    /name: react-unit-coverage\n\s+path: coverage\n\s+if-no-files-found: error/,
  );
  assert.ok(
    assembly().startsWith("node scripts/stage-pages.mjs\ncp -R coverage dist/site/coverage\n"),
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

test("the deploy builds only main or pull requests, and deploys only main", () => {
  const releases = deployJob("releases").split("\n    steps:\n")[0];
  assert.match(
    releases,
    /\(github\.event_name == 'workflow_dispatch' && github\.ref == 'refs\/heads\/main'\) \|\|/,
  );
  assert.match(
    releases,
    /github\.event_name == 'workflow_run' && github\.event\.workflow_run\.head_repository\.full_name == github\.repository && \(/,
  );
  assert.match(
    releases,
    /github\.event\.workflow_run\.name == 'Auto Release' && github\.event\.workflow_run\.conclusion == 'success'/,
  );
  // CI deploys after main's push and scheduled runs, failed ones included, but never a cancelled
  // run or a PR's. The repository and conclusion checks still guard the broader event allowlist.
  assert.match(
    releases,
    /github\.event\.workflow_run\.name == 'CI' &&\n\s+\(github\.event\.workflow_run\.event == 'push' \|\| github\.event\.workflow_run\.event == 'schedule'\) &&\n\s+\(github\.event\.workflow_run\.conclusion == 'success' \|\| github\.event\.workflow_run\.conclusion == 'failure'\)/,
  );
  assert.doesNotMatch(releases, /pull_request/);
  // The site builds after the releases job for production, and without it only for a pull request.
  assert.match(
    deployJob("site"),
    /^    if: \$\{\{ !cancelled\(\) && \(needs\.releases\.result == 'success' \|\| \(github\.event_name == 'pull_request' && needs\.releases\.result == 'skipped'\)\) \}\}$/m,
  );
  assert.match(
    deployJob("cloudflare"),
    /^    if: \$\{\{ !cancelled\(\) && needs\.site\.result == 'success' && needs\.site\.outputs\.revision != '' && github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/main' \}\}$/m,
  );
  assert.doesNotMatch(readWorkflow("deploy-showcase-pages"), /always\(\)/);
  // A production deploy may only skip itself, when its badge source says another run deploys
  // instead or that no scan describes the commit it builds.
  const upload = deployJob("site")
    .slice(deployJob("site").indexOf("      - name: Upload the site\n"))
    .split("\n      - ")[0];
  assert.deepEqual(upload.match(/^        if: .*$/gm), [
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
  const steps = deployJob("site").split("\n      - ").slice(1);
  const index = (text) => steps.findIndex((step) => step.includes(text));
  const source = steps[index("run: node scripts/pages-badge-source.mjs")];
  assert.match(source, /^        id: source$/m);
  assert.match(source, /^        if: github\.event_name != 'pull_request'$/m);
  const download = steps[index("name: wcag-checks-badge")];
  assert.match(download, /^        continue-on-error: true$/m);
  assert.match(download, /^          run-id: \$\{\{ steps\.source\.outputs\.run_id \}\}$/m);
  // Every step from the build to publication skips when the source step says another run deploys.
  for (const step of steps.slice(index("npm ci"), index("name: Upload the site") + 1)) {
    if (/if: github\.event_name == 'pull_request'/.test(step)) continue;
    assert.ok(step.includes("if: steps.source.outputs.proceed != 'false'"), step.split("\n")[0]);
  }
  assert.ok(index("run: node scripts/pages-badge-source.mjs") < index("npm ci"));
  // Production gets the badge after staging replaces the old site. Previews have none.
  assert.ok(
    assembly().includes(
      'if [ "$EVENT_NAME" != "pull_request" ]; then\n' +
        '  # The badge from the CI run chosen above, or "failing · no scans ran" when it\'s missing.\n' +
        "  node scripts/showcase-axe-badge.mjs --stage wcag-badge/accessibility.json --out dist/site/badges/accessibility.json\nfi\n",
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
  assert.match(
    job,
    /^    if: \$\{\{ always\(\) && needs\.compatibility\.result != 'skipped' \}\}$/m,
  );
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
  assert.match(job, /^        if: \$\{\{ !cancelled\(\) \}\}$/m);
});

test("the focused PR workflow retains build, browser and accessibility checks", () => {
  const workflow = readWorkflow("react-pr-checks");
  assert.match(triggers(workflow), /^  workflow_call:\n/m);
  for (const command of [
    "npm run build",
    "npm run typecheck",
    "npm run test:storybook",
    "npm run test:browser",
    "npm run test:showcase-axe",
    "npm run test:showcase-palettes",
  ]) {
    assert.ok(workflow.includes(`run: ${command}\n`), command);
  }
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

test("the published check reads the release-docs branch's copy of releases/, not the live site", () => {
  const packageJob = workflowJob("react-package", "package");
  const step = (name) => {
    const start = packageJob.indexOf(`      - name: ${name}\n`);
    assert.ok(start >= 0, name);
    return { start, text: packageJob.slice(start).split("\n      - ")[0] };
  };
  const stage = step("Stage the released documentation from the release-docs branch");
  const check = step(
    "Verify pinned published packages in an isolated rendered, declaration and bundler consumer",
  );
  assert.ok(stage.start < check.start, "releases/ must be staged before the check reads it");
  assert.match(stage.text, /^        if: matrix\.react == 19$/m);
  assert.match(stage.text, /^        run: node scripts\/stage-release-docs\.mjs$/m);
  assert.match(check.text, /^          WM_RELEASE_DOCS: dist\/site\/releases$/m);
  assert.match(check.text, /^        run: npm run test:consumers -- --published$/m);
  const consumers = readFileSync(new URL("../tests/consumers.mjs", import.meta.url), "utf8");
  assert.match(consumers, /releaseDocs: process\.env\.WM_RELEASE_DOCS,/);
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
      release.indexOf('node "$RUNNER_TEMP/release-push.mjs"\n'),
  );
  assert.ok(release.includes("node scripts/release-documentation.mjs --upload"));
  assert.doesNotMatch(release, /--clobber/);
  const deploy = readWorkflow("deploy-showcase-pages");
  assert.match(
    deploy,
    /workflow_run:\n    workflows: \["Auto Release", "CI"\]\n    types: \[completed\]\n    branches: \[main\]/,
  );
  // The releases job adds new releases to the store; every site, previews included, then reads it.
  assert.match(deployJob("releases"), /run: node scripts\/stage-release-docs\.mjs --publish$/m);
  assert.match(assembly(), /^fi\nnode scripts\/stage-release-docs\.mjs\n/m);
  assert.match(
    deployJob("site"),
    /^      releases: \$\{\{ steps\.assemble\.outputs\.releases \}\}$/m,
  );
});

test("the release checks its merge into main after preserving it and before any npm publication", () => {
  const release = readWorkflow("auto-release");
  const step = release
    .slice(release.indexOf("      - name: Check the prepared release merges into main"))
    .split("\n      - ")[0];
  assert.match(step, /^        if: steps\.release\.outputs\.released == 'true'$/m);
  assert.match(step, /^        run: node "\$RUNNER_TEMP\/release-push\.mjs" --check$/m);
  const check = release.indexOf(step);
  assert.ok(release.indexOf("git bundle create .nx/release.bundle") < check);
  assert.ok(release.indexOf("          name: prepared-release\n") < check);
  assert.ok(check < release.indexOf("node scripts/release-publication.mjs"));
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

const replaceScript = moved
  .slice(moved.indexOf("\n        id: replace\n"))
  .match(/^        run: \|\n((?: {10}[^\n]*\n|\n)*)/m)[1]
  .replace(/^ {10}/gm, "");
const movedTo = "https://docs.example.test/";
// The old site on gh-pages, with a pull request preview left on it.
const pagesFiles = [
  ".nojekyll",
  "index.html",
  "404.html",
  "showcase/index.html",
  "showcase/llms.txt",
  "showcase/assets/app.js",
  "badges/accessibility.json",
  "releases/.nojekyll",
  "releases/llms.txt",
  "releases/index.json",
  "releases/showcase-1.0.0/showcase/index.html",
  "previews/pr-7/showcase/index.html",
];

// gh-pages holds the old site, and the build job's notices are in the source checkout's moved/.
function movedFixture(t) {
  const root = mkdtempSync(join(tmpdir(), "wm-moved-notice-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, "source");
  const old = join(root, "old-site");
  mkdirSync(cwd);
  const git = (...args) =>
    execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const originGit = (...args) => git("--git-dir", join(root, "origin.git"), ...args);
  git("init", "--bare", "--quiet", join(root, "origin.git"));
  git("init", "--quiet");
  git("config", "user.name", "Pages test");
  git("config", "user.email", "pages-test@example.invalid");
  git("remote", "add", "origin", join(root, "origin.git"));
  for (const file of pagesFiles) {
    for (const directory of [cwd, old]) {
      mkdirSync(dirname(join(directory, file)), { recursive: true });
      writeFileSync(join(directory, file), file);
    }
  }
  git("add", ".");
  git("commit", "--quiet", "-m", "fixture");
  git("push", "--quiet", "origin", "HEAD:refs/heads/gh-pages");
  buildMovedSite({
    oldSiteDir: old,
    outDir: join(cwd, "moved"),
    siteUrl: "https://wintermuted.github.io/wintermuted-ui/",
    movedTo,
  });
  const run = (env = {}) =>
    execFileSync("bash", ["-e", "-o", "pipefail", "-c", replaceScript], {
      cwd,
      env: { ...process.env, MOVED_TO: movedTo, ...env },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  return { cwd, git, originGit, run };
}

test("the moved notice runs by hand from main in the Pages queue, and only its publish job can deploy", () => {
  assert.equal(triggers(moved), "\non:\n  workflow_dispatch:\n");
  assert.match(moved, /^permissions: \{\}$/m);
  assert.match(
    moved,
    /^concurrency:\n  group: pages\n  cancel-in-progress: false\n  queue: max\n/m,
  );
  const build = workflowJob("publish-moved-notice", "build");
  const replace = workflowJob("publish-moved-notice", "replace");
  const publish = workflowJob("publish-moved-notice", "publish");
  assert.match(
    build,
    /^    if: github.ref == format\('refs\/heads\/\{0\}', github.event.repository.default_branch\)$/m,
  );
  assert.match(build, /^    permissions:\n      contents: read\n      pages: read\n    outputs:/m);
  assert.equal(build.match(/persist-credentials: false/g).length, 2);
  assert.match(build, /run: \|\n          node scripts\/build-moved-site.mjs old-site moved\n/);
  assert.match(build, /include-hidden-files: true/);
  // The job that can push runs no repository script, only the copy the step below tests.
  assert.match(replace, /^    needs: build\n/m);
  assert.match(replace, /^    permissions:\n      contents: write\n    steps:/m);
  assert.doesNotMatch(replace, /node |scripts\/|--force/);
  assert.match(publish, /^    needs: \[build, replace\]\n/m);
  assert.match(
    publish,
    /^    permissions:\n      pages: write\n      id-token: write\n    environment:/m,
  );
  assert.doesNotMatch(moved, /npm |pull_request|workflow_run|secrets\./);
  assert.equal(moved.match(/actions\/deploy-pages@v4/g).length, 1);
  assert.ok(publish.includes("actions/deploy-pages@v4"));
  assert.ok(publish.includes('status=$(curl -s -o body -w "%{http_code}" "$url" || true)'));
});

test("the moved notice replaces everything on gh-pages but releases/, leaves no preview, and a second run changes nothing", (t) => {
  const { git, originGit, run } = movedFixture(t);
  const before = originGit("rev-parse", "gh-pages");
  const releases = originGit("rev-parse", "gh-pages:releases");
  run();
  const after = originGit("rev-parse", "gh-pages");
  assert.notEqual(after, before);
  assert.equal(originGit("rev-parse", "gh-pages^"), before);
  assert.equal(originGit("rev-parse", "gh-pages:releases"), releases);
  assert.equal(
    originGit("log", "-1", "--format=%s", "gh-pages"),
    `Replace the site with a notice that it has moved to ${movedTo}`,
  );
  assert.deepEqual(originGit("ls-tree", "-r", "--name-only", "gh-pages").split("\n").sort(), [
    ".nojekyll",
    "404.html",
    "index.html",
    "releases/.nojekyll",
    "releases/index.json",
    "releases/llms.txt",
    "releases/showcase-1.0.0/showcase/index.html",
    "showcase/index.html",
    "showcase/llms.txt",
    "showcase/logo.png",
    "showcase/wintermuted-ui.svg",
  ]);
  assert.match(originGit("show", "gh-pages:showcase/index.html"), /Wintermuted UI has moved/);
  assert.match(
    originGit("show", "gh-pages:404.html"),
    /Page not found \| Wintermuted UI has moved/,
  );

  git("worktree", "remove", "--force", "gh-pages-out");
  assert.match(run(), /gh-pages already shows the notices\./);
  assert.equal(originGit("rev-parse", "gh-pages"), after);
});

test("the moved notice stops before pushing when it would change releases/ or keep a preview", (t) => {
  const { cwd, git, originGit, run } = movedFixture(t);
  const before = originGit("rev-parse", "gh-pages");
  for (const [file, message] of [
    ["releases/llms.txt", /releases\/ would change/],
    ["releases/showcase-2.0.0/showcase/index.html", /releases\/ would change/],
    ["previews/pr-7/showcase/index.html", /preview would stay/],
    ["pr-preview/pr-8/index.html", /preview would stay/],
  ]) {
    mkdirSync(dirname(join(cwd, "moved", file)), { recursive: true });
    writeFileSync(join(cwd, "moved", file), "changed");
    assert.throws(
      () => run(),
      (error) => message.test(error.stdout),
      file,
    );
    assert.equal(originGit("rev-parse", "gh-pages"), before, file);
    // The builder writes none of these folders, so removing one restores its notices.
    rmSync(join(cwd, "moved", file.split("/")[0]), { recursive: true });
    git("worktree", "remove", "--force", "gh-pages-out");
  }
  assert.throws(() => run({ MOVED_TO: "" }), /named no new address/);
  assert.equal(originGit("rev-parse", "gh-pages"), before);
});
