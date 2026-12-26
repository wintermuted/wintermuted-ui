import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Chooses the CI run whose WCAG checks badge a production Pages deploy publishes, so the badge always
// describes the scans of the site that's live (corpo's accessibility standard, "Endpoint badge"):
//
// - After CI on a push to main, the deploy builds main's head. It skips when that's no longer the
//   commit CI scanned, whose own CI run deploys it, or when CI's run has a later attempt, which
//   deploys instead.
// - After Auto Release, or dispatched by hand, it publishes the badge of the newest finished push
//   run of CI on main that wasn't cancelled and kept its badge. Release commits get no CI run of
//   their own, so a release's site carries the scans of the commit it was released from.

export const artifact = "wcag-checks-badge";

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
    if (headSha !== mainSha) {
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
    return { proceed: true, runId: String(runId), reason: `CI run ${runId} scanned ${headSha}` };
  }
  const { workflow_runs: runs } = await api(
    `repos/${repository}/actions/workflows/ci.yml/runs?branch=main&event=push&status=completed&per_page=30`,
  );
  for (const run of runs) {
    if (run.conclusion === "cancelled") continue;
    const { artifacts } = await api(
      `repos/${repository}/actions/runs/${run.id}/artifacts?name=${artifact}`,
    );
    if (artifacts.some((item) => !item.expired)) {
      return {
        proceed: true,
        runId: String(run.id),
        reason: `the newest CI push run on main with a badge, ${run.id}, scanned ${run.head_sha}`,
      };
    }
  }
  return { proceed: true, runId: "", reason: "no CI push run on main kept a badge" };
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
