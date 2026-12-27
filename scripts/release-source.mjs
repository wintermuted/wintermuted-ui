import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { releaseProjects } from "./public-packages.mjs";

export function coveringRelease(sha, cwd = process.cwd()) {
  assert.match(sha, /^[a-f0-9]{40}$/);
  const git = (...args) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
    }).trim();
  const remoteTags = new Map(
    git("ls-remote", "--tags", "--refs", "origin")
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [object, ref] = line.split(/\s+/);
        return [ref, object];
      }),
  );
  const tags = git(
    "tag",
    "--contains",
    sha,
    "--merged",
    "refs/remotes/origin/main",
    "--list",
  ).split("\n");
  const { release } = JSON.parse(readFileSync(join(cwd, "nx.json"), "utf8"));
  for (const tag of tags) {
    const match = tag.match(/^([\w-]+)@(\d+\.\d+\.\d+)$/);
    if (!match || !releaseProjects.includes(match[1]) || !remoteTags.has(`refs/tags/${tag}`))
      continue;
    assert.equal(
      git("rev-parse", `refs/tags/${tag}`),
      remoteTags.get(`refs/tags/${tag}`),
      `Local release tag differs from origin: ${tag}`,
    );
    const commit = git("rev-parse", `refs/tags/${tag}^{commit}`);
    if (git("show", "-s", "--format=%s", commit) !== release.git.commitMessage) continue;
    const manifest = JSON.parse(git("show", `${tag}:packages/${match[1]}/package.json`));
    assert.equal(manifest.version, match[2], `Release tag differs from its manifest: ${tag}`);
    return tag;
  }
}

export function releaseSource(
  { recoveryRun = "", repository, ref, sha },
  gh = (args) =>
    execFileSync("gh", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }),
) {
  if (!recoveryRun) {
    assert.equal(ref, "refs/heads/main", "Normal releases must target main");
    assert.match(sha, /^[a-f0-9]{40}$/);
    return sha;
  }
  assert.match(recoveryRun, /^\d+$/, "Recovery requires a numeric run ID");
  assert.match(repository, /^[\w.-]+\/[\w.-]+$/);
  const endpoint = `repos/${repository}/actions/runs/${recoveryRun}`;
  const run = JSON.parse(gh(["api", endpoint]));
  assert.equal(String(run.id), recoveryRun, "Recovery run identity differs");
  assert.equal(run.path, ".github/workflows/auto-release.yml");
  assert.equal(run.head_repository.full_name, repository);
  assert.equal(run.head_branch, "main");
  assert.equal(run.status, "completed");
  assert.equal(run.conclusion, "failure");
  assert.match(run.head_sha, /^[a-f0-9]{40}$/);
  assert.ok(Number.isInteger(run.run_attempt) && run.run_attempt > 0, "Invalid recovery attempt");
  const pages = JSON.parse(
    gh(["api", `${endpoint}/attempts/${run.run_attempt}/jobs`, "--paginate", "--slurp"]),
  );
  const jobs = pages.flatMap((page) => page.jobs);
  const compatibility = jobs.filter((job) => job.name.startsWith("compatibility / "));
  for (const name of [
    "compatibility / package (18)",
    "compatibility / package (19)",
    "compatibility / visual",
  ]) {
    assert.equal(
      compatibility.filter((job) => job.name === name).length,
      1,
      `Missing or duplicate compatibility evidence: ${name}`,
    );
  }
  for (const job of compatibility) {
    assert.equal(job.run_id, run.id, "Compatibility evidence belongs to another run");
    assert.equal(
      job.run_attempt,
      run.run_attempt,
      "Compatibility evidence belongs to another attempt",
    );
    assert.equal(
      job.head_sha,
      run.head_sha,
      "Compatibility evidence must match the recovery source",
    );
    assert.equal(job.status, "completed", `Compatibility job is incomplete: ${job.name}`);
    assert.equal(job.conclusion, "success", `Compatibility job did not pass: ${job.name}`);
  }
  return run.head_sha;
}

export function releaseSelection(context, gh, covered = coveringRelease) {
  const sha = releaseSource(context, gh);
  return { sha, coveredBy: context.recoveryRun ? undefined : covered(sha) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { sha, coveredBy } = releaseSelection({
    recoveryRun: process.env.RECOVERY_RUN,
    repository: process.env.GITHUB_REPOSITORY,
    ref: process.env.GITHUB_REF,
    sha: process.env.GITHUB_SHA,
  });
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `proceed=${!coveredBy}\n`);
  }
  if (coveredBy)
    console.error(
      `Skipping tested source ${sha}: already covered by published release ${coveredBy}.`,
    );
  else console.log(sha);
}
