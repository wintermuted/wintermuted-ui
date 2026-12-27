import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { publicProjects, optionalRuntimeProjects } from "./public-packages.mjs";

export function latestPublicReleaseTag(project, cwd = process.cwd()) {
  if (!publicProjects.includes(project)) {
    throw new Error(`Unknown public release project: ${project}`);
  }
  const tags = execFileSync(
    "git",
    ["tag", "--merged", "HEAD", "--list", `${project}@*`, "--sort=-version:refname"],
    { cwd, encoding: "utf8" },
  )
    .trim()
    .split("\n");
  return tags.find((tag) => new RegExp(`^${project}@\\d+\\.\\d+\\.\\d+$`).test(tag));
}

export async function withThemeBaseline(run, cwd = process.cwd()) {
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  const tags = (pattern) =>
    git("tag", "--merged", "HEAD", "--list", pattern, "--sort=-version:refname").split("\n");
  const current = latestPublicReleaseTag("ui-theme", cwd);
  const legacy = current ? undefined : tags("v*").find((tag) => /^v\d+\.\d+\.\d+$/.test(tag));
  if (!current && !legacy) {
    throw new Error(
      "No reachable theme release tag exists. Fetch full release history before running Nx Release.",
    );
  }
  const baseline = current || `ui-theme@${legacy.slice(1)}`;
  const from = git("rev-list", "-n", "1", current || legacy);
  const baselines = { "ui-theme": from };
  const temporaryTags = [];
  try {
    if (!current) {
      git("tag", baseline, from);
      temporaryTags.push(baseline);
    }
    const react = latestPublicReleaseTag("ui-react", cwd);
    if (react) {
      baselines["ui-react"] = git("rev-list", "-n", "1", react);
    } else {
      const manifestPath = "packages/ui-react/package.json";
      const initial = git(
        "log",
        "--reverse",
        "--diff-filter=A",
        "--format=%H",
        "--",
        manifestPath,
      ).split("\n")[0];
      if (!initial)
        throw new Error(
          "No React package history exists. Fetch full release history before running Nx Release.",
        );
      const { version } = JSON.parse(git("show", `${initial}:${manifestPath}`));
      if (!/^\d+\.\d+\.\d+$/.test(version))
        throw new Error("Invalid initial React package version.");
      const reactBaseline = `ui-react@${version}`;
      git("tag", reactBaseline, initial);
      temporaryTags.push(reactBaseline);
      baselines["ui-react"] = initial;
    }
    const showcase = tags("showcase@*").find((tag) => /^showcase@\d+\.\d+\.\d+$/.test(tag));
    const firstShowcaseRelease = !showcase;
    if (showcase) {
      baselines.showcase = git("rev-list", "-n", "1", showcase);
    } else {
      const initial = git(
        "log",
        "--reverse",
        "--diff-filter=A",
        "--format=%H",
        "--",
        "packages/showcase/package.json",
      ).split("\n")[0];
      if (!initial)
        throw new Error(
          "No showcase package history exists. Fetch full release history before running Nx Release.",
        );
      baselines.showcase =
        git("rev-list", "--parents", "-n", "1", initial).split(" ")[1] || initial;
    }
    const select = latestPublicReleaseTag("ui-react-select", cwd);
    const firstSelectRelease = !select;
    if (select) {
      baselines["ui-react-select"] = git("rev-list", "-n", "1", select);
    } else {
      const initial = git(
        "log",
        "--reverse",
        "--diff-filter=A",
        "--format=%H",
        "--",
        "packages/ui-react-select/package.json",
      ).split("\n")[0];
      if (!initial)
        throw new Error(
          "No react-select package history exists. Fetch full release history before running Nx Release.",
        );
      baselines["ui-react-select"] =
        git("rev-list", "--parents", "-n", "1", initial).split(" ")[1] || initial;
    }
    const firstRuntimeReleases = [];
    for (const project of optionalRuntimeProjects) {
      // Older history/fixtures may predate these packages entirely.
      if (!existsSync(join(cwd, "packages", project, "package.json"))) continue;
      const released = latestPublicReleaseTag(project, cwd);
      if (released) {
        baselines[project] = git("rev-list", "-n", "1", released);
      } else {
        const initial = git(
          "log",
          "--reverse",
          "--diff-filter=A",
          "--format=%H",
          "--",
          `packages/${project}/package.json`,
        ).split("\n")[0];
        if (!initial)
          throw new Error(
            `No ${project} package history exists. Commit the new package before previewing a release.`,
          );
        baselines[project] =
          git("rev-list", "--parents", "-n", "1", initial).split(" ")[1] || initial;
        firstRuntimeReleases.push(project);
      }
    }
    return await run({
      from,
      baseline,
      baselines,
      firstShowcaseRelease,
      firstSelectRelease,
      firstRuntimeReleases,
    });
  } finally {
    for (const tag of temporaryTags.reverse()) git("tag", "--delete", tag);
  }
}
