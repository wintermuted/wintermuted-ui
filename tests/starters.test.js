import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { once } from "node:events";
import { h, act, render, screen, fireEvent, theme, setSystemTheme } from "./react/setup.js";
import { hydrateRoot } from "react-dom/client";

const base = new URL("../starters/", import.meta.url);
const { App: ClientApp } = await import("../starters/react/app.js");
const { App: SsrApp } = await import("../starters/ssr/app.js");
const { storageKey } = await import("../starters/ssr/theme-config.js");
const { renderDocument } = await import("../starters/ssr/document.js");
const { createStarterServer } = await import("../starters/ssr/server.mjs");

test("starters are external manifests with public exports and complete entry files", () => {
  for (const mode of ["css-only", "react", "ssr"]) {
    const directory = new URL(`${mode}/`, base);
    const manifest = JSON.parse(readFileSync(new URL("package.json", directory), "utf8"));
    assert.equal(manifest.private, true);
    assert.equal(manifest.workspaces, undefined);
    assert.equal(manifest.dependencies["@wintermuted/ui-theme"], "^2.0.2");
    assert.equal(manifest.dependencies["react-select"], undefined);
    assert.equal(manifest.dependencies["@wintermuted/ui-react-select"], undefined);
    assert.equal(manifest.dependencies.react, mode === "css-only" ? undefined : "^18.3.1");
    assert.equal(manifest.dependencies["react-dom"], mode === "css-only" ? undefined : "^18.3.1");
    assert.equal(readdirSync(directory).includes("package-lock.json"), false);
    const entry = readFileSync(
      new URL(mode === "ssr" ? "client.js" : "main.js", directory),
      "utf8",
    );
    assert.match(entry, /import "@wintermuted\/ui-theme\/index\.css"/);
    for (const file of readdirSync(directory).filter((file) => /\.(?:js|mjs)$/.test(file))) {
      const code = readFileSync(new URL(file, directory), "utf8");
      assert.doesNotMatch(
        code,
        /packages\/|workspace:|file:|@wintermuted\/ui-theme\/(?:react|theme)/,
      );
      for (const match of code.matchAll(/from "(\.[^"]+)"|import "(\.[^"]+)"/g)) {
        assert.doesNotThrow(() => readFileSync(new URL(match[1] ?? match[2], directory)));
      }
    }
  }
});

test("client starter increments and persists its labeled theme choice", () => {
  render(h(ClientApp));
  fireEvent.click(screen.getByRole("button", { name: "Add one" }));
  assert.equal(screen.getByRole("status").textContent, "Count: 1");
  fireEvent.change(screen.getByLabelText("Appearance"), { target: { value: "dark" } });
  assert.equal(window.localStorage.getItem("react-starter:theme"), "dark");
  assert.equal(document.documentElement.dataset.theme, "dark");
});

