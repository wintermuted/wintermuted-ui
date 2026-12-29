import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import {
  documentationPaths,
  initializeVersions,
  releaseChoices,
} from "../packages/showcase/src/examples/docs-versions.js";
import { renderPage } from "../packages/showcase/src/templates/layout.mjs";
import { site } from "../packages/showcase/src/site.config.mjs";

function identity(kind = "source", version = "1.2.0") {
  return {
    schemaVersion: 1,
    kind,
    sourceRevision: "a".repeat(40),
    sourceDirty: false,
    ...(kind === "release" ? { releaseTag: `showcase@${version}` } : {}),
    packages: Object.fromEntries(
      ["ui-theme", "ui-react", "ui-react-select", "showcase"].map((name) => [
        `@wintermuted/${name}`,
        {
          version: name === "showcase" ? version : name === "ui-react-select" ? "0.3.0" : "2.0.0",
          ...(kind === "release" && name !== "showcase"
            ? {
                registry: "https://registry.npmjs.org",
                shasum: "b".repeat(40),
                integrity: "sha512-YQ==",
              }
            : {}),
        },
      ]),
    ),
  };
}
const snapshot = (version) => ({
  ...identity("release", version),
  path: `./showcase-${version}/showcase/llms.txt`,
});
const index = (...versions) => ({ schemaVersion: 1, snapshots: versions.map(snapshot) });

function fixture(t, href = "https://example.test/repo/showcase/cards.html#usage") {
  const html = readFileSync(
    new URL("../packages/showcase/src/pages/foundations/cards.html", import.meta.url),
    "utf8",
  );
  const dom = new JSDOM(renderPage(html, "cards.html", site), { url: href });
  t.after(() => dom.window.close());
  const document = dom.window.document;
  return {
    window: dom.window,
    select: document.querySelector(".docs-topbar-version"),
    status: document.getElementById("docs-version-status"),
    label: document.getElementById("docs-version-identity"),
    fallback: document.getElementById("docs-version-fallback"),
    retry: document.getElementById("docs-version-retry"),
    details: document.querySelector(".docs-version-details"),
    control: document.querySelector(".docs-version-details > summary"),
  };
}
const settled = () => new Promise((resolve) => setImmediate(resolve));

// A host that redirects some pages, as Cloudflare's asset handling sends page.html to page.
// Like fetch, redirect "error" rejects any redirect and "follow" ends at the final address.
function redirectingHost(redirects, current = identity(), releases = index("1.0.0")) {
  const requests = [];
  const arrivedAt = (url) => {
    const response = new Response("");
    Object.defineProperty(response, "url", { value: url });
    return response;
  };
  const fetcher = async (url, init) => {
    requests.push([url, init.redirect]);
    if (url.endsWith("documentation.json")) return Response.json(current);
    if (url.endsWith("index.json")) return Response.json(releases);
    if (!redirects[url]) return arrivedAt(url);
    if (init.redirect !== "follow") throw new TypeError("Failed to fetch");
    return arrivedAt(redirects[url]);
  };
  return { fetcher, requests };
}

test("deployment resolution keeps production, previews and snapshots under the same Pages prefix", () => {
  for (const path of [
    "/repo/showcase/cards.html",
    "/repo/previews/pr-42/showcase/cards.html",
    "/repo/releases/showcase-1.0.0/showcase/",
  ]) {
    const paths = documentationPaths(`https://example.test${path}`);
    assert.equal(paths.source.href, "https://example.test/repo/showcase/");
    assert.equal(paths.index.href, "https://example.test/repo/releases/index.json");
  }
  assert.equal(
    documentationPaths("https://example.test/showcase/cards.html").index.pathname,
    "/releases/index.json",
  );
  assert.throws(() => documentationPaths("https://example.test/other/"), /supported showcase/);
});

test("release choices require sealed, local, unique identities and sort numerically newest first", () => {
  assert.deepEqual(
    releaseChoices(
      index("1.2.0", "1.10.0", "2.0.0"),
      "https://example.test/repo/releases/index.json",
    ).map((choice) => choice.label),
    ["showcase@2.0.0", "showcase@1.10.0", "showcase@1.2.0"],
  );
  for (const change of [
    (item) => (item.kind = "source"),
    (item) => (item.sourceDirty = true),
    (item) => (item.releaseTag = "showcase@9.0.0"),
    (item) => (item.path = "https://evil.test/showcase-1.0.0/showcase/llms.txt"),
    (item) => (item.path = "./../showcase/llms.txt"),
    (item) => delete item.packages["@wintermuted/ui-theme"].integrity,
    (item) => (item.packages["@wintermuted/ui-react"].version = "<script>"),
  ]) {
    const data = index("1.0.0");
    change(data.snapshots[0]);
    assert.throws(() => releaseChoices(data, "https://example.test/releases/index.json"));
  }
  assert.throws(
    () => releaseChoices(index("1.0.0", "1.0.0"), "https://example.test/releases/index.json"),
    /duplicate/,
  );
  assert.throws(() => releaseChoices({}, "https://example.test/releases/index.json"), /Invalid/);
});

