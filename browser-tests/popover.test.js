import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { engines, launchEngine } from "./helpers/engines.js";
import { axeOptions } from "./helpers/axe.js";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

for (const engine of engines) {
  test(
    `${engine.name()}: Popover native focus, nested dismissal, Dialog containment, viewport placement and scoped styles`,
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
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.route(externalRequests, (route) =>
          route.fulfill({ body: "", contentType: "text/plain" }),
        );
        await page.route("https://api.github.com/**", (route) => route.fulfill({ json: [] }));
        const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
        await page.goto(`${base}popover.html`);
        const edit = page.getByRole("button", { name: "Edit project", exact: true });
        const panel = page.getByRole("group", { name: "Edit project", exact: true });
        await edit.focus();
        await page.keyboard.press("Enter");
        const draft = panel.getByRole("textbox", { name: "Project name" });
        assert.equal(await draft.evaluate((node) => node === document.activeElement), true);
        await draft.fill("Native draft");
        await page.keyboard.press("Escape");
        await panel.waitFor({ state: "hidden" });
        assert.equal(await edit.evaluate((node) => node === document.activeElement), true);
        await page.keyboard.press("Space");
        assert.equal(await draft.inputValue(), "Native draft");
        await panel.getByRole("button", { name: "Save project" }).click();
        await panel.waitFor({ state: "hidden" });
        assert.equal(await edit.evaluate((node) => node === document.activeElement), true);
        assert.match(
          await page.locator("#popover-examples").getByRole("status").textContent(),
          /Native draft/,
        );
        await edit.click();
        await panel.getByRole("button", { name: "Cancel edit" }).focus();
        await page.keyboard.press("Tab");
        assert.equal(
          await page
            .getByRole("button", { name: "Next action" })
            .evaluate((node) => node === document.activeElement),
          true,
        );
        await panel.waitFor({ state: "hidden" });
        await edit.click();
        await page.mouse.click(4, 4);
        await panel.waitFor({ state: "hidden" });
        assert.equal(
          await edit.evaluate((node) => node === document.activeElement),
          false,
          "Outside pointer dismissal must not restore trigger focus",
        );

        await page.getByRole("button", { name: "Open tools" }).click();
        const tools = page.getByRole("group", { name: "Open tools", exact: true });
        await tools.getByRole("button", { name: "Edit note", exact: true }).click();
        await page.keyboard.press("Escape");
        assert.equal(await tools.isVisible(), true);
        assert.equal(
          await tools
            .getByRole("button", { name: "Edit note", exact: true })
            .evaluate((node) => node === document.activeElement),
          true,
        );
        await tools.getByRole("button", { name: "More actions" }).click();
        await page.keyboard.press("Escape");
        assert.equal(await tools.isVisible(), true);
        await tools.getByRole("button", { name: "Help", exact: true }).focus();
        await page.keyboard.press("Escape");
        assert.equal(
          await tools.isVisible(),
          true,
          "Tooltip consumes its description dismissal before parent",
        );
        await page.keyboard.press("Escape");
        await tools.waitFor({ state: "hidden" });

        await page.getByRole("button", { name: "Open workspace dialog" }).click();
        const dialog = page.getByRole("dialog", { name: "Workspace", exact: true });
        await dialog.getByRole("button", { name: "Edit workspace note" }).click();
        const workspace = dialog.getByRole("group", { name: "Edit workspace note" });
        await workspace.getByRole("textbox").fill("Top layer");
        await page.keyboard.press("Escape");
        await workspace.waitFor({ state: "hidden" });
        assert.equal(await dialog.isVisible(), true);
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });

        const axe = await readFile(
          createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
          "utf8",
        );
        await page.addScriptTag({ content: axe });
        const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
        if (artifacts) await mkdir(artifacts, { recursive: true });
        for (const theme of ["light", "dark"]) {
          await page.locator("html").evaluate((node, value) => (node.dataset.theme = value), theme);
          for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 900 });
            await edit.click();
            await panel.waitFor();
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
              true,
              `${theme} ${width} showcase has no horizontal overflow`,
            );
            assert.equal(
              await panel.evaluate((node) => {
                const rect = node.getBoundingClientRect();
                return (
                  rect.left >= 8 &&
                  rect.right <= innerWidth - 8 &&
                  rect.top >= 8 &&
                  rect.bottom <= innerHeight - 8
                );
              }),
              true,
              `${theme} ${width} panel fits viewport`,
            );
            const violations = await page.evaluate(
              async (options) =>
                (await window.axe.run("#project-popover", options)).violations.map((item) => ({
                  id: item.id,
                  nodes: item.nodes.map((node) => node.target),
                })),
              axeOptions,
            );
            assert.deepEqual(violations, [], `${theme} ${width} open contextual form`);
            if (artifacts)
              await page.screenshot({
                path: join(artifacts, `popover-${engine.name()}-${theme}-${width}.png`),
              });
            await page.keyboard.press("Escape");
          }
        }
        await page.getByRole("button", { name: "Scoped editor" }).click();
        const scoped = page.getByRole("group", { name: "Scoped editor" });
        assert.equal(
          await scoped.evaluate((node) => node.closest('[data-density="compact"]').dir),
          "rtl",
        );
        assert.equal(
          await scoped.evaluate((node) => {
            const surface = node.closest('[data-theme="dark"]');
            return (
              getComputedStyle(node).getPropertyValue("--wm-color-surface-solid").trim() ===
              getComputedStyle(surface).getPropertyValue("--wm-color-surface-solid").trim()
            );
          }),
          true,
        );
        assert.equal(
          await scoped.getByRole("textbox").evaluate((node) => getComputedStyle(node).minHeight),
          "36px",
        );
        await page.keyboard.press("Escape");

        const fixture = fileURLToPath(
          new URL("./fixtures/popover.tsx", import.meta.url),
        ).replaceAll("\\", "/");
        await page.route("**/popover-fixture.html", (route) =>
          route.fulfill({
            contentType: "text/html",
            body: `<html><head><link rel="stylesheet" href="/showcase/styles/theme.css"></head><body><div id="fixture"></div><script type="module" src="/showcase/@fs/${fixture}"></script></body></html>`,
          }),
        );
        await page.setViewportSize({ width: 1000, height: 900 });
        await page.goto(`${base}popover-fixture.html`);
        const fixturePanel = page.getByRole("group", { name: "Fixture editor", exact: true });
        const fixtureTrigger = page.getByRole("button", { name: "Fixture editor", exact: true });
        await fixturePanel.waitFor();
        assert.equal(
          await fixturePanel
            .getByRole("textbox", { name: "Draft", exact: true })
            .evaluate((node) => node === document.activeElement),
          true,
          "StrictMode replay retains initial focus",
        );
        await fixturePanel.getByRole("button", { name: "Toggle close veto" }).click();
        await page.keyboard.press("Escape");
        assert.equal(
          await fixturePanel.isVisible(),
          true,
          "Controlled owner can reject an ordinary dismissal",
        );
        assert.equal(await page.getByLabel("Dismissal reason").textContent(), "escape");
        await fixturePanel.getByRole("button", { name: "Toggle close veto" }).click();
        await fixturePanel.getByRole("button", { name: "Change placement" }).click();
        assert.equal(await fixturePanel.getAttribute("data-placement"), "above");
        await fixturePanel.getByRole("button", { name: "Change placement" }).click();
        const before = await fixturePanel.boundingBox();
        await fixturePanel.getByRole("button", { name: "Change alignment" }).click();
        assert.notEqual((await fixturePanel.boundingBox()).x, before.x);
        await page.evaluate(() => {
          document.body.style.height = "2400px";
          document.getElementById("anchor-scope").style.marginTop = "500px";
          window.scrollTo(0, 200);
        });
        await page.waitForFunction(() => {
          const panel = document.querySelector(".wm-popover:popover-open");
          const trigger = document.querySelector('[aria-controls="' + panel.id + '"]');
          const rect = trigger.getBoundingClientRect();
          return Math.abs(panel.getBoundingClientRect().top - rect.bottom - 8) < 1;
        });
        await page.evaluate(() => {
          window.scrollTo(0, 0);
          const scroller = document.getElementById("scroll-scope");
          scroller.style.height = "400px";
          scroller.style.overflow = "auto";
          const anchor = document.getElementById("anchor-scope");
          anchor.style.marginTop = "200px";
          anchor.style.paddingBottom = "600px";
          scroller.scrollTop = 100;
        });
        await page.waitForFunction(() => {
          const panel = document.querySelector(".wm-popover:popover-open");
          const trigger = document.querySelector('[aria-controls="' + panel.id + '"]');
          return (
            Math.abs(
              panel.getBoundingClientRect().top - trigger.getBoundingClientRect().bottom - 8,
            ) < 1
          );
        });
        const nestedBefore = await fixturePanel.boundingBox();
        await page.locator("#scroll-scope").evaluate((node) => {
          node.scrollTop = 150;
        });
        await page.waitForFunction(() => {
          const scroller = document.getElementById("scroll-scope");
          const panel = document.querySelector(".wm-popover:popover-open");
          const trigger = document.querySelector('[aria-controls="' + panel.id + '"]');
          return (
            scroller.scrollTop === 150 &&
            Math.abs(
              panel.getBoundingClientRect().top - trigger.getBoundingClientRect().bottom - 8,
            ) < 1
          );
        });
        assert.ok(
          Math.abs((await fixturePanel.boundingBox()).y - nestedBefore.y + 50) < 1,
          "Nested native scroll moves the panel with its anchor",
        );
        await page.evaluate(() => {
          const scroller = document.getElementById("scroll-scope");
          scroller.style.height = "";
          scroller.style.overflow = "";
          document.getElementById("anchor-scope").style.paddingBottom = "";
        });
        await fixturePanel.getByRole("textbox", { name: "Handled Escape" }).focus();
        await page.keyboard.press("Escape");
        assert.equal(await fixturePanel.isVisible(), true);
        await fixturePanel.getByRole("button", { name: "Close programmatically" }).click();
        await fixturePanel.waitFor({ state: "hidden" });
        assert.equal(
          await fixtureTrigger.evaluate((node) => node === document.activeElement),
          true,
        );
        await fixtureTrigger.click();
        await fixturePanel.getByRole("button", { name: "Nested fixture" }).click();
        await page.getByRole("button", { name: "Close parent", exact: true }).click();
        assert.equal(
          await page.locator(":popover-open").count(),
          0,
          "Closing a parent must not orphan a nested top-layer panel",
        );
        await fixtureTrigger.click();
        await page.waitForFunction(
          () =>
            document.querySelector("button[aria-controls]")?.getAttribute("aria-expanded") ===
            "true",
        );
        assert.equal(
          await fixturePanel
            .getByRole("button", { name: "Nested fixture" })
            .getAttribute("aria-expanded"),
          "false",
          "Native ancestor dismissal synchronizes nested uncontrolled state",
        );
        await fixturePanel.getByRole("button", { name: "Disable and close" }).click();
        assert.equal(await fixtureTrigger.isDisabled(), true);
        assert.equal(
          await fixtureTrigger.evaluate((node) => node === document.activeElement),
          false,
        );
        await page.goto(`${base}popover-fixture.html`);
        await fixturePanel.waitFor();
        await page.setViewportSize({ width: 390, height: 700 });
        await fixtureTrigger.evaluate((node) => {
          node.style.position = "fixed";
          node.style.bottom = "12px";
          node.style.left = "12px";
          window.dispatchEvent(new Event("resize"));
        });
        await page.waitForFunction(
          () => document.querySelector(".wm-popover:popover-open")?.dataset.placement === "above",
        );
        assert.equal(
          await fixturePanel.evaluate((node) => {
            const rect = node.getBoundingClientRect();
            return (
              rect.left >= 8 &&
              rect.right <= innerWidth - 8 &&
              rect.top >= 8 &&
              rect.bottom <= innerHeight - 8
            );
          }),
          true,
          "Resizing and a bottom-edge anchor flip and clamp the panel",
        );
        await fixturePanel.evaluate((node) => {
          const content = document.createElement("div");
          content.style.height = "1600px";
          node.append(content);
        });
        await page.waitForFunction(() => {
          const node = document.querySelector(".wm-popover:popover-open");
          const rect = node.getBoundingClientRect();
          return (
            node.scrollHeight > node.clientHeight && rect.top >= 8 && rect.bottom <= innerHeight - 8
          );
        });
        assert.equal(
          await fixturePanel.evaluate(
            (node) => node.getBoundingClientRect().bottom <= innerHeight - 8,
          ),
          true,
        );
        await page.setViewportSize({ width: 1000, height: 900 });
        await fixturePanel.getByRole("button", { name: "Unmount editor" }).click();
        assert.equal(await page.locator(":popover-open").count(), 0);
        assert.deepEqual(errors, []);
      } finally {
        await browser?.close();
        await server.close();
      }
    },
  );
}
