import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

async function assertFlush(card) {
  const geometry = await card.evaluate((node) => {
    const pane = node.querySelector(".wm-code-preview-source");
    const sample = pane.querySelector(".code-sample");
    const outer = pane.getBoundingClientRect(),
      inner = sample.getBoundingClientRect();
    return {
      left: inner.left - outer.left,
      right: outer.right - inner.right,
      top: inner.top - outer.top,
      bottom: outer.bottom - inner.bottom,
      border: parseFloat(getComputedStyle(pane).borderTopWidth),
    };
  });
  assert.ok(
    Math.abs(geometry.left) <= 1 &&
      Math.abs(geometry.right) <= 1 &&
      Math.abs(geometry.top - geometry.border) <= 1 &&
      Math.abs(geometry.bottom) <= 1,
    JSON.stringify(geometry),
  );
}

test(
  "CodePreview modular CSS fills the source pane without base resets and contains long code",
  { timeout: 30000 },
  async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      const requested = new Set();
      await page.route("https://code-preview.test/**", async (route) => {
        const file = new URL(route.request().url()).pathname.slice(1);
        assert.ok(
          ["tokens.css", "components/code-preview.css", "components/code-block.css"].includes(file),
          file,
        );
        requested.add(file);
        await route.fulfill({
          contentType: "text/css",
          body: await readFile(
            new URL(`../packages/ui-theme/styles/${file}`, import.meta.url),
            "utf8",
          ),
        });
      });
      await page.setContent(`<link rel="stylesheet" href="https://code-preview.test/tokens.css">
      <link rel="stylesheet" href="https://code-preview.test/components/code-preview.css">
      <div class="wm-code-preview">
        <div class="wm-code-preview-demo"><a href="#source">Preview link</a></div>
        <div class="wm-code-preview-source"><div class="code-sample" data-lang="js">
          <button type="button" class="code-copy-btn" aria-label="Copy source">Copy</button>
          <pre id="source" class="code-block" tabindex="0" role="region" aria-label="Long source"><code>const text = "${"long".repeat(100)}";</code></pre>
        </div></div>
      </div>`);
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector(".wm-code-preview")).display === "grid",
      );
      const card = page.locator(".wm-code-preview");
      for (const width of [1440, 320]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of ["light", "dark"]) {
          for (const direction of ["ltr", "rtl"]) {
            await page.locator("html").evaluate(
              (node, { theme, direction }) => {
                node.dataset.theme = theme;
                node.dir = direction;
              },
              { theme, direction },
            );
            await assertFlush(card);
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
              true,
            );
            assert.equal(
              await card.locator("pre").evaluate((node) => node.scrollWidth > node.clientWidth),
              true,
            );
          }
        }
      }
      assert.ok(
        requested.has("components/code-block.css"),
        "The public sheet loads its code-block dependency",
      );
      await page.getByRole("button", { name: "Copy source" }).focus();
      await page.keyboard.press("Tab");
      const source = page.getByRole("region", { name: "Long source" });
      assert.equal(await source.evaluate((node) => node === document.activeElement), true);
      assert.equal(await source.evaluate((node) => getComputedStyle(node).outlineStyle), "solid");
    } finally {
      await browser.close();
    }
  },
);

test(
  "CodePreview native and React showcase examples share flush layout and preserve preview interaction",
  { timeout: 60000 },
  async () => {
    const cacheDir = await mkdtemp(join(tmpdir(), "wm-code-preview-vite-"));
    let server, browser;
    try {
      server = await createServer({
        cacheDir,
        configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
        server: { host: "127.0.0.1", port: 0, open: false },
      });
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      await page.goto(`${base}code-block.html#code-preview`);
      await assertFlush(page.locator(".wm-code-preview"));
      await page.goto(`${base}react.html`);
      const card = page.locator("[data-react-code-preview]");
      await card.waitFor();
      for (const width of [1440, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await assertFlush(card);
        assert.equal(
          await card
            .locator(".wm-code-preview-source")
            .evaluate((node) => node.scrollWidth <= node.clientWidth),
          true,
        );
      }
      const button = card.getByRole("button", { name: "Preview clicks: 0" });
      await button.focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(() =>
        document
          .querySelector("[data-react-code-preview] code")
          .textContent.includes("Preview clicks: 1"),
      );
      assert.equal(
        await card
          .getByRole("button", { name: "Preview clicks: 1" })
          .evaluate((node) => node === document.activeElement),
        true,
      );
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await server?.close();
      await rm(cacheDir, { recursive: true, force: true });
    }
  },
);
