import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { site } from "../packages/showcase/src/site.config.mjs";
import {
  apps,
  deploymentUrl,
  resolveHostedUrls,
} from "../packages/showcase/src/templates/hosting.mjs";
import { renderPage } from "../packages/showcase/src/templates/layout.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8").replaceAll("\r\n", "\n");
const unhosted = { ...site };
delete unhosted.url;
const hosted = (deployment) => ({ ...unhosted, url: new URL("showcase/", deployment).href });
const deployments = ["https://docs.example.test/", "https://docs.example.test/ui/"];
const render = (file, config) => {
  const page = site.pages.find((entry) => entry.file === file);
  const html = renderPage(read(`packages/showcase/src/pages/${page.source}`), file, config);
  return new JSDOM(html);
};

test("SITE_URL names an https deployment root, at a domain root or under a path", () => {
  for (const [value, expected] of [
    ["", undefined],
    ["https://docs.example.test", "https://docs.example.test/"],
    ["https://docs.example.test/", "https://docs.example.test/"],
    ["https://docs.example.test/ui", "https://docs.example.test/ui/"],
    ["https://docs.example.test/ui/", "https://docs.example.test/ui/"],
  ])
    assert.equal(deploymentUrl(value), expected, value);
  for (const value of [
    "http://docs.example.test/",
    "docs.example.test",
    "/ui/",
    "https://user:secret@docs.example.test/",
    "https://docs.example.test/?ref=1",
    "https://docs.example.test/#top",
  ])
    assert.throws(() => deploymentUrl(value), /SITE_URL/, value);
});

test("the showcase URL comes only from SITE_URL, at a domain root or under a path", () => {
  const configUrl = (value) => {
    const env = { ...process.env };
    delete env.SITE_URL;
    if (value !== undefined) env.SITE_URL = value;
    const config = new URL("packages/showcase/src/site.config.mjs", root).href;
    return execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `const { site } = await import(${JSON.stringify(config)}); process.stdout.write(String(site.url));`,
      ],
      { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
  };
  assert.equal(configUrl(undefined), "undefined");
  assert.equal(configUrl(""), "undefined");
  assert.equal(configUrl("https://docs.example.test"), "https://docs.example.test/showcase/");
  assert.equal(configUrl("https://docs.example.test/ui"), "https://docs.example.test/ui/showcase/");
  assert.throws(() => configUrl("http://docs.example.test/"), /SITE_URL must be an https URL/);
});

test("the about page's badges read the deployment's own data, or say it isn't published", () => {
  const badges = {
    "WCAG 2.2 AA checks": "badges/accessibility.json",
    "React unit line coverage": "coverage/lines.json",
    "React unit branch coverage": "coverage/branches.json",
    "React unit function coverage": "coverage/functions.json",
  };
  for (const deployment of deployments) {
    const dom = render("about.html", hosted(deployment));
    for (const [alt, path] of Object.entries(badges))
      assert.equal(
        dom.window.document.querySelector(`img[alt="${alt}"]`).getAttribute("src"),
        `https://img.shields.io/endpoint?url=${encodeURIComponent(new URL(path, deployment).href)}`,
        alt,
      );
    dom.window.close();
  }
  const dom = render("about.html", hosted(deployments[1]));
  assert.equal(
    dom.window.document.querySelector('img[alt="WCAG 2.2 AA checks"]').getAttribute("src"),
    "https://img.shields.io/endpoint?url=https%3A%2F%2Fdocs.example.test%2Fui%2Fbadges%2Faccessibility.json",
  );
  dom.window.close();
  const unpublished = render("about.html", unhosted);
  const { document } = unpublished.window;
  for (const alt of Object.keys(badges))
    assert.match(
      document.querySelector(`img[alt="${alt}: not published"]`).getAttribute("src"),
      /^https:\/\/img\.shields\.io\/badge\/[^/]+-not%20published-6e7781$/,
      alt,
    );
  assert.equal(document.querySelectorAll('img[src*="/endpoint?"]').length, 0);
  unpublished.window.close();
});

