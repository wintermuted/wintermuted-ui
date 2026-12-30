import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { setTimeout } from "node:timers/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { createServer, build } from "vite";
import { listenTestServer } from "./vite-test-server.mjs";
import { chromium } from "playwright";
import { inspectPublication } from "./release-publication.mjs";
import { exportDesignSkill } from "./export-design-skill.mjs";
import { documentationUrl } from "./documentation-url.mjs";

// The released documentation's combination index, under the documentation URL setting.
export const documentationIndex = new URL("releases/index.json", documentationUrl).href;

const require = createRequire(import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const within = (parent, child) => {
  const path = relative(parent, child);
  return path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path);
};

export async function waitForFiniteAnimations() {
  const finite = document
    .getAnimations()
    .filter((animation) => animation.effect?.getTiming().iterations !== Infinity);
  // CSS transitions can be cancelled by theme/state changes; cancellation also settles the wait.
  await Promise.allSettled(finite.map((animation) => animation.finished));
}

// The llms.txt of a sealed snapshot that the combination index lists, which must be a
// releases/showcase-X.Y.Z/showcase/ directory beside the index wherever the documentation lives.
export function releaseSnapshotUrl(index, path) {
  const releases = new URL("./", index).href;
  const url = new URL(path, index);
  assert.ok(url.href.startsWith(releases), `Snapshot is outside ${releases}: ${url.href}`);
  assert.match(url.href.slice(releases.length), /^showcase-\d+\.\d+\.\d+\/showcase\/llms\.txt$/);
  return url;
}

export function matchingRelease(index, packages) {
  assert.equal(index.schemaVersion, 1);
  assert.ok(Array.isArray(index.snapshots));
  return (
    [...index.snapshots]
      .reverse()
      .find(
        (snapshot) =>
          snapshot.schemaVersion === 1 &&
          snapshot.kind === "release" &&
          snapshot.sourceDirty === false &&
          /^[a-f0-9]{40,64}$/.test(snapshot.sourceRevision) &&
          Object.entries(packages).every(
            ([name, data]) =>
              snapshot.packages?.[name]?.version === data.version &&
              snapshot.packages[name].integrity === data.integrity &&
              snapshot.packages[name].shasum === data.shasum &&
              snapshot.packages[name].registry === "https://registry.npmjs.org",
          ),
      ) ?? null
  );
}

export function verifyPackageBytes(bytes, expected) {
  assert.equal(
    createHash("sha1").update(bytes).digest("hex"),
    expected.shasum,
    "Published SHA-1 differs",
  );
  assert.equal(
    `sha512-${createHash("sha512").update(bytes).digest("base64")}`,
    expected.integrity,
    "Published SHA-512 differs",
  );
}

export function verifyInstalledOrigin(app, directory, entry) {
  assert.equal(lstatSync(directory).isSymbolicLink(), false, "Installed package is linked");
  const real = realpathSync(directory);
  assert.ok(within(app, real), "Package resolved outside isolated app");
  assert.ok(within(real, realpathSync(entry)), "Entry is not installed package content");
  return real;
}

const retryDelays = [500, 1000, 2000];
const transient = (status) => status === 429 || status >= 500;

// Pages and the npm registry sometimes answer a single request with a 5xx or a 429, or drop it.
// Retries those with a short backoff, each attempt with its own 30 s timeout, and returns any
// other response, such as a 404, at once so callers keep handling it themselves (#276).
export async function retryingFetch(
  url,
  options = {},
  { request = fetch, delays = retryDelays, wait = setTimeout } = {},
) {
  let failure;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    if (attempt) await wait(delays[attempt - 1]);
    try {
      const response = await request(url, { ...options, signal: AbortSignal.timeout(30000) });
      if (!transient(response.status)) return response;
      failure = `HTTP ${response.status}`;
      await response.body?.cancel().catch(() => {});
    } catch (error) {
      failure = error.cause?.message ? `${error.message} (${error.cause.message})` : error.message;
    }
  }
  throw new Error(`Request failed after ${delays.length + 1} attempts: ${url}: ${failure}`);
}

// The directory the combination index and every sealed snapshot are published under.
const releasesUrl = new URL("releases/", documentationUrl).href;

// Reads a released documentation file by its published URL. Given `staged`, a copy of the
// release-docs branch's releases/ directory, which the deploy publishes unchanged, it reads the
// file from there instead of the live site, so CI doesn't depend on the site answering it.
export async function documentationJson(url, staged) {
  const href = String(url);
  if (staged) {
    assert.ok(href.startsWith(releasesUrl), `Documentation is outside ${releasesUrl}: ${href}`);
    const directory = resolve(staged);
    const path = resolve(directory, decodeURIComponent(href.slice(releasesUrl.length)));
    assert.ok(within(directory, path), `Documentation is outside ${directory}: ${href}`);
    assert.ok(existsSync(path), `Documentation file missing from ${directory}: ${href}`);
    return readJson(path);
  }
  const response = await retryingFetch(href);
  assert.ok(response.ok, `Documentation request failed: ${href}: HTTP ${response.status}`);
  return response.json();
}