test("CSS-only entry supplies native behavior without a React runtime", () => {
  document.body.innerHTML = new window.DOMParser().parseFromString(
    readFileSync(new URL("css-only/index.html", base), "utf8"),
    "text/html",
  ).body.innerHTML;
  try {
    const entry = readFileSync(new URL("css-only/main.js", base), "utf8");
    window.eval(entry.replace(/^import "[^"]+";\r?$/gm, ""));
    fireEvent.click(document.getElementById("increment"));
    assert.equal(document.getElementById("count").textContent, "Count: 1");
  } finally {
    document.body.innerHTML = "";
  }
});

test("SSR bootstrap precedes CSS and hydrates deterministic markup with saved preferences", async () => {
  const html = renderDocument({
    nonce: "test-nonce",
    cssHrefs: ["/assets/theme.css"],
    clientSrc: "/assets/client.js",
  });
  const parsed = new window.DOMParser().parseFromString(html, "text/html");
  const bootstrap = parsed.querySelector("head script");
  assert.equal(bootstrap.nonce, "test-nonce");
  assert.equal(bootstrap.hasAttribute("type"), false);
  assert.equal(bootstrap.hasAttribute("defer"), false);
  assert.ok(html.indexOf("</script>") < html.indexOf('rel="stylesheet"'));
  assert.equal(parsed.querySelector("body script").nonce, "test-nonce");
  assert.equal(parsed.querySelector("#root select"), null);
  window.localStorage.setItem(storageKey, "dark");
  window.eval(bootstrap.textContent);
  assert.equal(document.documentElement.dataset.theme, "dark");
  assert.equal(document.documentElement.style.colorScheme, "dark");
  document.body.innerHTML = parsed.body.innerHTML;
  const errors = [];
  let root;
  try {
    theme.initTheme({ storageKey });
    await act(() => {
      root = hydrateRoot(document.getElementById("root"), h(SsrApp), {
        onRecoverableError: (error) => errors.push(error),
      });
    });
    assert.equal(screen.getByLabelText("Appearance").value, "dark");
    assert.deepEqual(errors, []);
    fireEvent.click(screen.getByRole("button", { name: "Add one" }));
    assert.equal(screen.getByRole("status").textContent, "Count: 1");
    fireEvent.change(screen.getByLabelText("Appearance"), { target: { value: "system" } });
    assert.equal(window.localStorage.getItem(storageKey), "system");
    await setSystemTheme(true);
    assert.equal(document.documentElement.dataset.theme, "dark");
  } finally {
    if (root) await act(() => root.unmount());
    document.body.innerHTML = "";
  }
});

test("SSR server serves manifest assets, fresh nonces, and honest HTTP failures", async () => {
  const temp = mkdtempSync(join(tmpdir(), "wm-starter-server-"));
  mkdirSync(join(temp, ".vite"));
  mkdirSync(join(temp, "assets"));
  writeFileSync(
    join(temp, ".vite", "manifest.json"),
    JSON.stringify({
      "client.js": {
        isEntry: true,
        file: "assets/client.js",
        css: ["assets/theme.css", "assets/app.css"],
      },
    }),
  );
  writeFileSync(join(temp, "assets", "client.js"), "// client fixture");
  writeFileSync(join(temp, "assets", "theme.css"), ":root { color-scheme: light; }");
  writeFileSync(join(temp, "assets", "app.css"), ".starter { padding: 2rem; }");
  const dist = pathToFileURL(temp + "/");
  const server = createStarterServer(dist);
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const url = `http://127.0.0.1:${server.address().port}`;
    const first = await fetch(url);
    const body = await first.text();
    const nonce = body.match(/nonce="([^"]+)"/)[1];
    assert.ok(first.headers.get("content-security-policy").includes(`'nonce-${nonce}'`));
    assert.ok(
      !first.headers
        .get("content-security-policy")
        .split("script-src")[1]
        .split(";")[0]
        .includes("unsafe-inline"),
    );
    assert.equal(first.headers.get("cache-control"), "no-store");
    assert.match(body, /\/assets\/theme\.css/);
    assert.match(body, /\/assets\/app\.css/);
    assert.ok(body.indexOf("</script>") < body.indexOf('rel="stylesheet"'));
    const second = await (await fetch(url)).text();
    assert.notEqual(second.match(/nonce="([^"]+)"/)[1], nonce);
    const css = await fetch(`${url}/assets/theme.css`);
    assert.equal(css.headers.get("content-type"), "text/css");
    assert.match(await css.text(), /color-scheme/);
    assert.equal((await fetch(`${url}/.vite/manifest.json`)).status, 404);
    assert.equal((await fetch(`${url}/server.mjs`)).status, 404);
    assert.equal((await fetch(`${url}/favicon.ico`)).status, 204);
    assert.equal((await fetch(url, { method: "POST" })).status, 405);
    assert.equal(await (await fetch(url, { method: "HEAD" })).text(), "");
    writeFileSync(
      join(temp, ".vite", "manifest.json"),
      '{"client.js":{"isEntry":true,"file":"assets/client.js"}}',
    );
    assert.throws(() => createStarterServer(dist), /Missing client entry or theme CSS/);
    writeFileSync(
      join(temp, ".vite", "manifest.json"),
      JSON.stringify({
        "client.js": { isEntry: true, file: "assets/missing.js", css: ["assets/theme.css"] },
      }),
    );
    assert.throws(() => createStarterServer(dist), /ENOENT/);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    rmSync(temp, { recursive: true, force: true });
  }
});
