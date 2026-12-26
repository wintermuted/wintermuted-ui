import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { retryingFetch } from "./check-published-consumer.mjs";
import { inspectPublication } from "./release-publication.mjs";

const url = "https://wintermuted.github.io/wintermuted-ui/releases/index.json";

// Answers each request with the next scripted reply: a status code, a Response or an error to throw.
function scripted(replies) {
  const calls = [];
  const request = async (target, options) => {
    calls.push({ url: String(target), options });
    const reply = replies.shift();
    if (reply instanceof Error) throw reply;
    return reply instanceof Response ? reply : new Response(`status ${reply}`, { status: reply });
  };
  return { calls, request };
}

function retrying(replies) {
  const { calls, request } = scripted(replies);
  const waits = [];
  const fetchWithRetry = (target, options) =>
    retryingFetch(target, options, {
      request,
      wait: async (delay) => {
        waits.push(delay);
      },
    });
  return { calls, waits, fetchWithRetry };
}

test("a 503 followed by a success returns the success after one short wait", async () => {
  const { calls, waits, fetchWithRetry } = retrying([503, Response.json({ schemaVersion: 1 })]);
  const response = await fetchWithRetry(url);
  assert.deepEqual(await response.json(), { schemaVersion: 1 });
  assert.equal(calls.length, 2);
  assert.deepEqual(waits, [500]);
});

test("a 429 and a network error are retried like a 5xx", async () => {
  const dropped = new TypeError("fetch failed", { cause: new Error("ECONNRESET") });
  const { calls, waits, fetchWithRetry } = retrying([429, dropped, 502, 200]);
  assert.equal((await fetchWithRetry(url)).status, 200);
  assert.equal(calls.length, 4);
  assert.deepEqual(waits, [500, 1000, 2000]);
});

test("a request that keeps failing fails with its URL and last status", async () => {
  const { calls, waits, fetchWithRetry } = retrying([503, 503, 500, 503]);
  await assert.rejects(fetchWithRetry(url), {
    message: `Request failed after 4 attempts: ${url}: HTTP 503`,
  });
  assert.equal(calls.length, 4);
  assert.deepEqual(waits, [500, 1000, 2000]);

  const network = retrying(
    Array.from(
      { length: 4 },
      () => new TypeError("fetch failed", { cause: new Error("getaddrinfo ENOTFOUND") }),
    ),
  );
  await assert.rejects(network.fetchWithRetry(url), {
    message: `Request failed after 4 attempts: ${url}: fetch failed (getaddrinfo ENOTFOUND)`,
  });
});

test("a 404 or other 4xx returns at once without retrying", async () => {
  for (const status of [400, 403, 404]) {
    const { calls, waits, fetchWithRetry } = retrying([status, 200]);
    assert.equal((await fetchWithRetry(url)).status, status);
    assert.equal(calls.length, 1);
    assert.deepEqual(waits, []);
  }
});

test("each attempt keeps the caller's options and gets its own unexpired timeout", async () => {
  const { calls, fetchWithRetry } = retrying([503, 200]);
  await fetchWithRetry(url, { redirect: "error", signal: AbortSignal.abort() });
  assert.equal(calls.length, 2);
  for (const { options } of calls) {
    assert.equal(options.redirect, "error");
    assert.equal(options.signal.aborted, false);
  }
  assert.notEqual(calls[0].options.signal, calls[1].options.signal);
});

test("inspectPublication survives a registry 503 through the retrying fetch, and a 404 still means unpublished", async () => {
  const name = "@wintermuted/ui-theme";
  const version = "1.2.3";
  const bytes = Buffer.from("published fixture");
  const tarball = `https://registry.npmjs.org/@wintermuted/ui-theme/-/ui-theme-${version}.tgz`;
  const manifest = {
    name,
    version,
    dist: {
      tarball,
      shasum: createHash("sha1").update(bytes).digest("hex"),
      integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}`,
    },
  };
  const published = retrying([503, Response.json(manifest), 503, new Response(bytes)]);
  const publication = await inspectPublication(name, version, published.fetchWithRetry, {
    includeTarball: true,
  });
  assert.deepEqual(publication.bytes, bytes);
  assert.deepEqual(
    published.calls.map((call) => call.url),
    [
      `https://registry.npmjs.org/${encodeURIComponent(name)}/${version}`,
      `https://registry.npmjs.org/${encodeURIComponent(name)}/${version}`,
      tarball,
      tarball,
    ],
  );

  const missing = retrying([404]);
  assert.equal(await inspectPublication(name, version, missing.fetchWithRetry), null);
  assert.equal(missing.calls.length, 1);

  const down = retrying([503, 503, 503, 503]);
  await assert.rejects(
    inspectPublication(name, version, down.fetchWithRetry),
    /Request failed after 4 attempts: https:\/\/registry\.npmjs\.org\/.+: HTTP 503/,
  );
});