export async function checkPublishedConsumer({
  root,
  temp,
  runNpm,
  packageOnly,
  releaseAssets,
  reportPath,
  releaseDocs,
}) {
  const fixture = join(root, "tests", "fixtures", "published-consumer");
  const pins = readJson(join(fixture, "packages.json"));
  const app = join(temp, "published-app");
  assert.equal(within(root, realpathSync(temp)), false, "Consumer must be outside the workspace");
  mkdirSync(app);
  const skillDirectory = join(app, ".github", "skills", "wintermuted-design-to-code");
  exportDesignSkill(skillDirectory, root);
  const skill = readJson(join(skillDirectory, "provenance.json"));
  skill.installedPath = ".github/skills/wintermuted-design-to-code";
  cpSync(join(fixture, "main.tsx"), join(app, "main.tsx"));
  writeFileSync(
    join(app, "index.html"),
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Published consumer</title></head><body><div id="root"></div><script type="module" src="./main.tsx"></script></body></html>',
  );
  const dependencies = { ...pins.peers };
  const origins = {};
  const readFrom = releaseDocs ? "release-docs branch" : "documentation site";
  const snapshot = matchingRelease(
    await documentationJson(documentationIndex, releaseDocs),
    pins.packages,
  );
  let documentation = { status: "no-verified-match", index: documentationIndex, readFrom };
  if (snapshot) {
    const indexUrl = releaseSnapshotUrl(documentationIndex, snapshot.path);
    const identity = await documentationJson(
      new URL("agent-docs/documentation.json", indexUrl),
      releaseDocs,
    );
    const { path, releaseUrl, archiveUrl, ...expectedIdentity } = snapshot;
    assert.deepEqual(identity, expectedIdentity, "Snapshot identity differs from sealed index");
    documentation = {
      status: "sealed-release-match",
      index: indexUrl.href,
      readFrom,
      sourceRevision: identity.sourceRevision,
      releaseTag: identity.releaseTag,
    };
  } else {
    console.warn(
      "No verified release documentation matches these packages; use installed exports/declarations, not latest source.",
    );
  }
  for (const [name, data] of Object.entries(pins.packages)) {
    const project = name.split("/")[1];
    if (releaseAssets) {
      const release = JSON.parse(
        execFileSync(
          "gh",
          [
            "api",
            `repos/wintermuted/wintermuted-ui/releases/tags/${encodeURIComponent(`${project}@${data.version}`)}`,
          ],
          { encoding: "utf8" },
        ),
      );
      assert.equal(release.tag_name, `${project}@${data.version}`);
      assert.equal(release.draft, false);
      const filename = `wintermuted-${project}-${data.version}.tgz`;
      const assets = release.assets.filter((asset) => asset.name === filename);
      assert.equal(assets.length, 1, `Missing/ambiguous official asset: ${filename}`);
      const asset = assets[0];
      const bytes = execFileSync(
        "gh",
        [
          "api",
          `repos/wintermuted/wintermuted-ui/releases/assets/${asset.id}`,
          "-H",
          "Accept: application/octet-stream",
        ],
        { maxBuffer: 20 * 1024 * 1024 },
      );
      verifyPackageBytes(bytes, data);
      assert.ok(snapshot, "Asset transport requires sealed npm publication evidence");
      const tarball = join(temp, filename);
      writeFileSync(tarball, bytes);
      dependencies[name] = tarball;
      origins[name] = {
        transport: "official-release-asset",
        url: asset.browser_download_url,
        ...data,
      };
    } else {
      const publication = await inspectPublication(name, data.version, retryingFetch, {
        includeTarball: true,
      });
      assert.ok(publication, `Package is not published: ${name}@${data.version}`);
      verifyPackageBytes(publication.bytes, data);
      dependencies[name] = data.version;
      origins[name] = { transport: "npm", url: publication.tarball, ...data };
    }
  }
  writeFileSync(
    join(app, "package.json"),
    JSON.stringify({ private: true, type: "module", dependencies }),
  );
  runNpm(
    [
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      ...(releaseAssets
        ? []
        : [
            "--registry=https://registry.npmjs.org",
            "--@wintermuted:registry=https://registry.npmjs.org",
          ]),
    ],
    app,
  );
  const installed = createRequire(join(app, "package.json"));
  const lock = readJson(join(app, "package-lock.json"));
  for (const [name, version] of Object.entries(pins.peers)) {
    const directory = join(app, "node_modules", name);
    verifyInstalledOrigin(app, directory, installed.resolve(name));
    assert.equal(readJson(join(directory, "package.json")).version, version);
  }
  for (const [name, data] of Object.entries(pins.packages)) {
    const directory = join(app, "node_modules", ...name.split("/"));
    const entry = realpathSync(installed.resolve(name));
    const real = verifyInstalledOrigin(app, directory, entry);
    const manifest = readJson(join(directory, "package.json"));
    assert.equal(manifest.name, name);
    assert.equal(manifest.version, data.version);
    const locked = lock.packages[`node_modules/${name}`];
    assert.equal(locked.link, undefined);
    assert.equal(locked.integrity, data.integrity);
    origins[name].entry = relative(temp, entry).split(sep).join("/");
    origins[name].resolved = locked.resolved;
    for (const targets of Object.values(manifest.exports)) {
      const paths = typeof targets === "string" ? [targets] : Object.values(targets);
      for (const path of paths) {
        assert.ok(
          within(real, realpathSync(resolve(real, path))),
          `Export escapes installed package: ${path}`,
        );
      }
    }
  }
  assert.equal(
    Object.keys(lock.packages).filter((path) => /node_modules\/@wintermuted\//.test(path)).length,
    3,
    "Unexpected nested or duplicate Wintermuted dependency",
  );
  assert.throws(() => installed.resolve("@wintermuted/ui-react/select"), {
    code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
  });
  assert.throws(() => installed.resolve("@wintermuted/ui-theme/react"), {
    code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
  });
  const server = await createServer({
    root: app,
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    cacheDir: join(app, "node_modules", ".vite"),
    server: { host: "127.0.0.1", port: 0 },
  });
  let browser;
  const appearances = {};
  try {
    await listenTestServer(server);
    browser = await chromium.launch();
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const failures = [];
    page.on("pageerror", (error) => failures.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") failures.push(message.text());
    });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
    const name = page.getByRole("textbox", { name: "Display name" });
    await name.waitFor();
    await page.getByRole("button", { name: "Review changes" }).click();
    assert.equal(await name.getAttribute("aria-invalid"), "true");
    const descriptions = (await name.getAttribute("aria-describedby")).split(/\s+/);
    assert.equal(descriptions.length, 2);
    assert.deepEqual(
      await Promise.all(descriptions.map((id) => page.locator(`[id="${id}"]`).textContent())),
      ["Shown on your profile.", "Enter a name."],
    );
    await name.fill("Ada");
    await page.getByLabel("Region", { exact: true }).selectOption("us");
    assert.equal(await page.getByLabel("Region", { exact: true }).inputValue(), "us");
    const toggle = page.getByRole("switch", { name: "Email updates" });
    await toggle.focus();
    await page.keyboard.press("Space");
    assert.equal(await toggle.isChecked(), false);
    const departments = page.getByRole("combobox", { name: "Departments" });
    await departments.fill("Design");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    assert.equal(await page.getByText("Design", { exact: true }).count(), 1);
    const review = page.getByRole("button", { name: "Review changes" });
    await review.click();
    const dialog = page.getByRole("dialog", { name: "Confirm profile" });
    await dialog.waitFor();
    assert.equal(await dialog.evaluate((node) => node.matches(":modal")), true);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await review.evaluate((node) => node === document.activeElement), true);
    await review.click();
    await dialog.getByRole("button", { name: "Cancel changes" }).click();
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await review.evaluate((node) => node === document.activeElement), true);
    await review.click();
    const confirm = page.getByRole("button", { name: "Confirm save" });
    await confirm.focus();
    await page.keyboard.press("Tab");
    assert.equal(
      await dialog
        .getByRole("button", { name: "Cancel changes", exact: true })
        .evaluate((node) => node === document.activeElement),
      true,
    );
    await page.keyboard.press("Shift+Tab");
    assert.equal(await confirm.evaluate((node) => node === document.activeElement), true);
    await page.getByRole("button", { name: "Confirm save" }).click();
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await page.getByRole("status").filter({ hasText: "Saved Ada." }).count(), 1);
    for (const theme of ["light", "dark"]) {
      await page.getByLabel("Appearance", { exact: true }).selectOption(theme);
      await page.locator(`html[data-theme="${theme}"]`).waitFor({ state: "attached" });
      await page.evaluate(waitForFiniteAnimations);
      assert.equal(
        await page.evaluate(() => localStorage.getItem("published-consumer:theme")),
        theme,
      );
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 900 });
        const appearance = await name.evaluate((node) => {
          const style = getComputedStyle(node);
          return {
            background: style.backgroundColor,
            border: style.borderStyle,
            token: getComputedStyle(document.documentElement)
              .getPropertyValue("--wm-color-bg")
              .trim(),
            overflow: document.documentElement.scrollWidth > innerWidth,
          };
        });
        assert.equal(appearance.border, "solid", "Explicit theme CSS must style native controls");
        assert.notEqual(appearance.background, "rgba(0, 0, 0, 0)");
        assert.ok(appearance.token, "Canonical theme token must be loaded");
        assert.equal(appearance.overflow, false);
        appearances[`${theme}-${width}`] = appearance;
      }
    }
    assert.notEqual(appearances["light-390"].background, appearances["dark-390"].background);
    assert.equal(appearances["dark-390"].background, appearances["dark-1280"].background);
    await page.reload();
    await name.waitFor();
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    assert.deepEqual(failures, [], "Published app has runtime/console errors");
    const unstyled = await browser.newPage();
    let blockedCss = 0;
    await unstyled.route(/\/@wintermuted\/ui-theme\/index\.css(?:\?|$)/, (route) => {
      blockedCss++;
      return route.fulfill({ contentType: "application/javascript", body: "" });
    });
    await unstyled.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
    await unstyled.getByRole("textbox", { name: "Display name" }).waitFor();
    assert.ok(blockedCss > 0, "Negative control must intercept the explicit theme import");
    assert.equal(
      await unstyled.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--wm-color-bg").trim(),
      ),
      "",
      "Missing CSS must not be hidden by workspace/global styles",
    );
    await unstyled.close();
  } finally {
    await browser?.close();
    await server.close();
  }
  if (!packageOnly) await checkPublishedBuilds(app, runNpm);
  const report = {
    schemaVersion: 1,
    isolatedOutsideRepository: true,
    skill,
    packages: origins,
    peers: pins.peers,
    documentation,
    appearances,
    missingCssNegativeControl: "passed",
    rendered: "passed",
    buildsAndDeclarations: packageOnly ? "not-run" : "passed",
  };
  if (reportPath) {
    mkdirSync(dirname(reportPath), { recursive: true });
    writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  }
  console.log(JSON.stringify(report, null, 2));
}

