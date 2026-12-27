import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { engines, launchEngine } from "./helpers/engines.js";
import { nestedLandmarkAxeOptions } from "./helpers/axe.js";

for (const engine of engines) {
  test(
    `${engine.name()}: controlled Dialog, nested overlays and native menu dismissal`,
    { timeout: 120000 },
    async (t) => {
      const server = await createServer({
        configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
        server: { host: "127.0.0.1", port: 0 },
      });
      let browser;
      try {
        await listenTestServer(server);
        browser = await launchEngine(engine, t);
        const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        const fixture = fileURLToPath(
          new URL("./fixtures/overlays.tsx", import.meta.url),
        ).replaceAll("\\", "/");
        await page.route("**/overlays-fixture.html", (route) =>
          route.fulfill({
            contentType: "text/html",
            body: `<html><head><link rel="stylesheet" href="/showcase/styles/theme.css"></head><body><div id="fixture"></div><script type="module" src="/showcase/@fs/${fixture}"></script></body></html>`,
          }),
        );
        await page.goto(
          `http://127.0.0.1:${server.httpServer.address().port}/showcase/overlays-fixture.html`,
        );
        const focused = (locator) => locator.evaluate((node) => node === document.activeElement);
        const pageMenu = page.getByRole("button", { name: "Page actions", exact: true });
        const first = page.getByRole("menuitem", { name: "First action", exact: true });
        const last = page.getByRole("menuitem", { name: "Last action", exact: true });
        await pageMenu.focus();
        await page.keyboard.press("ArrowUp");
        assert.equal(await focused(last), true, "ArrowUp opens at the last enabled item");
        await page.keyboard.press("Home");
        assert.equal(await focused(first), true);
        await page.keyboard.press("ArrowDown");
        assert.equal(await focused(last), true, "Disabled items are skipped");
        await page.keyboard.press("ArrowDown");
        assert.equal(await focused(first), true, "Navigation wraps");
        await page.keyboard.press("End");
        await page.keyboard.press("Enter");
        await page.getByRole("menu").waitFor({ state: "hidden" });
        assert.equal(await page.getByLabel("Selected action").textContent(), "last");
        assert.equal(await focused(pageMenu), true, "Selection restores trigger focus");
        for (const key of ["Enter", "Space", "ArrowDown"]) {
          await page.keyboard.press(key);
          await page.getByRole("menu").waitFor();
          await page.keyboard.press("Escape");
          await page.getByRole("menu").waitFor({ state: "hidden" });
          assert.equal(await focused(pageMenu), true);
        }
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Tab");
        await page.getByRole("menu").waitFor({ state: "hidden" });
        assert.equal(await pageMenu.getAttribute("aria-expanded"), "false");
        await pageMenu.focus();
        await page.keyboard.press("ArrowDown");
        const outside = page.getByRole("button", { name: "Outside action" });
        await outside.click();
        await page.getByRole("menu").waitFor({ state: "hidden" });
        assert.equal(await focused(pageMenu), false, "Outside dismissal must not steal focus");

        const opener = page.getByRole("button", { name: "Open controlled dialog" });
        const dialog = page.getByRole("dialog", { name: "Controlled workspace", exact: true });
        await opener.focus();
        await page.keyboard.press("Space");
        await dialog.waitFor();
        assert.equal(await dialog.evaluate((node) => node.matches(":modal")), true);
        assert.equal(
          await dialog.getByRole("banner").count(),
          0,
          "The title bar isn't a banner landmark",
        );
        const close = dialog.getByRole("button", { name: "Close dialog", exact: true }).first();
        assert.equal(await focused(close), true, "StrictMode retains native initial focus");
        for (const key of ["Tab", "Shift+Tab"]) {
          for (let index = 0; index < 12; index++) {
            await page.keyboard.press(key);
            assert.equal(
              await dialog.evaluate((node) => node.contains(document.activeElement)),
              true,
            );
          }
        }
        await dialog.getByRole("button", { name: "Toggle dialog veto" }).focus();
        await page.keyboard.press("Enter");
        await page.keyboard.press("Escape");
        assert.equal(await page.getByLabel("Close requests").textContent(), "1");
        assert.equal(
          await dialog.evaluate((node) => node.matches(":modal")),
          true,
          "Owner can veto native cancel",
        );
        await page.keyboard.press("Enter");

        const menu = dialog.getByRole("button", { name: "Dialog actions" });
        await menu.focus();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Escape");
        assert.equal(await focused(menu), true);
        assert.equal(
          await dialog.isVisible(),
          true,
          "Menu Escape leaves its containing modal open",
        );
        assert.equal(await page.getByLabel("Close requests").textContent(), "1");

        const toolsTrigger = dialog.getByRole("button", { name: "Workspace tools" });
        await toolsTrigger.focus();
        await page.keyboard.press("Enter");
        const tools = dialog.getByRole("group", { name: "Workspace tools" });
        const toolMenu = tools.getByRole("button", { name: "Tool actions" });
        await toolMenu.focus();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Escape");
        assert.equal(await focused(toolMenu), true);
        assert.equal(await tools.isVisible(), true, "Only the innermost menu dismisses");
        await page.keyboard.press("Escape");
        await tools.waitFor({ state: "hidden" });
        assert.equal(await focused(toolsTrigger), true);
        assert.equal(await dialog.isVisible(), true);

        const nestedTrigger = dialog.getByRole("button", { name: "Open nested dialog" });
        await nestedTrigger.focus();
        await page.keyboard.press("Enter");
        const nested = page.getByRole("dialog", { name: "Nested workspace", exact: true });
        await nested.waitFor();
        for (const key of ["Tab", "Shift+Tab"]) {
          for (let index = 0; index < 4; index++) {
            await page.keyboard.press(key);
            assert.equal(
              await nested.evaluate((node) => node.contains(document.activeElement)),
              true,
            );
          }
        }
        await page.keyboard.press("Escape");
        await nested.waitFor({ state: "hidden" });
        assert.equal(await focused(nestedTrigger), true);
        assert.equal(await dialog.isVisible(), true);
        assert.equal(await page.getByLabel("Close requests").textContent(), "1");
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
        assert.equal(await focused(opener), true);
        await page.keyboard.press("Enter");
        assert.equal(
          await dialog.getByRole("textbox", { name: "Workspace name" }).inputValue(),
          "Retained workspace",
        );
        await dialog.getByRole("button", { name: "Close owner" }).focus();
        await page.keyboard.press("Enter");
        await dialog.waitFor({ state: "hidden" });
        assert.equal(await focused(opener), true, "Controlled closure restores focus");
        await page.keyboard.press("Enter");
        await dialog.getByRole("button", { name: "Unmount dialog" }).focus();
        await page.keyboard.press("Enter");
        await dialog.waitFor({ state: "hidden" });
        assert.equal(await focused(opener), true, "Unmount restores focus");
        assert.equal(await page.locator(":modal, :popover-open").count(), 0);

        const flags = page.getByRole("dialog", { name: "Feature flags", exact: true });
        await page.getByRole("button", { name: "Feature flags", exact: true }).click();
        await flags.waitFor();
        assert.equal(await flags.getByRole("banner").count(), 0);
        await page.addScriptTag({
          content: await readFile(
            createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
            "utf8",
          ),
        });
        const landmarks = await page.evaluate(
          async (options) =>
            (await window.axe.run(document, options)).violations.map(
              ({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`,
            ),
          nestedLandmarkAxeOptions,
        );
        assert.deepEqual(landmarks, [], "A dialog in the page footer adds no nested landmark");
        await page.keyboard.press("Escape");
        await flags.waitFor({ state: "hidden" });
        assert.deepEqual(errors, []);
      } finally {
        await browser?.close();
        await server.close();
      }
    },
  );
}