test("source navigation shows independent package versions and preserves the page and anchor", async (t) => {
  const ui = fixture(t),
    navigated = [],
    requested = [];
  await initializeVersions(
    ui.window,
    async (url) => {
      requested.push(url);
      return Response.json(
        url.endsWith("documentation.json")
          ? identity()
          : url.endsWith("index.json")
            ? index("1.0.0")
            : {},
      );
    },
    (url) => navigated.push(url),
  );
  assert.match(
    ui.label.textContent,
    /Source documentation \(not a published package combination\).*ui-theme 2.0.0.*ui-react-select 0.3.0/,
  );
  assert.equal(ui.select.disabled, false);
  ui.select.value = "https://example.test/repo/releases/showcase-1.0.0/showcase/";
  ui.select.dispatchEvent(new ui.window.Event("change"));
  await settled();
  assert.deepEqual(navigated, [
    "https://example.test/repo/releases/showcase-1.0.0/showcase/cards.html#usage",
  ]);
  assert.ok(
    requested.includes("https://example.test/repo/releases/showcase-1.0.0/showcase/cards.html"),
  );
});

test("preview and released copies identify themselves rather than claiming source versions are published", async (t) => {
  for (const [path, current, expected] of [
    ["previews/pr-7", identity(), "This PR preview (source)"],
    ["releases/showcase-1.2.0", identity("release"), "showcase@1.2.0"],
  ]) {
    const ui = fixture(t, `https://example.test/repo/${path}/showcase/cards.html`);
    await initializeVersions(ui.window, async (url) =>
      Response.json(url.endsWith("documentation.json") ? current : index("1.2.0")),
    );
    assert.equal(ui.select.selectedOptions[0].textContent, expected);
    assert.ok([...ui.select.options].some((option) => option.textContent === "Latest source"));
    assert.equal(
      [...ui.select.options].filter((option) => option.value === ui.select.value).length,
      1,
    );
    assert.match(
      ui.label.textContent,
      current.kind === "release" ? /^Released documentation/ : /^Source documentation/,
    );
  }
});

test("a missing archived page offers an explicit version-home fallback without silently changing versions", async (t) => {
  const ui = fixture(t),
    navigated = [];
  await initializeVersions(
    ui.window,
    async (url) =>
      url.endsWith(".html")
        ? new Response("", { status: 404 })
        : Response.json(url.endsWith("documentation.json") ? identity() : index("1.0.0")),
    (url) => navigated.push(url),
  );
  ui.select.selectedIndex = 1;
  ui.select.dispatchEvent(new ui.window.Event("change"));
  await settled();
  assert.deepEqual(navigated, []);
  assert.match(ui.status.textContent, /This page is not available in showcase@1.0.0/);
  assert.equal(ui.fallback.hidden, false);
  assert.equal(
    ui.fallback.href,
    "https://example.test/repo/releases/showcase-1.0.0/showcase/index.html",
  );
  assert.equal(ui.select.value, "https://example.test/repo/showcase/");
  assert.equal(ui.details.open, false);
  assert.equal(ui.details.dataset.status, "warning");
  assert.equal(ui.control.title, ui.status.textContent);
});

test("pages the host redirects inside the chosen version open at their final address", async (t) => {
  const base = "https://example.test/repo";
  for (const { from, current, releases, choose, redirects, expected } of [
    {
      // A release home asks for index.html, which the host sends to the directory.
      from: `${base}/releases/showcase-1.2.0/showcase/`,
      current: identity("release"),
      releases: index("1.2.0"),
      choose: `${base}/showcase/`,
      redirects: { [`${base}/showcase/index.html`]: `${base}/showcase/` },
      expected: `${base}/showcase/`,
    },
    {
      // The search page writes search.html into its address; the anchor still carries over.
      from: `${base}/showcase/search.html?q=button#results`,
      current: identity(),
      releases: index("1.0.0"),
      choose: `${base}/releases/showcase-1.0.0/showcase/`,
      redirects: {
        [`${base}/releases/showcase-1.0.0/showcase/search.html`]: `${base}/releases/showcase-1.0.0/showcase/search`,
      },
      expected: `${base}/releases/showcase-1.0.0/showcase/search#results`,
    },
  ]) {
    const ui = fixture(t, from),
      host = redirectingHost(redirects, current, releases),
      navigated = [];
    await initializeVersions(ui.window, host.fetcher, (url) => navigated.push(url));
    ui.select.value = choose;
    ui.select.dispatchEvent(new ui.window.Event("change"));
    await settled();
    assert.deepEqual(navigated, [expected], from);
    assert.equal(ui.fallback.hidden, true);
    assert.doesNotMatch(ui.status.textContent, /Could not check/);
    for (const [url, redirect] of host.requests) {
      assert.equal(redirect, url.endsWith(".json") ? "error" : "follow", url);
    }
  }
});

