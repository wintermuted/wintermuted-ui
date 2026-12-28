import assert from "node:assert/strict";
import { access, mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../../../", import.meta.url));
const baseline = new URL(
  "baselines/light-narrow/components-button--playground.png",
  import.meta.url,
);
const original = await readFile(baseline);
const artifacts = new URL("../../../test-results/visual/probes/", import.meta.url);
await mkdir(artifacts, { recursive: true });

async function rejected(label, message) {
  const output = new URL(`${label}/`, artifacts);
  const result = spawnSync(
    process.execPath,
    [
      require.resolve("@playwright/test/cli"),
      "test",
      "--config",
      "packages/storybook/visual/playwright.config.mjs",
      "--project",
      "light-narrow",
      "--grep",
      "components-button--playground",
      "--reporter",
      "line",
      "--output",
      fileURLToPath(output),
    ],
    { cwd: root, encoding: "utf8", timeout: 60000 },
  );
  if (result.error) throw result.error;
  const log = `${result.stdout}\n${result.stderr}`;
  await writeFile(new URL(`${label}.txt`, artifacts), log);
  assert.equal(result.status, 1, `${label} must fail, not skip or update snapshots`);
  assert.match(log, message, `${label} must report the intended failure`);
  console.log(`Verified ${label} fails explicitly`);
  return output;
}

// Exercise the real canonical-story runner, restoring every deliberately displaced file.
try {
  await unlink(baseline);
  await rejected("missing-baseline", /snapshot.*doesn't exist/i);
  await assert.rejects(access(baseline), { code: "ENOENT" });
  await writeFile(
    baseline,
    await readFile(
      new URL("baselines/dark-narrow/components-button--playground.png", import.meta.url),
    ),
  );
  const output = await rejected("changed-appearance", /pixels.*different/i);
  const files = await readdir(output, { recursive: true });
  assert.ok(
    files.some((file) => file.endsWith("-diff.png")),
    "Visual mismatch must produce a diff PNG",
  );
} finally {
  await writeFile(baseline, original);
}

if (!process.env.STORYBOOK_TEST_URL) {
  const iframe = new URL("../../../dist/packages/storybook/iframe.html", import.meta.url);
  const html = await readFile(iframe);
  try {
    await unlink(iframe);
    await rejected("missing-output", /ENOENT.*iframe\.html/);
  } finally {
    await writeFile(iframe, html);
  }
}