export function runPublishedCompiler(app, args, execute = execFileSync) {
  const manifestPath = require.resolve("typescript/package.json");
  const compiler = resolve(dirname(manifestPath), readJson(manifestPath).bin.tsc);
  return execute(process.execPath, [compiler, ...args], { cwd: app, stdio: "inherit" });
}

export function preparePublishedJavaScript(
  app,
  compile = (args) => runPublishedCompiler(app, args),
) {
  writeFileSync(join(app, "styles.d.ts"), 'declare module "@wintermuted/ui-theme/index.css";\n');
  for (const moduleResolution of ["bundler", "NodeNext"]) {
    writeFileSync(
      join(app, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          noEmit: true,
          moduleResolution,
          module: moduleResolution === "NodeNext" ? "NodeNext" : "ESNext",
          target: "ES2020",
          jsx: "react-jsx",
          esModuleInterop: true,
          skipLibCheck: false,
          noUncheckedSideEffectImports: true,
        },
        files: ["main.tsx", "styles.d.ts"],
      }),
    );
    compile(["-p", join(app, "tsconfig.json")]);
  }
  compile([
    "-p",
    join(app, "tsconfig.json"),
    "--noEmit",
    "false",
    "--module",
    "ESNext",
    "--moduleResolution",
    "bundler",
    "--outDir",
    join(app, "webpack-entry"),
  ]);
  return "./webpack-entry/main.js";
}

async function checkPublishedBuilds(app, runNpm) {
  runNpm(
    [
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--save-dev",
      "@types/react@18",
      "@types/react-dom@18",
    ],
    app,
  );
  const entry = preparePublishedJavaScript(app);
  await build({ root: app, configFile: false, logLevel: "warn" });
  const webpack = require("webpack");
  await new Promise((ok, fail) => {
    const compiler = webpack({
      mode: "production",
      context: app,
      entry,
      output: { path: join(app, "webpack-dist"), filename: "bundle.js" },
      module: {
        rules: [
          { test: /\.css$/, use: [require.resolve("style-loader"), require.resolve("css-loader")] },
        ],
      },
    });
    compiler.run((error, stats) =>
      compiler.close((closeError) => {
        if (error || closeError || stats?.hasErrors())
          fail(error || closeError || new Error(stats.toString("errors-only")));
        else ok();
      }),
    );
  });
}
