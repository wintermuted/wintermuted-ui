import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Chooses the CI run whose WCAG checks badge a production Pages deploy publishes, so the badge always
// describes the scans of the site that's live (corpo's accessibility standard, "Endpoint badge"):
//
// - After CI on a push to main, the deploy builds main's head. It skips when main has moved past
//   the commit CI scanned, other than by release commits, since the newer commit's own CI run
//   deploys it, or when CI's run has a later attempt, which deploys instead.
// - After Auto Release, or dispatched by hand, it publishes the badge of the newest finished push
//   run of CI on main that wasn't cancelled, kept its badge, and scanned the commit it builds.
//   Release commits get no CI run of their own ("[skip ci]"), so a release's site carries the
//   scans of the commit it was released from. With no such run, for example while main's CI is
//   still running, it publishes the failing fallback, and main's CI run deploys its badge later.

export const artifact = "wcag-checks-badge";

/** The subject Nx Release gives its version commits, from `nx.json`'s `release.git.commitMessage`. */
export const releaseCommit = /^chore\(release\): publish\b/;

/** The most release commits in a row that a deploy looks through for the commit they came from. */
const releaseDepth = 5;

/**
 * Returns the commits whose scans describe the site built from `sha`: `sha` itself and, while it's
 * a release commit with one parent, the commit it was released from.
 */
async function scannedCommits({ repository, sha, api }) {
  const commits = new Set([sha]);
  for (let depth = 0; depth < releaseDepth; depth += 1) {
    const { commit, parents } = await api(`repos/${repository}/commits/${sha}`);
    if (!releaseCommit.test(commit.message) || parents.length !== 1) break;
    sha = parents[0].sha;
    commits.add(sha);
  }
  return commits;
}

/**
 * Returns `{ proceed, runId, reason }` for a production deploy. `api(path)` reads the GitHub REST API.
 * `workflow` is the name of the workflow whose run started the deploy, if one did.
 */
export async function badgeSource({
  repository,
  workflow,
  runId,
  runAttempt,
  headSha,
  mainSha,
  api,
}) {
  if (workflow === "CI") {
    // Auto Release can push its release commit before CI on the commit it released finishes.
    if (
      headSha !== mainSha &&
      !(await scannedCommits({ repository, sha: mainSha, api })).has(headSha)
    ) {
      return {
        proceed: false,
        runId: "",
        reason: `main is at ${mainSha}, not ${headSha}; its own CI run deploys it`,
      };
    }
    const run = await api(`repos/${repository}/actions/runs/${runId}`);
    if (run.run_attempt !== Number(runAttempt)) {
      return {
        proceed: false,
        runId: "",
        reason: `CI run ${runId} has a later attempt, ${run.run_attempt}, which deploys instead`,
      };
    }
    return {
      proceed: true,
      runId: String(runId),
      reason:
        headSha === mainSha
          ? `CI run ${runId} scanned ${headSha}`
          : `CI run ${runId} scanned ${headSha}, which ${mainSha} was released from`,
    };
  }
  const scanned = await scannedCommits({ repository, sha: mainSha, api });
  const { workflow_runs: runs } = await api(
    `repos/${repository}/actions/workflows/ci.yml/runs?branch=main&event=push&status=completed&per_page=30`,
  );
  for (const run of runs) {
    if (run.conclusion === "cancelled" || !scanned.has(run.head_sha)) continue;
    const { artifacts } = await api(
      `repos/${repository}/actions/runs/${run.id}/artifacts?name=${artifact}`,
    );
    if (artifacts.some((item) => !item.expired)) {
      return {
        proceed: true,
        runId: String(run.id),
        reason: `CI run ${run.id} scanned ${run.head_sha}, which ${mainSha} was built from`,
      };
    }
  }
  return {
    proceed: true,
    runId: "",
    reason: `no finished CI push run with a badge scanned ${mainSha}, so the badge says no scans ran`,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const api = async (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8" }));
  const source = await badgeSource({
    repository: process.env.GITHUB_REPOSITORY,
    workflow: process.env.TRIGGERING_WORKFLOW,
    runId: process.env.TRIGGERING_RUN_ID,
    runAttempt: process.env.TRIGGERING_RUN_ATTEMPT,
    headSha: process.env.TRIGGERING_HEAD_SHA,
    mainSha: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    api,
  });
  console.log(
    `${source.proceed ? "::notice::Deploying" : "::notice::Skipping this deploy"}: ${source.reason}`,
  );
  appendFileSync(process.env.GITHUB_OUTPUT, `proceed=${source.proceed}\nrun_id=${source.runId}\n`);
}