test("app links and Storybook refs each come from the app's one URL in apps.json", async () => {
  const urls = Object.values(apps).map((app) => app.url);
  for (const file of ["index.html", "projects.html"])
    for (const config of [unhosted, hosted(deployments[1])]) {
      const dom = render(file, config);
      const links = [...dom.window.document.querySelectorAll("a[href]")]
        .map((link) => link.getAttribute("href"))
        .filter((href) => urls.includes(href));
      assert.deepEqual([...new Set(links)].sort(), [...urls].sort(), file);
      dom.window.close();
    }
  const pages = new URL("packages/showcase/src/pages/", root);
  for (const file of readdirSync(pages, { recursive: true }).filter((name) =>
    name.endsWith(".html"),
  )) {
    const source = readFileSync(new URL(file.replaceAll("\\", "/"), pages), "utf8");
    assert.doesNotMatch(source, /github\.io/, file);
    for (const url of urls) assert.ok(!source.includes(url), `${file} repeats ${url}`);
  }
  const { default: config } = await import("../packages/storybook/.storybook/main.ts");
  assert.deepEqual(config.refs, {
    "game-of-life": {
      title: apps["game-of-life"].title,
      url: `${apps["game-of-life"].url}storybook/`,
    },
    "icon-builder": {
      title: apps["icon-builder"].title,
      url: `${apps["icon-builder"].url}storybook/`,
    },
    overworld: { title: apps.overworld.title, url: `${apps.overworld.url}storybook/` },
  });
  assert.doesNotMatch(read("packages/storybook/.storybook/main.ts"), /https?:\/\//);
  assert.throws(
    () => resolveHostedUrls('<a href="app:unknown">Unknown</a>', unhosted, "page.html"),
    /Unknown app link in page\.html: unknown/,
  );
  assert.throws(
    () => resolveHostedUrls('<img src="site-badge:../data.json" />', unhosted, "page.html"),
    /Unresolved app link or site badge in page\.html/,
  );
});

test("every deploy, preview and release build names the Worker's custom domain", () => {
  const domain = read("wrangler.jsonc").match(
    /"routes": \[\{ "pattern": "([^"]+)", "custom_domain": true \}\]/,
  )[1];
  const address = `https://${domain}/`;
  const deploy = read(".github/workflows/deploy-showcase-pages.yml");
  const siteJob = deploy.slice(deploy.indexOf("\n  site:\n"), deploy.indexOf("\n  cloudflare:\n"));
  const settings = `${siteJob.slice(0, siteJob.indexOf("\n    steps:\n"))}\n`;
  // The Storybook build rebuilds the showcase, which Nx never caches, so SITE_URL on the showcase
  // build's step alone was lost. The whole job, pull requests included, sets it.
  assert.ok(settings.includes(`\n      SITE_URL: ${address}\n`), settings);
  assert.equal(deploy.match(/^\s+SITE_URL:/gm).length, 1);
  for (const build of ["npm run showcase:build", "npm run storybook:build"])
    assert.ok(siteJob.includes(`      - run: ${build}\n`), build);
  const release = read(".github/workflows/auto-release.yml");
  const releaseBuild = release.slice(
    release.indexOf("      - name: Build and check the released showcase"),
    release.indexOf("      - name: Preserve the prepared release"),
  );
  const url = releaseBuild.indexOf(`\n          SITE_URL: ${address}\n`);
  assert.ok(url > 0 && url < releaseBuild.indexOf("npm run showcase:build"), releaseBuild);
  for (const [file, workflow] of [
    ["deploy-showcase-pages", deploy],
    ["auto-release", release],
  ]) {
    assert.doesNotMatch(workflow, /pages: read|configure-pages|\/pages"/, file);
    for (const [named] of workflow.matchAll(/https:\/\/[\w.-]+\.jnyeholt\.io\//g))
      assert.equal(named, address, file);
  }
  for (const file of readdirSync(new URL(".github/workflows/", root)))
    assert.doesNotMatch(read(`.github/workflows/${file}`), /github\.io/, file);
});
