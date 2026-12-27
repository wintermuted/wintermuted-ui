import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function pushRelease(state, cwd = process.cwd()) {
  const git = (...args) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  assert.match(state.commit, /^[a-f0-9]{40}$/);
  assert.equal(git("rev-parse", "HEAD"), state.commit, "Prepared checkout must remain unchanged");
  assert.equal(git("status", "--porcelain"), "", "Release push requires a clean checkout");
  const tags = Object.entries(state.projectsVersionData)
    .filter(([, data]) => data.newVersion)
    .map(([project, data]) => {
      // This helper is copied alone to RUNNER_TEMP before checking out release sources.
      assert.match(
        project,
        /^(ui-theme|ui-react|ui-react-select|ui-lucide|ui-prism|ui-mermaid|ui-react-lucide|ui-react-prism|ui-react-mermaid|showcase)$/,
      );
      assert.match(data.newVersion, /^\d+\.\d+\.\d+$/);
      return `${project}@${data.newVersion}`;
    });
  assert.ok(tags.length, "No prepared release tags");
  for (const tag of tags) assert.equal(git("rev-parse", tag), state.commit);
  let failure;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    git("fetch", "--quiet", "origin", "refs/heads/main:refs/remotes/origin/main");
    const main = git("rev-parse", "refs/remotes/origin/main");
    for (const tag of tags) {
      const remote = git("ls-remote", "--tags", "origin", `refs/tags/${tag}`);
      if (remote) assert.equal(remote.split(/\s/)[0], state.commit, `Remote tag differs: ${tag}`);
    }
    const base = git("merge-base", main, state.commit);
    let target = state.commit;
    if (base === state.commit) {
      target = main;
    } else if (base !== main) {
      // Keep tags and the prepared checkout unchanged; conflicts require manual recovery.
      const tree = git("merge-tree", "--write-tree", main, state.commit);
      target = git(
        "commit-tree",
        tree,
        "-p",
        main,
        "-p",
        state.commit,
        "-m",
        "chore(release): reconcile prepared release [skip ci]\n\nCo-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>",
      );
    }
    try {
      git(
        "push",
        "--atomic",
        "origin",
        `${target}:refs/heads/main`,
        ...tags.map((tag) => `refs/tags/${tag}:refs/tags/${tag}`),
      );
      return target;
    } catch (error) {
      failure = error;
      console.error(
        `Release push attempt ${attempt + 1} failed: ${error.stderr?.toString() || error.message}`,
      );
      git("fetch", "--quiet", "origin", "refs/heads/main:refs/remotes/origin/main");
      if (git("rev-parse", "refs/remotes/origin/main") === main) throw error;
    }
  }
  throw new Error(
    "Main kept advancing; prepared artifacts must be recovered without republication",
    { cause: failure },
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(
    `Pushed release integration: ${pushRelease(JSON.parse(readFileSync(".nx/release-state.json", "utf8")))}`,
  );
}
