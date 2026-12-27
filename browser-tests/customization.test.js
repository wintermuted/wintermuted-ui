import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { settleAnimations } from "./helpers/animations.js";
import { axeOptions } from "./helpers/axe.js";
import { externalRequests } from "./helpers/network.js";

test(
  "customization examples preserve native state, tokens, focus, density and responsive reading",
  { timeout: 90000 },
  async (t) => {
    // This server's virtual-entry plugin must not invalidate other tests' dependency cache.
    const cacheDir = await mkdtemp(join(tmpdir(), "wintermuted-customization-vite-"));
    t.after(() => rm(cacheDir, { recursive: true, force: true }));
    const server = await createServer({
      cacheDir,
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
      plugins: [
        {
          name: "customization-modular-consumer",
          resolveId(id) {
            if (id === "/customization-modular-entry.js") return "\0customization-modular-entry";
          },
          load(id) {
            if (id !== "\0customization-modular-entry") return;
            return `
          import { createElement } from "react";
          import { createRoot } from "react-dom/client";
          import "@wintermuted/ui-theme/styles/tokens.css";
          import "@wintermuted/ui-theme/styles/components/button.css";
          import { CustomizationExample } from "/examples/customization/CustomizationExample.tsx";
          createRoot(document.getElementById("root")).render(createElement(CustomizationExample));
        `;
          },
          configureServer(server) {
            server.middlewares.use((request, response, next) => {
              if (request.url !== "/showcase/customization-modular.html") return next();
              response.setHeader("Content-Type", "text/html");
              response.end(
                '<!doctype html><html lang="en"><title>Modular React consumer</title><body><div id="root"></div><script type="module" src="/showcase/customization-modular-entry.js"></script></body></html>',
              );
            });
          },
        },
      ],
    });
    let browser;
    try {
      await listenTestServer(server);
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      browser = await chromium.launch();
      const context = await browser.newContext();
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      await context.grantPermissions(["clipboard-read", "clipboard-write"], {
        origin: new URL(base).origin,
      });
      const page = await context.newPage();
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      await page.goto(`${base}customization.html`, { waitUntil: "domcontentloaded" });
      const workspace = page.getByRole("region", { name: "React review workspace" });
      const button = workspace.getByRole("button", { name: "Mark reviewed", exact: true });
      await button.waitFor();
      for (const [id, file] of [
        ["html", "customization.html"],
        ["css", "customization.css"],
        ["react", "CustomizationExample.tsx"],
      ]) {
        const source = await readFile(
          new URL(`../packages/showcase/src/examples/customization/${file}`, import.meta.url),
          "utf8",
        );
        const code = page.locator(`#customization-${id}-source`);
        assert.equal((await code.textContent()).trim(), source.trim());
        const copy = code
          .locator("xpath=ancestor::div[contains(@class, 'code-sample')]")
          .getByRole("button");
        await copy.click();
        await copy.filter({ hasText: "Copied!" }).waitFor();
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), source.trim());
      }
      await button.focus();
      await page.keyboard.press("Space");
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      assert.equal(await button.evaluate((node) => getComputedStyle(node).borderStyle), "dashed");
      await workspace
        .getByRole("status")
        .filter({ hasText: "Marked reviewed for this visit." })
        .waitFor();
      await page.keyboard.press("Enter");
      assert.equal(await button.getAttribute("aria-pressed"), "false");
      assert.equal(
        await workspace.getByRole("button", { name: "Review unavailable" }).isDisabled(),
        true,
      );
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });
      const axe = await readFile(
        createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
        "utf8",
      );
      await page.addScriptTag({ content: axe });
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((node, value) => (node.dataset.theme = value), theme);
        await settleAnimations(page);
        const colors = await button.evaluate((node) => {
          const style = getComputedStyle(node);
          const root = getComputedStyle(document.documentElement);
          return {
            accent: style.getPropertyValue("--wm-color-accent").trim(),
            success: style.getPropertyValue("--wm-color-success").trim(),
            outerAccent: root.getPropertyValue("--wm-color-accent").trim(),
            height: node.getBoundingClientRect().height,
          };
        });
        assert.equal(colors.accent, colors.success);
        assert.notEqual(colors.accent, colors.outerAccent);
        assert.ok(colors.height >= 48);
        for (const width of [1280, 390]) {
          await page.setViewportSize({ width, height: 900 });
          for (const selector of [
            ".docs-sidebar-toggle",
            ".docs-topbar-github",
            ".docs-theme-chooser:has([data-theme-select]) .docs-theme-trigger",
            "#site-palette-trigger",
          ]) {
            const icon = page.locator(`${selector} svg`).first();
            await icon.waitFor({ state: "attached" });
            if (await page.locator(selector).isVisible()) {
              assert.equal(await icon.isVisible(), true, selector);
              assert.ok(
                await icon.evaluate((node) => node.getBoundingClientRect().width > 0),
                selector,
              );
            }
          }
          const overflow = await page.evaluate(() =>
            [...document.querySelectorAll(".docs-main *")]
              .filter(
                (node) =>
                  node.getBoundingClientRect().right > innerWidth &&
                  getComputedStyle(node).position !== "fixed",
              )
              .map((node) => `${node.tagName}.${node.className}`)
              .slice(0, 10),
          );
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            true,
            `${theme}/${width} overflows: ${overflow.join(", ")}`,
          );
          await button.focus();
          await page.keyboard.press("Tab");
          await page.keyboard.press("Shift+Tab");
          assert.notEqual(
            await button.evaluate((node) => getComputedStyle(node).outlineStyle),
            "none",
          );
          await page.evaluate(() => scrollTo(0, 0));
          if (artifacts) {
            await page.screenshot({
              path: join(artifacts, `customization-${theme}-${width}.png`),
              fullPage: true,
              animations: "disabled",
            });
            await page.screenshot({
              path: join(artifacts, `customization-overview-${theme}-${width}.png`),
              animations: "disabled",
            });
          }
          const violations = await page.evaluate(
            async (options) =>
              (await window.axe.run(".docs-main", options)).violations.map((item) => ({
                id: item.id,
                targets: item.nodes.map((node) => node.target),
              })),
            axeOptions,
          );
          assert.deepEqual(violations, [], `${theme}/${width}`);
        }
      }
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`${base}installation.html`, { waitUntil: "domcontentloaded" });
      if (artifacts)
        await page.screenshot({
          path: join(artifacts, "customization-installation-after.png"),
          animations: "disabled",
        });
      await page
        .getByRole("link", { name: "Read the practical customization guide", exact: true })
        .click();
      await page.waitForURL(`${base}customization.html`);
      assert.deepEqual(failures, []);
      const modular = await context.newPage();
      const styles = await Promise.all(
        [
          "../packages/ui-theme/styles/tokens.css",
          "../packages/ui-theme/styles/components/button.css",
          "../packages/showcase/src/examples/customization/customization.css",
        ].map((path) => readFile(new URL(path, import.meta.url), "utf8")),
      );
      const html = await readFile(
        new URL(
          "../packages/showcase/src/examples/customization/customization.html",
          import.meta.url,
        ),
        "utf8",
      );
      await modular.setContent(
        `<!doctype html><html lang="en"><title>Modular consumer</title><style>${styles.join("\n")}</style><body>${html}</body></html>`,
      );
      assert.equal(
        await modular.locator("body").evaluate((node) => getComputedStyle(node).marginTop),
        "8px",
        "base document reset stays optional",
      );
      assert.ok(
        await modular
          .getByRole("link")
          .evaluate((node) => node.getBoundingClientRect().height >= 48),
      );
      assert.equal(await modular.getByRole("button").isDisabled(), true);
      await modular.goto(`${base}customization-modular.html`, { waitUntil: "domcontentloaded" });
      const modularButton = modular.getByRole("button", { name: "Mark reviewed", exact: true });
      await modularButton.waitFor();
      assert.equal(
        await modular.locator("body").evaluate((node) => getComputedStyle(node).marginTop),
        "8px",
        "copying React must not import base defaults",
      );
      assert.ok(await modularButton.evaluate((node) => node.getBoundingClientRect().height >= 48));
      await modularButton.click();
      assert.equal(await modularButton.getAttribute("aria-pressed"), "true");
      await modular.close();
      await context.close();
      const noScript = await browser.newContext({ javaScriptEnabled: false });
      const plain = await noScript.newPage();
      await plain.goto(`${base}customization.html`, { waitUntil: "domcontentloaded" });
      assert.equal(await plain.locator("noscript").isVisible(), true);
      const markdown = await noScript.request.get(`${base}agent-docs/customization.md`);
      assert.equal(markdown.status(), 200);
      assert.match(await markdown.text(), /export function CustomizationExample/);
      await noScript.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