test("a redirect that leaves the chosen version offers its home instead of following", async (t) => {
  const release = "https://example.test/repo/releases/showcase-1.0.0/showcase/";
  for (const target of [
    "https://elsewhere.test/repo/releases/showcase-1.0.0/showcase/cards",
    "https://example.test/repo/showcase/cards",
    "https://example.test/repo/releases/showcase-1.0.0/showcase-other/cards",
  ]) {
    const ui = fixture(t),
      host = redirectingHost({ [`${release}cards.html`]: target }),
      navigated = [];
    await initializeVersions(ui.window, host.fetcher, (url) => navigated.push(url));
    ui.select.value = release;
    ui.select.dispatchEvent(new ui.window.Event("change"));
    await settled();
    assert.deepEqual(navigated, [], target);
    assert.match(ui.status.textContent, /redirected outside showcase@1\.0\.0/);
    assert.equal(ui.fallback.hidden, false);
    assert.equal(ui.fallback.href, `${release}index.html`);
    assert.equal(ui.select.value, "https://example.test/repo/showcase/");
  }
});

test("empty, offline and malformed indexes retain readable docs with honest status and retry", async (t) => {
  const ui = fixture(t);
  let response = new Response("", { status: 503 });
  await initializeVersions(ui.window, async (url) =>
    url.endsWith("documentation.json") ? Response.json(identity()) : response.clone(),
  );
  assert.equal(ui.select.disabled, true);
  assert.equal(ui.retry.hidden, false);
  assert.equal(ui.details.open, false);
  assert.equal(ui.details.dataset.status, "error");
  assert.match(ui.control.title, /503/);
  assert.equal(ui.control.getAttribute("aria-describedby"), ui.status.id);
  assert.match(ui.status.textContent, /unavailable.*503/);
  response = Response.json(index());
  ui.details.open = true;
  ui.retry.click();
  await settled();
  assert.match(ui.status.textContent, /No sealed release snapshots/);
  assert.equal(ui.retry.hidden, true);
  assert.equal(ui.select.disabled, true);
  assert.equal(ui.details.dataset.status, "warning");
  assert.equal(ui.details.open, true, "an explicitly opened panel stays open on status updates");
});

test("destination request errors signal the icon without reopening a dismissed panel", async (t) => {
  const ui = fixture(t);
  let finishRequest;
  await initializeVersions(ui.window, async (url) =>
    url.endsWith(".html")
      ? new Promise((resolve) => {
          finishRequest = resolve;
        })
      : Response.json(url.endsWith("documentation.json") ? identity() : index("1.0.0")),
  );
  ui.details.open = true;
  ui.select.selectedIndex = 1;
  ui.select.dispatchEvent(new ui.window.Event("change"));
  ui.details.open = false;
  finishRequest(new Response("", { status: 503 }));
  await settled();
  assert.equal(ui.details.open, false);
  assert.equal(ui.details.dataset.status, "error");
  assert.match(ui.control.title, /503/);
  assert.equal(ui.fallback.hidden, false);
});

test("mismatched release identity is rejected and preset fragments are not transferred across versions", async (t) => {
  const mismatch = fixture(
    t,
    "https://example.test/repo/releases/showcase-2.0.0/showcase/cards.html",
  );
  await initializeVersions(mismatch.window, async () => Response.json(identity("release")));
  assert.match(mismatch.status.textContent, /does not match its release URL/);
  assert.equal(mismatch.select.disabled, true);
  const ui = fixture(t, "https://example.test/repo/showcase/theme-playground.html#preset=example"),
    navigated = [];
  await initializeVersions(
    ui.window,
    async (url) => Response.json(url.endsWith("documentation.json") ? identity() : index("1.0.0")),
    (url) => navigated.push(url),
  );
  ui.select.selectedIndex = 1;
  ui.select.dispatchEvent(new ui.window.Event("change"));
  await settled();
  assert.deepEqual(navigated, [
    "https://example.test/repo/releases/showcase-1.0.0/showcase/theme-playground.html",
  ]);
});
