import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

test(
  "documentation navigation uses sealed snapshots, retains pages and recovers from missing pages and offline indexes",
  { timeout: 90000 },
  async () => {
    let releasePage = "";
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
      plugins: [
        {
          // Like the Cloudflare Worker's asset handling, which sends page.html to page. It runs on
          // the server because routes don't see requests that follow a redirect fulfilled by a route.
          name: "redirect-archived-html",
          configureServer(dev) {
            dev.middlewares.use((request, response, next) => {
              const path = request.url.split("?")[0];
              if (path === "/releases/showcase-1.0.0/showcase/cards.html") {
                response.writeHead(307, { location: "/releases/showcase-1.0.0/showcase/cards" });
                return response.end();
              }
              if (path !== "/releases/showcase-1.0.0/showcase/cards") return next();
              response.writeHead(200, { "content-type": "text/html" });
              response.end(releasePage);
            });
          },
        },
      ],
    });
    let browser;
    try {
      await listenTestServer(server);
      const origin = `http://127.0.0.1:${server.httpServer.address().port}`,
        base = `${origin}/showcase/`;
      const archived = `${origin}/releases/showcase-1.0.0/showcase/`;
      const html = await (await fetch(`${base}cards.html`)).text();
      releasePage = html;
      const source = await (await fetch(`${base}agent-docs/documentation.json`)).json();
      const release = {
        ...source,
        kind: "release",
        sourceDirty: false,
        releaseTag: "showcase@1.0.0",
        packages: Object.fromEntries(
          Object.entries(source.packages).map(([name, data]) => [
            name,
            {
              ...data,
              ...(name === "@wintermuted/showcase"
                ? { version: "1.0.0" }
                : {
                    registry: "https://registry.npmjs.org",
                    shasum: "b".repeat(40),
                    integrity: "sha512-YQ==",
                  }),
            },
          ]),
        ),
      };
      const index = {
        schemaVersion: 1,
        snapshots: [{ ...release, path: "./showcase-1.0.0/showcase/llms.txt" }],
      };
      browser = await chromium.launch();
      const context = await browser.newContext();
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      let offline = false,
        missing = false,
        redirecting = false;
      await context.route("**/releases/index.json", (route) =>
        route.fulfill(offline ? { status: 503, body: "Offline" } : { json: index }),
      );
      await context.route("**/releases/showcase-1.0.0/showcase/**", (route) => {
        const url = route.request().url();
        if (url.endsWith("documentation.json")) return route.fulfill({ json: release });
        if (redirecting && /\/cards(?:\.html)?$/.test(new URL(url).pathname))
          return route.continue();
        return route.fulfill({ status: missing ? 404 : 200, contentType: "text/html", body: html });
      });
      const page = await context.newPage(),
        failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      await page.goto(`${base}cards.html#example`);
      const select = page.getByLabel("Select documentation version", { exact: true });
      const detailsControl = page.getByLabel("Documentation version details", { exact: true });
      const details = page.locator(".docs-version-details");
      async function assertIconColor(token) {
        for (const theme of ["light", "dark"]) {
          await page.locator("html").evaluate((root, theme) => (root.dataset.theme = theme), theme);
          await page.waitForFunction(
            (token) => {
              const control = document.querySelector(".docs-version-details > summary");
              const sample = document.createElement("span");
              sample.style.color = `var(${token})`;
              control.after(sample);
              const matches = getComputedStyle(control).color === getComputedStyle(sample).color;
              sample.remove();
              return matches;
            },
            token,
            { timeout: 5000 },
          );
        }
      }
      await page.waitForFunction(
        () =>
          document.getElementById("docs-version-status").textContent ===
          "Documentation versions ready.",
      );
      assert.equal(
        await page.locator(".docs-version-details").evaluate((node) => node.open),
        false,
      );
      assert.equal(await page.locator("#docs-version-kind").isVisible(), false);
      await detailsControl.focus();
      await page.keyboard.press("Enter");
      await page.getByText("Documentation versions ready.", { exact: true }).waitFor();
      assert.match(
        await page.locator("#docs-version-identity").textContent(),
        /Source documentation \(not a published package combination\)/,
      );
      await page.keyboard.press("Escape");
      assert.equal(await detailsControl.evaluate((node) => node === document.activeElement), true);
      assert.equal(
        await page.locator(".docs-version-details").evaluate((node) => node.open),
        false,
      );
      await select.focus();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await page.waitForURL(`${archived}cards.html#example`);
      await detailsControl.click();
      await page.getByText("Released docs: showcase@1.0.0", { exact: true }).waitFor();
      assert.equal(await select.inputValue(), archived);
      await select.selectOption(base);
      await page.waitForURL(`${base}cards.html#example`);
      await detailsControl.click();
      await page.getByText("Source docs (not a release)", { exact: true }).waitFor();
      await page.keyboard.press("Escape");

      redirecting = true;
      await select.selectOption(archived);
      await page.waitForURL(`${archived}cards#example`);
      redirecting = false;
      await page.goto(`${base}cards.html#example`);
      await page.waitForFunction(
        () =>
          document.getElementById("docs-version-status").textContent ===
          "Documentation versions ready.",
      );

      missing = true;
      await select.selectOption(archived);
      await page.waitForFunction(() =>
        document
          .getElementById("docs-version-status")
          .textContent.startsWith("This page is not available"),
      );
      assert.equal(await details.evaluate((node) => node.open), false);
      assert.equal(await details.getAttribute("data-status"), "warning");
      await assertIconColor("--wm-color-warning-text");
      await detailsControl.hover();
      await assertIconColor("--wm-color-warning-text");
      await detailsControl.click();
      await assertIconColor("--wm-color-warning-text");
      await page
        .getByText(
          "This page is not available in showcase@1.0.0. Open its documentation home instead.",
          { exact: true },
        )
        .waitFor();
      const fallback = page.getByRole("link", { name: "Open showcase@1.0.0 documentation home" });
      assert.equal(await fallback.getAttribute("href"), `${archived}index.html`);
      assert.equal(page.url(), `${base}cards.html#example`);
      offline = true;
      await page.reload();
      await page.waitForFunction(() =>
        document.getElementById("docs-version-status").textContent.includes("503"),
      );
      assert.equal(await details.evaluate((node) => node.open), false);
      assert.equal(await details.getAttribute("data-status"), "error");
      await assertIconColor("--wm-color-danger");
      assert.match(await detailsControl.getAttribute("title"), /503/);
      assert.equal(await detailsControl.getAttribute("aria-describedby"), "docs-version-status");
      await detailsControl.click();
      await assertIconColor("--wm-color-danger");
      await page.getByRole("button", { name: "Retry documentation versions" }).waitFor();
      assert.equal(await select.isDisabled(), true);
      assert.match(await page.locator("#docs-version-status").textContent(), /503/);
      offline = false;
      await page.getByRole("button", { name: "Retry documentation versions" }).click();
      await page.getByText("Documentation versions ready.", { exact: true }).waitFor();
      assert.equal(await details.getAttribute("data-status"), "ready");
      assert.equal(
        await details.evaluate((node) => node.open),
        true,
        "status recovery preserves the user's open panel",
      );
      await assertIconColor("--wm-color-text");
      assert.equal(await select.isEnabled(), true);
      await page.setViewportSize({ width: 390, height: 844 });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
      assert.equal(await select.isVisible(), true);
      const panel = page.locator(".docs-version-panel");
      assert.equal(
        await panel.evaluate((node) => {
          const bounds = node.getBoundingClientRect();
          return bounds.left >= 0 && bounds.right <= innerWidth;
        }),
        true,
      );
      await page
        .getByText(/^Source documentation \(not a published package combination\)/)
        .waitFor();
      await select.click();
      assert.equal(
        await page.locator(".docs-version-details").evaluate((node) => node.open),
        false,
      );
      assert.deepEqual(failures, []);
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
