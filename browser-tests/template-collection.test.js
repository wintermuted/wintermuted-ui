import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { pageTemplates } from "../packages/showcase/src/examples/page-templates/catalog.mjs";
import { settleAnimations } from "./helpers/animations.js";
import { axeOptions } from "./helpers/axe.js";
import { externalRequests } from "./helpers/network.js";

const normalize = (text) => text.replace(/\r\n/g, "\n").trim();

test(
  "seven paired templates expose complete sources and working accessible standalone pages",
  { timeout: 180000 },
  async (t) => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      browser = await chromium.launch({ args: ["--disable-smooth-scrolling"] });
      const context = await browser.newContext();
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      await context.grantPermissions(["clipboard-read", "clipboard-write"], {
        origin: new URL(base).origin,
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      const failures = [];
      const requests = [];
      page.on("pageerror", (error) => failures.push(error.message));
      page.on("request", (request) => requests.push(request.url()));
      const axe = await readFile(
        createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
        "utf8",
      );

      await page.goto(`${base}templates.html`);
      for (const template of pageTemplates) {
        const card = page.locator(`[data-template-card="${template.id}"]`);
        assert.equal(
          await card.getByRole("heading", { name: template.name, exact: true }).count(),
          1,
        );
        for (const theme of ["light", "dark"]) {
          const image = card.locator(`.page-template-image-${theme}`);
          await image.evaluate((node) => {
            node.loading = "eager";
            return node.decode();
          });
          assert.deepEqual(
            await image.evaluate((node) => [node.naturalWidth, node.naturalHeight]),
            [1280, 800],
          );
        }
        assert.equal(
          await card.locator('a[target="_blank"][rel="noopener noreferrer"]').count(),
          3,
        );
        for (const format of ["HTML", "React"]) {
          const [popup] = await Promise.all([
            context.waitForEvent("page"),
            card
              .getByRole("link", {
                name: `Live preview: ${format} ${template.name.toLowerCase()} (new window)`,
                exact: true,
              })
              .click(),
          ]);
          await popup.locator("[data-template-ready] main").waitFor();
          assert.equal(await popup.evaluate(() => window.opener), null);
          assert.equal(new URL(popup.url()).searchParams.get("template"), template.id);
          assert.equal(
            new URL(popup.url()).searchParams.get("format") ?? "html",
            format.toLowerCase(),
          );
          await popup.close();
        }
      }

      for (const template of pageTemplates) {
        await page.goto(`${base}template-example.html?template=${template.id}`);
        await page.getByRole("heading", { name: template.name, exact: true }).waitFor();
        const sources = [
          ["#html-template + .code-sample code", `${template.id}.html`],
          ["#react-template + .code-sample code", `${template.component}.tsx`],
          ["[data-template-frame]", "TemplateFrame.tsx"],
          ["[data-template-base-css]", "template-base.css"],
          ["[data-template-css]", `${template.id}.css`],
        ];
        if (template.behaviors.length)
          sources.push(["[data-template-behavior] code", `${template.behaviors[0]}.js`]);
        for (const [selector, filename] of sources) {
          const expected = normalize(
            await readFile(
              new URL(
                `../packages/showcase/src/examples/page-templates/${filename}`,
                import.meta.url,
              ),
              "utf8",
            ),
          );
          assert.equal(
            normalize(await page.locator(selector).textContent()),
            expected,
            `${template.id}/${filename} source`,
          );
        }
        for (const selector of ["#html-template", "#react-template"]) {
          const sample = page.locator(`${selector} + .code-sample`);
          await sample.getByRole("button").click();
          await sample.getByRole("button", { name: "Copied!" }).waitFor();
          assert.equal(
            normalize(await page.evaluate(() => navigator.clipboard.readText())),
            normalize(await sample.locator("code").textContent()),
          );
        }
        for (const width of [1440, 320]) {
          await page.setViewportSize({ width, height: 900 });
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            true,
            `${template.id}/${width} source reflow`,
          );
        }

        let htmlHeadings;
        for (const format of ["html", "react"]) {
          await t.test(`${template.id}/${format}`, async () => {
            requests.length = 0;
            await page.goto(
              `${base}template-preview.html?template=${template.id}&format=${format}&theme=light`,
            );
            await page.locator("[data-template-ready] main").waitFor();
            if (format === "html")
              assert.equal(
                requests.some((url) => /\/deps\/react(?:-|_|\.|\/)/.test(url)),
                false,
                "HTML does not execute React",
              );
            assert.equal(
              await page.locator(".docs-sidebar, .docs-topbar-global, iframe").count(),
              0,
            );
            assert.equal(await page.getByRole("main").count(), 1);
            const headings = await page.locator("main h1, main h2").allTextContents();
            if (format === "html") htmlHeadings = headings.map(normalize);
            else
              assert.deepEqual(
                headings.map(normalize),
                htmlHeadings,
                `${template.id} format content parity`,
              );
            assert.equal(
              await page.evaluate(() =>
                [...document.querySelectorAll('a[href^="#"]')].every((link) =>
                  document.getElementById(link.hash.slice(1)),
                ),
              ),
              true,
              "local navigation targets exist",
            );
            await page.keyboard.press("Tab");
            assert.equal(
              await page
                .getByRole("link", { name: "Skip to content" })
                .evaluate((node) => node === document.activeElement),
              true,
            );
            await page.keyboard.press("Enter");
            assert.equal(
              await page.locator("main").evaluate((node) => node === document.activeElement),
              true,
            );

            for (const [theme, width] of [
              ["light", 1440],
              ["dark", 390],
            ]) {
              await page.setViewportSize({ width, height: 900 });
              await page
                .locator("html")
                .evaluate((root, theme) => (root.dataset.theme = theme), theme);
              await settleAnimations(page);
              assert.equal(
                await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
                true,
                `${template.id}/${format}/${theme} horizontal overflow`,
              );
              await page.addScriptTag({ content: axe });
              assert.deepEqual(
                await page.evaluate(
                  async (options) =>
                    (await window.axe.run(options)).violations.map((item) => ({
                      id: item.id,
                      targets: item.nodes.map((node) => node.target),
                    })),
                  axeOptions,
                ),
                [],
                `${template.id}/${format}/${theme} accessibility`,
              );
            }
            await page.setViewportSize({ width: 320, height: 240 });
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
              true,
              `${template.id}/${format} narrow reflow`,
            );
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollHeight > innerHeight),
              true,
              "short viewport scrolls naturally",
            );
            await page.setViewportSize({ width: 390, height: 844 });
            await page.locator("html").evaluate((root) => (root.style.fontSize = "200%"));
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
              true,
              `${template.id}/${format} enlarged text reflow`,
            );
            await page.locator("html").evaluate((root) => root.style.removeProperty("font-size"));
            await page.setViewportSize({ width: 1440, height: 1000 });

            if (template.id === "collection") {
              await page.getByLabel("Search collection", { exact: true }).fill("no-such-item");
              assert.match(await page.getByRole("status").first().textContent(), /0 of 6/);
              await page.getByRole("button", { name: "Clear filters" }).click();
              await page.locator("#collection-category").selectOption("Tools");
              assert.match(await page.getByRole("status").first().textContent(), /2 of 6/);
              await page.getByRole("button", { name: "Clear filters" }).click();
              await page.locator("#collection-view").selectOption("list");
              await page.locator("#collection-sort").selectOption("category");
              const availableBefore = await page
                .getByRole("button", { name: /^Mark available:/ })
                .count();
              await page
                .getByRole("button", { name: /^Mark unavailable:/ })
                .first()
                .click();
              assert.equal(
                await page.getByRole("button", { name: /^Mark available:/ }).count(),
                availableBefore + 1,
              );
              await page.locator("main summary").click();
              await page.getByLabel("Item name", { exact: true }).fill("Test bowl");
              await page.getByRole("button", { name: "Add to collection" }).click();
              assert.match(await page.getByRole("status").first().textContent(), /7 of 7/);
              await page.getByLabel("Search collection", { exact: true }).fill("Test bowl");
              assert.match(await page.getByRole("status").first().textContent(), /1 of 7/);
            } else if (template.id === "dashboard") {
              const task = page.getByRole("checkbox", { name: /^Roasted tomato soup\b/ });
              await page.locator(".dashboard-page__task").filter({ has: task }).click();
              assert.equal(await task.isChecked(), true);
              assert.equal(await page.getByRole("status").first().textContent(), "2 remaining");
              await task.focus();
              await page.keyboard.press("Space");
              assert.equal(await task.isChecked(), false);
              await page.keyboard.press("Space");
              assert.equal(await task.isChecked(), true);
              await page.getByRole("button", { name: "Reset demo tasks" }).click();
              assert.equal(await page.getByRole("checkbox", { checked: true }).count(), 0);
              assert.equal(await page.getByRole("status").first().textContent(), "3 remaining");
            } else if (template.id === "workbench") {
              const diagnostics = page.getByRole("status").filter({ hasText: /active cells/ });
              await page.getByRole("checkbox").first().focus();
              await page.keyboard.press("Space");
              assert.equal(await diagnostics.textContent(), "6 active cells");
              await page.getByRole("button", { name: "Invert cells" }).click();
              assert.equal(await diagnostics.textContent(), "30 active cells");
              await page.getByRole("button", { name: "Clear", exact: true }).click();
              assert.equal(await diagnostics.textContent(), "0 active cells");
              await page.getByLabel("Board size", { exact: true }).focus();
              await page.keyboard.press("Home");
              assert.equal(await page.getByLabel("Board size", { exact: true }).inputValue(), "50");
              await page.getByRole("button", { name: "Reset workspace" }).click();
              assert.equal(await diagnostics.textContent(), "5 active cells");
              assert.equal(await page.getByLabel("Board size", { exact: true }).inputValue(), "85");
            } else if (template.id === "map-explorer") {
              await page.getByRole("button", { name: "Market square", exact: true }).click();
              await page.getByRole("heading", { name: "Market square", exact: true }).waitFor();
              assert.equal(
                await page
                  .getByRole("button", { name: "Market square", exact: true })
                  .getAttribute("aria-pressed"),
                "true",
              );
              assert.match(await page.locator("svg").getAttribute("aria-label"), /Market square/);
            } else if (template.id === "documentation") {
              const disclosure = page.locator("main details").first();
              const open = await disclosure.evaluate((node) => node.open);
              await disclosure.locator("summary").click();
              assert.equal(await disclosure.evaluate((node) => node.open), !open);
            }
          });
        }
      }
      for (const query of ["template=unknown", "template=editorial&format=unknown"]) {
        await page.goto(`${base}template-preview.html?${query}`);
        await page.getByRole("alert").waitFor();
        assert.match(await page.getByRole("alert").textContent(), /Unable to open template/);
      }
      assert.deepEqual(failures, []);
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
