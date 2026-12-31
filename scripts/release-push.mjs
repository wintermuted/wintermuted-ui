import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

function gitIn(cwd) {
  return (...args) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
}

function preparedTags(state, git) {
  assert.match(state.commit, /^[a-f0-9]{40}$/);
  assert.equal(git("rev-parse", "HEAD"), state.commit, "Prepared checkout must remain unchanged");
  assert.equal(git("status", "--porcelain"), "", "Release push requires a clean checkout");
  const tags = Object.entries(state.projectsVersionData)
    .filter(([, data]) => data.newVersion)
    .map(([project, data]) => {
      // This helper is copied alone to RUNNER_TEMP before checking out release sources.
      assert.match(
        project,
        /^(ui-theme|ui-react|ui-react-select|ui-lucide|ui-prism|ui-mermaid|ui-react-lucide|ui-react-prism|ui-react-mermaid|ui-app-switcher|showcase)$/,
      );
      assert.match(data.newVersion, /^\d+\.\d+\.\d+$/);
      return `${project}@${data.newVersion}`;
    });
  assert.ok(tags.length, "No prepared release tags");
  for (const tag of tags) assert.equal(git("rev-parse", tag), state.commit);
  return tags;
}

// Fetches main and works out how the prepared commit joins it: as main itself, as a
// fast-forward, or through a merged tree. Origin must not hold a tag at another commit.
function integration(state, tags, git) {
  git("fetch", "--quiet", "origin", "refs/heads/main:refs/remotes/origin/main");
  const main = git("rev-parse", "refs/remotes/origin/main");
  for (const tag of tags) {
    const remote = git("ls-remote", "--tags", "origin", `refs/tags/${tag}`);
    if (remote) assert.equal(remote.split(/\s/)[0], state.commit, `Remote tag differs: ${tag}`);
  }
  const base = git("merge-base", main, state.commit);
  if (base === state.commit) return { main, target: main };
  if (base === main) return { main, target: state.commit };
  try {
    return { main, tree: git("merge-tree", "--write-tree", "--name-only", main, state.commit) };
  } catch (error) {
    if (error.status !== 1) throw error;
    const files = String(error.stdout).split("\n\n")[0].split("\n").slice(1).filter(Boolean);
    throw new Error(
      `Prepared release ${state.commit} conflicts with main ${main} in ${files.join(", ")}. ` +
        "Nothing may be published or pushed until it is reconciled; see docs/releases.md.",
      { cause: error },
    );
  }
}

// Runs before npm publication so a release that can't reach main stops while nothing is public.
// It pushes nothing and leaves the prepared checkout and tags as they are.
export function checkRelease(state, cwd = process.cwd()) {
  const git = gitIn(cwd);
  return integration(state, preparedTags(state, git), git).main;
}

export function pushRelease(state, cwd = process.cwd()) {
  const git = gitIn(cwd);
  const tags = preparedTags(state, git);
  let failure;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { main, target: known, tree } = integration(state, tags, git);
    // Keep tags and the prepared checkout unchanged; conflicts require manual recovery.
    const target =
      known ??
      git(
        "commit-tree",
        tree,
        "-p",
        main,
        "-p",
        state.commit,
        "-m",
        "chore(release): reconcile prepared release [skip ci]\n\nCo-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>",
      );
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
  const state = JSON.parse(readFileSync(".nx/release-state.json", "utf8"));
  if (process.argv[2] === "--check") {
    console.log(
      `Prepared release ${state.commit} merges into main ${checkRelease(state)} without conflicts`,
    );
  } else {
    console.log(`Pushed release integration: ${pushRelease(state)}`);
  }
}
