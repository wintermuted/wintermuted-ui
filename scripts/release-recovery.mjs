import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { stripVTControlCharacters } from "node:util";
import { inspectPublication } from "./release-publication.mjs";

const projects = ["ui-theme", "ui-react", "ui-react-select", "showcase"];
const execute = (command, args, options = {}) => execFileSync(command, args, {
  encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...options
}).trim();
const git = (...args) => execute("git", args);

export function recoveryEvidence(run, log, repository) {
  assert.equal(run.name, "Auto Release");
  assert.equal(run.event, "push");
  assert.equal(run.head_branch, "main");
  assert.equal(run.repository.full_name, repository);
  assert.equal(run.conclusion, "failure");
  assert.match(run.head_sha, /^[a-f0-9]{40}$/);
  const clean = stripVTControlCharacters(log).replaceAll("\r", "")
    .split("\n").map((line) => line.replace(/^[^\t]+\t[^\t]+\t\S+ /, "")).join("\n");
  const matches = [...clean.matchAll(/\{\n  "schemaVersion": 1,\n  "kind": "release",[\s\S]*?\n\}/g)];
  assert.equal(matches.length, 1, "Recovery requires one original sealed release identity in the job log");
  const identity = JSON.parse(matches[0][0]);
  assert.match(identity.sourceRevision, /^[a-f0-9]{40}$/);
  assert.equal(identity.sourceDirty, false);
  const prepared = log.split("\n").find((line) => line.includes("Skipped publishing packages; CI publishes only public release projects."));
  const timestamp = prepared?.match(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/);
  assert.ok(timestamp, "Missing original preparation timestamp");
  for (const project of projects) {
    const data = identity.packages[`@wintermuted/${project}`];
    assert.match(data.version, /^\d+\.\d+\.\d+$/);
    if (project !== "showcase") {
      assert.match(data.shasum, /^[a-f0-9]{40}$/);
      assert.equal(data.registry, "https://registry.npmjs.org");
    }
  }
  return { source: run.head_sha, preparedAt: `${timestamp[0]}Z`, identity };
}

export function restoreRelease(evidence) {
  const statePath = ".nx/release-state.json";
  const state = JSON.parse(readFileSync(statePath, "utf8"));
  const generated = git("rev-parse", "HEAD");
  assert.equal(state.commit, generated);
  assert.equal(git("rev-parse", "HEAD^"), evidence.source);
  assert.equal(git("status", "--porcelain"), "");
  const date = evidence.preparedAt.slice(0, 10);
  const tags = [];
  for (const project of projects) {
    const version = evidence.identity.packages[`@wintermuted/${project}`].version;
    assert.equal(state.projectsVersionData[project].newVersion, version);
    const tag = `${project}@${version}`;
    assert.equal(git("rev-parse", tag), generated, "Only temporary reconstruction tags may be replaced");
    tags.push(tag);
    const path = join("packages", project, "CHANGELOG.md");
    const content = readFileSync(path, "utf8");
    const heading = new RegExp(`^(## ${version.replaceAll(".", "\\.")} )\\(\\d{4}-\\d{2}-\\d{2}\\)`, "m");
    assert.match(content, heading, `Missing prepared changelog heading for ${project}`);
    writeFileSync(path, content.replace(heading, `$1(${date})`));
    git("add", "--", path);
  }
  const tree = git("write-tree");
  const message = git("show", "-s", "--format=%B", generated);
  let restored;
  // The job log bounds the original commit to the seconds immediately after preparation.
  for (let offset = -2; offset <= 2; offset += 1) {
    const timestamp = new Date(Date.parse(evidence.preparedAt) + offset * 1000).toISOString();
    const candidate = execute("git", ["commit-tree", tree, "-p", evidence.source, "-m", message], {
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: "github-actions[bot]", GIT_COMMITTER_NAME: "github-actions[bot]",
        GIT_AUTHOR_EMAIL: "github-actions[bot]@users.noreply.github.com",
        GIT_COMMITTER_EMAIL: "github-actions[bot]@users.noreply.github.com",
        GIT_AUTHOR_DATE: timestamp, GIT_COMMITTER_DATE: timestamp
      }
    });
    if (candidate === evidence.identity.sourceRevision) {
      restored = candidate;
      break;
    }
  }
  assert.ok(restored, "Reconstructed source does not match the ORIGINAL commit SHA; no recovery is authorized");
  git("checkout", "--detach", restored);
  assert.equal(git("status", "--porcelain"), "");
  for (const tag of tags) git("update-ref", `refs/tags/${tag}`, restored, generated);
  state.commit = restored;
  writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`);
  return state;
}

export async function verifyRecovery(evidence) {
  assert.equal(git("rev-parse", "HEAD"), evidence.identity.sourceRevision);
  assert.equal(git("status", "--porcelain"), "");
  for (const project of projects.filter((name) => name !== "showcase")) {
    const name = `@wintermuted/${project}`;
    const expected = evidence.identity.packages[name];
    const publication = await inspectPublication(name, expected.version);
    assert.ok(publication, `${name}@${expected.version} is not downloadable; never republish from recovery`);
    assert.equal(publication.shasum, expected.shasum, "Published bytes differ from the original job evidence");
    assert.equal(publication.integrity, expected.integrity);
    const directory = project === "ui-theme" ? "packages/ui-theme" : `dist/packages/${project}`;
    const [packed] = JSON.parse(execute("npm", ["pack", `./${directory}`, "--dry-run", "--ignore-scripts", "--json"]));
    assert.equal(packed.name, name);
    assert.equal(packed.version, expected.version);
    assert.equal(packed.shasum, publication.shasum, `Reconstructed package differs: ${name}`);
    console.log(`Verified original published bytes: ${name}@${expected.version} (${publication.shasum})`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, argument] = process.argv.slice(2);
  if (mode === "inspect") {
    assert.match(argument || "", /^\d+$/);
    const repository = process.env.GITHUB_REPOSITORY;
    assert.match(repository || "", /^[\w.-]+\/[\w.-]+$/);
    const run = JSON.parse(execute("gh", ["api", `repos/${repository}/actions/runs/${argument}`]));
    const job = run.jobs_url;
    assert.equal(job, `https://api.github.com/repos/${repository}/actions/runs/${argument}/jobs`);
    const jobs = JSON.parse(execute("gh", ["api", `repos/${repository}/actions/runs/${argument}/jobs`])).jobs;
    const release = jobs.find((entry) => entry.name === "release");
    assert.ok(release, "Missing original release job");
    const log = execute("gh", ["run", "view", argument, "--repo", repository, "--job", String(release.id), "--log"]);
    const evidence = recoveryEvidence(run, log, repository);
    writeFileSync(join(process.env.RUNNER_TEMP, "release-recovery.json"), `${JSON.stringify(evidence, null, 2)}\n`);
    appendFileSync(process.env.GITHUB_OUTPUT, `source=${evidence.source}\n`);
    console.log(JSON.stringify(evidence, null, 2));
  } else {
    const evidence = JSON.parse(readFileSync(join(process.env.RUNNER_TEMP, "release-recovery.json"), "utf8"));
    if (mode === "restore") console.log(JSON.stringify(restoreRelease(evidence), null, 2));
    else if (mode === "verify") await verifyRecovery(evidence);
    else throw new Error("Choose inspect, restore, or verify");
  }
}
