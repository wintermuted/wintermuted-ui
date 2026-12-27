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
  "all unified references render canonical APIs, working compositions and deployment-relative links",
  { timeout: 600000 },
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
      const catalog = await (await fetch(`${base}agent-docs/component-catalog.json`)).json();
      const pilots = catalog.components.filter((entry) => entry.reference);
      assert.equal(pilots.length, catalog.components.length);
      const checkedExamples = new Set();
      const checkedLinks = new Map();
      const axe = await readFile(
        createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
        "utf8",
      );
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });
      for (const entry of pilots) {
        const guide = `${base}${entry.reference.guideFile}`;
        await page.goto(`${guide}#${entry.reference.anchor}`);
        const article = page.locator(`[data-component-reference="${entry.name}"]`);
        await article.getByRole("heading", { name: entry.name, exact: true, level: 3 }).waitFor();
        await page.waitForFunction(() => {
          const examples = [...document.querySelectorAll(".reference-example")];
          return (
            examples.length &&
            examples.every(
              (example) => !example.textContent.includes("Loading interactive React example..."),
            )
          );
        });
        assert.deepEqual(
          await article
            .locator("section > h4")
            .evaluateAll((nodes) =>
              nodes.map((node) => node.getAttribute("aria-label") ?? node.textContent),
            ),
          pilots[0].reference.sections.map((section) => section.title),
        );
        assert.equal(
          await page
            .locator(
              `.docs-sidebar [data-page="${entry.reference.guideFile}"][aria-current="page"]`,
            )
            .count(),
          1,
        );
        assert.equal(await page.locator('.docs-sidebar [data-page^="reference-"]').count(), 0);
        assert.equal(
          await page.locator(`[data-reference-example="${entry.reference.example}"]`).count(),
          1,
        );
        const duplicates = await page
          .locator("[id]")
          .evaluateAll((nodes) =>
            nodes.map((node) => node.id).filter((id, index, ids) => ids.indexOf(id) !== index),
          );
        assert.deepEqual(duplicates, [], entry.reference.guideFile);
        const code = await page.locator(".react-component-docs pre code").allTextContents();
        assert.ok(
          code.some((value) =>
            value.includes(`export default function ${entry.reference.example}(`),
          ),
        );
        const links = await article
          .locator("a[href]")
          .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")));
        for (const href of links.filter(
          (value) => !value.startsWith("https:") && !value.startsWith("#"),
        )) {
          const url = new URL(href, guide);
          if (url.pathname.endsWith("/storybook/")) {
            assert.ok(url.searchParams.get("path").startsWith("/story/"));
            continue;
          }
          const key = `${url.origin}${url.pathname}${url.search}`;
          if (!checkedLinks.has(key)) {
            const response = await fetch(url);
            checkedLinks.set(key, { status: response.status, text: await response.text() });
          }
          const response = checkedLinks.get(key);
          assert.equal(response.status, 200, `${entry.name}: ${url}`);
          if (url.hash) {
            assert.ok(
              response.text.includes(`id="${url.hash.slice(1)}"`),
              `${entry.name}: ${url.hash}`,
            );
          }
          for (const prefix of [
            "/repo/previews/pr-6/showcase/",
            "/repo/releases/showcase-1.0.0/showcase/",
          ]) {
            assert.ok(
              new URL(
                href,
                `https://example.test${prefix}${entry.reference.file}`,
              ).pathname.startsWith(prefix),
              href,
            );
          }
        }
        if (entry.name === "Button") {
          const button = page.getByRole("button", { name: "Count activation", exact: true });
          await button.focus();
          await page.keyboard.press("Space");
          await page.getByText("Activations: 1", { exact: true }).waitFor();
          assert.equal(
            await page.getByRole("button", { name: "Unavailable action" }).isDisabled(),
            true,
          );
          assert.match(await article.locator("table").textContent(), /Unknown \(not documented\)/);
        } else if (entry.name === "FieldGroup") {
          const input = page.getByRole("textbox", { name: "Project name", exact: true });
          await input.fill("a");
          assert.equal(await input.getAttribute("aria-invalid"), "true");
          const described = (await input.getAttribute("aria-describedby")).split(" ");
          assert.equal(described.length, 2);
          for (const id of described) assert.ok(await page.locator(`[id="${id}"]`).textContent());
          await input.fill("Atlas");
          assert.equal(await input.getAttribute("aria-invalid"), null);
        } else if (entry.name === "Dialog") {
          const opener = page.getByRole("button", { name: "Open reference dialog", exact: true });
          await opener.click();
          await page.getByRole("dialog", { name: "Review draft" }).waitFor();
          await page.keyboard.press("Escape");
          await page.getByRole("dialog", { name: "Review draft" }).waitFor({ state: "hidden" });
          assert.equal(await opener.evaluate((node) => node === document.activeElement), true);
          await opener.click();
          await page.getByRole("button", { name: "Return to reference", exact: true }).click();
          await page.getByRole("dialog", { name: "Review draft" }).waitFor({ state: "hidden" });
        } else if (entry.name === "MultiSelect") {
          const input = page.getByRole("combobox", { name: "Teams", exact: true });
          await input.fill("Engine");
          await article.getByRole("option", { name: "Engineering", exact: true }).waitFor();
          await page.keyboard.press("ArrowDown");
          await page.keyboard.press("Enter");
          await page.getByText("Selected teams: 1", { exact: true }).waitFor();
          assert.equal(await article.locator("table").count(), 0);
          assert.match(await article.textContent(), /No explicit wrapper-defined props/);
        }
        if (entry.reference.example === "ThemeExample") {
          assert.equal(
            await page.locator(".docs-topbar-global").getAttribute("data-site-theme-owner"),
            "react",
          );
          assert.equal(await page.locator("[data-theme-toggle]").count(), 0);
          const select = page.getByRole("combobox", { name: "Reference appearance", exact: true });
          const appearance = page.getByRole("combobox", { name: "Appearance", exact: true });
          for (const theme of ["dark", "light"]) {
            await select.selectOption(theme);
            await page
              .getByText(`Preference: ${theme}. Resolved: ${theme}.`, { exact: true })
              .waitFor();
            assert.equal(await appearance.inputValue(), theme);
            await page.emulateMedia({ colorScheme: theme === "dark" ? "light" : "dark" });
            assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
            await page.reload();
            await page
              .getByText(`Preference: ${theme}. Resolved: ${theme}.`, { exact: true })
              .waitFor();
            assert.equal(await select.inputValue(), theme);
            assert.equal(await appearance.inputValue(), theme);
            assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
          }
          await appearance.selectOption("dark");
          await page.getByText("Preference: dark. Resolved: dark.", { exact: true }).waitFor();
          assert.equal(await select.inputValue(), "dark");
          await page.emulateMedia({ colorScheme: "light" });
          assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
          await select.selectOption("system");
          assert.equal(await appearance.inputValue(), "system");
          for (const theme of ["dark", "light"]) {
            await page.emulateMedia({ colorScheme: theme });
            await page
              .getByText(`Preference: system. Resolved: ${theme}.`, { exact: true })
              .waitFor();
            assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
          }
        }
        if (checkedExamples.has(entry.reference.example)) continue;
        checkedExamples.add(entry.reference.example);
        if (entry.reference.example === "DataExample") {
          await page.getByRole("button", { name: "Reverse name order", exact: true }).click();
          assert.deepEqual(await page.locator(".reference-example tbody td").allTextContents(), [
            "Beacon",
            "Atlas",
          ]);
        } else if (entry.reference.example === "FormControlsExample") {
          const checkbox = page.getByRole("checkbox", {
            name: "Include archived projects",
            exact: true,
          });
          await checkbox.uncheck();
          assert.equal(await checkbox.isChecked(), false);
          const input = page.getByRole("textbox", { name: "Project title", exact: true });
          await input.fill("Updated project");
          assert.equal(await input.inputValue(), "Updated project");
        } else if (entry.reference.example === "ValueControlsExample") {
          await page.getByRole("button", { name: "Add reviewer", exact: true }).click();
          await page.getByText("Reviewers: 4. Project color: #336699.", { exact: true }).waitFor();
        } else if (entry.reference.example === "SelectionExample") {
          await page.getByRole("button", { name: "Grid", exact: true }).click();
          await page
            .getByText("Selected departments: 0. Layout: grid. Language: en.", { exact: true })
            .waitFor();
        } else if (entry.reference.example === "DisclosureExample") {
          const tab = page.getByRole("tab", { name: "Overview", exact: true });
          await tab.focus();
          await page.keyboard.press("ArrowRight");
          assert.equal(
            await page
              .getByRole("tab", { name: "Activity", exact: true })
              .getAttribute("aria-selected"),
            "true",
          );
          // The count is a polite live region before it changes, and stays outside the panel, so recording a
          // review from the menu or tooltip button is announced with the checklist collapsed.
          const example = page.locator('[data-reference-example="DisclosureExample"]');
          const count = example.locator('output[aria-live="polite"]');
          assert.equal(await count.textContent(), "Recorded reviews: 0");
          await example.getByRole("button", { name: "Review checklist", exact: true }).click();
          assert.equal(await count.isVisible(), true);
          await example.getByRole("button", { name: "Record review", exact: true }).last().click();
          assert.equal(await count.textContent(), "Recorded reviews: 1");
          await example.getByRole("button", { name: "Review checklist", exact: true }).click();
        } else if (entry.reference.example === "FeedbackExample") {
          await page.getByRole("button", { name: "Show saved notice", exact: true }).click();
          await page.getByRole("button", { name: "Dismiss saved notice", exact: true }).click();
          await page
            .getByRole("button", { name: "Dismiss saved notice", exact: true })
            .waitFor({ state: "hidden" });
        }
        await page.addScriptTag({ content: axe });
        for (const theme of ["light", "dark"]) {
          await page.locator("html").evaluate((node, value) => (node.dataset.theme = value), theme);
          for (const viewport of [
            { width: 1280, height: 900 },
            { width: 390, height: 844 },
          ]) {
            await page.setViewportSize(viewport);
            await page.waitForTimeout(200);
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
              true,
              `${entry.name}/${theme}/${viewport.width}`,
            );
            const violations = await page.evaluate(
              async (options) =>
                (await window.axe.run(".component-reference", options)).violations.map((item) => ({
                  id: item.id,
                  targets: item.nodes.map((node) => node.target),
                })),
              axeOptions,
            );
            assert.deepEqual(violations, [], `${entry.name}/${theme}/${viewport.width}`);
            if (artifacts) {
              await page.evaluate(() => window.scrollTo(0, 0));
              await page.screenshot({
                path: join(
                  artifacts,
                  `reference-after-${entry.name.toLowerCase()}-${theme}-${viewport.width}.png`,
                ),
                animations: "disabled",
              });
            }
          }
        }
      }
      assert.deepEqual(failures, []);
      const plainContext = await browser.newContext({ javaScriptEnabled: false });
      const plain = await plainContext.newPage();
      for (const entry of pilots) {
        await plain.goto(`${base}${entry.reference.guideFile}#${entry.reference.anchor}`);
        assert.equal(
          await plain.locator(`[data-component-reference="${entry.name}"] section > h4`).count(),
          9,
        );
        assert.equal(
          await plain
            .locator(`[data-reference-example="${entry.reference.example}"] + noscript`)
            .isVisible(),
          true,
        );
      }
      await plain.goto(`${base}reference-button.html#examples`);
      assert.equal(await plain.locator(".component-reference section > h2").count(), 9);
      await plainContext.close();
      const unavailableContext = await browser.newContext();
      await unavailableContext.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      await unavailableContext.route("**/reference/ButtonExample.tsx", (route) =>
        route.fulfill({ status: 503, body: "Example unavailable", contentType: "text/plain" }),
      );
      const unavailable = await unavailableContext.newPage();
      await unavailable.goto(`${base}buttons.html#react-button`);
      await unavailable.locator('[data-reference-example="ButtonExample"][role="alert"]').waitFor();
      assert.match(
        await unavailable.locator('[data-reference-example="ButtonExample"]').textContent(),
        /Unable to load.*Reload to retry/,
      );
      assert.ok(
        (
          await unavailable
            .locator('[data-component-reference="Button"] pre code')
            .allTextContents()
        ).some((source) => source.includes("export default function ButtonExample()")),
      );
      await unavailableContext.close();
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
