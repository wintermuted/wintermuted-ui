import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { axeOptions } from "./helpers/axe.js";
import { externalRequests } from "./helpers/network.js";

test(
  "component discovery supports keyboard intents, runnable destinations, recovery and responsive browsing",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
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
      const page = await context.newPage(),
        failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      await page.goto(`${base}components.html`);
      const input = page.getByRole("searchbox", { name: "Component name or task" });
      await input.waitFor();
      await page
        .getByText("Enter a component name or task, or choose an example search.", { exact: true })
        .waitFor();
      assert.equal(
        await page
          .getByRole("button", { name: "Retry component catalog", exact: true })
          .isVisible(),
        false,
      );
      const intent = page.getByRole("button", { name: "Searchable selection", exact: true });
      await intent.focus();
      await page.keyboard.press("Enter");
      assert.equal(await input.inputValue(), "searchable selection");
      assert.equal(await input.evaluate((node) => node === document.activeElement), true);
      const result = page.locator("#component-search-results article").first();
      assert.equal(await result.getByRole("heading").textContent(), "MultiSelect");
      assert.match(
        await result.locator("code").textContent(),
        /from "@wintermuted\/ui-react-select"/,
      );
      await result
        .getByRole("link", { name: "Run example: Searchable selection example", exact: true })
        .click();
      await page.waitForURL(`${base}react.html#searchable-selection`);
      await page.getByLabel("Search stops", { exact: true }).waitFor();
      await page.getByLabel("Search stops", { exact: true }).fill("North");
      await page.getByRole("option", { name: "North at Main", exact: true }).waitFor();

      await page.goto(`${base}components.html?q=destructive+confirmation`);
      await page
        .getByText('1 matching component for "destructive confirmation".', { exact: true })
        .waitFor();
      await result
        .getByRole("link", { name: "Run example: Destructive confirmation workflow", exact: true })
        .click();
      await page.waitForURL(`${base}recipes.html#confirmation`);
      await page.getByRole("button", { name: "Delete draft reading list", exact: true }).click();
      await page.getByRole("dialog").waitFor();
      await page.keyboard.press("Escape");

      await page.goto(`${base}components.html?q=loading+recovery`);
      await page
        .getByText('1 matching component for "loading recovery".', { exact: true })
        .waitFor();
      assert.equal(await result.getByRole("heading").textContent(), "LoadStatus");
      const alternative = result.getByRole("link", { name: "RefreshAction", exact: true });
      await alternative.click();
      await page.waitForURL(`${base}components.html?q=RefreshAction`);
      await page.getByText(/matching components? for "RefreshAction"/).waitFor();
      assert.equal(await result.getByRole("heading").textContent(), "RefreshAction");

      await input.fill("no matching quantum component");
      await page.getByText(/No components match/).waitFor();
      assert.equal(await page.locator("#component-search-results article").count(), 0);
      await page.getByRole("button", { name: "Clear search", exact: true }).click();
      assert.equal(await input.inputValue(), "");
      assert.equal(await input.evaluate((node) => node === document.activeElement), true);

      let offline = true;
      await page.route("**/agent-docs/component-catalog.json", (route) =>
        offline ? route.fulfill({ status: 503, body: "Offline" }) : route.continue(),
      );
      await page.reload();
      const retry = page.getByRole("button", { name: "Retry component catalog", exact: true });
      await retry.waitFor();
      assert.match(await page.locator("#component-search-status").textContent(), /503/);
      assert.equal(await input.isDisabled(), true);
      offline = false;
      await retry.focus();
      await page.keyboard.press("Enter");
      await page
        .getByText("Enter a component name or task, or choose an example search.", { exact: true })
        .waitFor();
      assert.equal(await input.evaluate((node) => node === document.activeElement), true);

      await input.fill("searchable selection");
      await page
        .getByText('1 matching component for "searchable selection".', { exact: true })
        .waitFor();
      const axe = await readFile(
        createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
        "utf8",
      );
      await page.addScriptTag({ content: axe });
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((node, value) => (node.dataset.theme = value), theme);
        for (const viewport of [
          { width: 1280, height: 900 },
          { width: 390, height: 844 },
        ]) {
          await page.setViewportSize(viewport);
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            true,
          );
          assert.equal(await input.isVisible(), true);
          assert.equal(
            await result.getByRole("link", { name: "Component contract", exact: true }).isVisible(),
            true,
          );
          await input.focus();
          await page.keyboard.press("Tab");
          await page.keyboard.press("Shift+Tab");
          assert.notEqual(
            await input.evaluate((node) => getComputedStyle(node).outlineStyle),
            "none",
          );
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({
            ...(artifacts
              ? { path: join(artifacts, `component-discovery-${theme}-${viewport.width}.png`) }
              : {}),
            fullPage: true,
            animations: "disabled",
          });
          const violations = await page.evaluate(
            async (options) =>
              (await window.axe.run(".component-discovery", options)).violations.map((item) => ({
                id: item.id,
                targets: item.nodes.map((node) => node.target),
              })),
            axeOptions,
          );
          assert.deepEqual(violations, [], `${theme}/${viewport.width}`);
        }
      }
      assert.deepEqual(failures, []);
      await context.close();
      const noScript = await browser.newContext({ javaScriptEnabled: false });
      const plain = await noScript.newPage();
      await plain.goto(`${base}components.html`);
      assert.equal(await plain.locator("noscript").isVisible(), true);
      assert.equal(
        await plain.locator('.component-index a[href="./forms.html"]').isVisible(),
        true,
      );
      assert.equal(
        await plain
          .locator('.docs-sidebar a[href="./components.html"]')
          .getAttribute("aria-current"),
        "page",
      );
      await noScript.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
