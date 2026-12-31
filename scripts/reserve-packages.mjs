// Claims npm names for packages that have never been published, so that trusted publishing can be
// configured for them. It only reads manifests from the source tree; none of its code runs.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { packageExists } from "./release-publication.mjs";

const registry = "https://registry.npmjs.org";
const namePattern = /^@wintermuted\/[a-z0-9][a-z0-9-]*$/;

export async function unpublishedPackages(root, exists = packageExists) {
  const directory = join(root, "packages");
  const missing = [];
  for (const entry of readdirSync(directory).sort()) {
    const path = join(directory, entry, "package.json");
    if (!existsSync(path)) continue;
    const manifest = JSON.parse(readFileSync(path, "utf8"));
    if (manifest.private) continue;
    if (!namePattern.test(manifest.name)) {
      throw new Error(`Refusing to reserve unexpected package name: ${manifest.name}`);
    }
    if (!(await exists(manifest.name))) missing.push(manifest.name);
  }
  return missing;
}

function stagePlaceholder(name) {
  const directory = mkdtempSync(join(tmpdir(), "wm-reserve-"));
  // Kept outside the package directory so that it is never packed.
  const credentials = mkdtempSync(join(tmpdir(), "wm-reserve-auth-"));
  try {
    const manifest = {
      name,
      version: "0.0.0",
      description: "Placeholder that reserves the name until the first release.",
      license: "MIT",
      repository: { type: "git", url: "git+https://github.com/wintermuted/wintermuted-ui.git" },
    };
    writeFileSync(join(directory, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    const config = join(credentials, "auth.npmrc");
    writeFileSync(config, "//registry.npmjs.org/:_authToken=${NPM_TOKEN}\n", { mode: 0o600 });
    const result = spawnSync(
      "npm",
      ["stage", "publish", "--access", "public", `--registry=${registry}`],
      {
        cwd: directory,
        stdio: "inherit",
        env: { ...process.env, NPM_CONFIG_USERCONFIG: config },
      },
    );
    return result.status === 0;
  } finally {
    rmSync(directory, { recursive: true, force: true });
    rmSync(credentials, { recursive: true, force: true });
  }
}

export function summarize(staged, failed) {
  if (!staged.length && !failed.length) return "Every public package already exists on npm.\n";
  const lines = [];
  if (failed.length) lines.push("## Failed", "", ...failed.map((name) => `- ${name}`), "");
  if (staged.length) {
    lines.push(
      "## Next steps",
      "",
      "1. Approve the staged versions at https://www.npmjs.com, under **Staged Packages**.",
      "2. Add a trusted publisher to each package: GitHub Actions, `wintermuted` / `wintermuted-ui`,",
      "   workflow `auto-release.yml`, environment `wintermuted-ui-theme`, allow `npm publish`.",
      "3. Release within 2 days, or the new trusted publisher configuration expires.",
      "",
      ...staged.map((name) => `- [${name}](https://www.npmjs.com/package/${name}/access)`),
      "",
    );
  }
  return lines.join("\n");
}

async function main() {
  const missing = await unpublishedPackages(process.env.PACKAGE_SOURCE || ".");
  const report = (text) => {
    console.log(text);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  };
  if (missing.length && process.env.DRY_RUN === "true") {
    report(`Not yet on npm:\n\n${missing.map((name) => `- ${name}`).join("\n")}\n`);
    return;
  }
  if (missing.length && !process.env.NPM_TOKEN) throw new Error("NPM_TOKEN is not configured");
  const staged = [];
  const failed = [];
  for (const name of missing) (stagePlaceholder(name) ? staged : failed).push(name);
  report(summarize(staged, failed));
  if (failed.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
