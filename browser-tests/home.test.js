import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

test(
  "homepage workbench keeps keyboard, local state, copy feedback and responsive fallbacks usable",
  { timeout: 180000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        colorScheme: "light",
      });
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      await context.route("**/releases/index.json", (route) =>
        route.fulfill({ json: { schemaVersion: 1, snapshots: [] } }),
      );
      await context.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", {
          value: {
            async writeText(text) {
              if (window.rejectCopy) throw new Error("Clipboard access denied");
              window.copiedCommand = text;
            },
          },
        });
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const url = `http://127.0.0.1:${server.httpServer.address().port}/showcase/index.html`;
      await page.goto(url);
      await page.waitForFunction(
        () =>
          document.querySelector("[data-home-component-code] .token.tag") &&
          document.querySelector("[data-home-theme-code] .token.atrule"),
      );
      const data = page.getByRole("tab", { name: "Data", exact: true });
      const controls = page.getByRole("tab", { name: "Controls", exact: true });
      const navigation = page.getByRole("tab", { name: "Navigation", exact: true });
      assert.equal(await data.getAttribute("aria-selected"), "true");
      assert.equal(
        await page.getByRole("tabpanel", { name: "Data", exact: true }).isVisible(),
        true,
      );
      assert.equal(
        await page.locator(".home-workbench input[type=radio], .home-workbench header").count(),
        0,
      );
      await data.focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await controls.evaluate((node) => node === document.activeElement), true);
      await page.keyboard.press("End");
      assert.equal(await navigation.getAttribute("aria-selected"), "true");
      await page.keyboard.press("ArrowRight");
      assert.equal(await data.getAttribute("aria-selected"), "true");
      await page.keyboard.press("ArrowLeft");
      assert.equal(await navigation.getAttribute("aria-selected"), "true");
      await page.keyboard.press("Home");
      await page.locator('.home-workbench [role="tablist"]').evaluate((node) => {
        node.dir = "rtl";
      });
      await page.keyboard.press("ArrowLeft");
      assert.equal(await controls.getAttribute("aria-selected"), "true");
      await page.locator('.home-workbench [role="tablist"]').evaluate((node) => {
        node.dir = "ltr";
      });
      await page.keyboard.press("Tab");
      assert.equal(
        await page
          .getByRole("tabpanel", { name: "Controls" })
          .evaluate((node) => node === document.activeElement),
        true,
      );
      const workspace = page.getByRole("textbox", { name: "Workspace name", exact: true });
      const completed = page.getByRole("checkbox", {
        name: "Show completed projects",
        exact: true,
      });
      await workspace.fill("Handcrafted workspace");
      await completed.uncheck();
      await page.getByRole("button", { name: "Update preview", exact: true }).click();
      assert.equal(
        await page.locator("[data-home-form] output").textContent(),
        "Preview updated for Handcrafted workspace. Nothing was sent or saved to a server.",
      );
      assert.equal(page.url(), url);
      await data.click();
      await controls.click();
      assert.equal(await workspace.inputValue(), "Handcrafted workspace");
      assert.equal(await completed.isChecked(), false);
      await page.getByRole("button", { name: "Copy command", exact: true }).click();
      await page.waitForFunction(
        () =>
          document.querySelector("[data-home-copy-status]").textContent ===
          "Install command copied.",
      );
      assert.equal(
        await page.evaluate(() => window.copiedCommand),
        "npm install @wintermuted/ui-theme",
      );
      await page.evaluate(() => {
        window.rejectCopy = true;
      });
      await page.getByRole("button", { name: "Copy command", exact: true }).click();
      await page.waitForFunction(() =>
        document.querySelector("[data-home-copy-status]").textContent.includes("Could not copy."),
      );
      assert.match(await page.locator("[data-home-copy-status]").textContent(), /copy it manually/);
      await page.reload();
      await page.waitForFunction(() =>
        document.querySelector('[role="tab"][aria-selected="true"]'),
      );
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });
      const theming = page.getByRole("region", {
        name: "Make it yours, not another design system.",
        exact: true,
      });
      const themePreview = page.getByRole("region", {
        name: "Themed component preview",
        exact: true,
      });
      const defaultPreset = theming.getByRole("button", { name: /Wintermuted defaults/ });
      const herbPreset = theming.getByRole("button", { name: /Herb preset/ });
      const previewAction = themePreview.getByRole("link", {
        name: "Make this yours",
        exact: true,
      });
      await themePreview
        .getByRole("textbox", { name: "Project name", exact: true })
        .fill("A handcrafted app");
      await herbPreset.focus();
      await page.keyboard.press("Enter");
      assert.equal(await herbPreset.getAttribute("aria-pressed"), "true");
      const componentLibrary = page.getByRole("region", {
        name: "Building blocks. Your composition.",
        exact: true,
      });
      const componentTabs = componentLibrary.getByRole("tab");
      async function checkCodeControls(region, copySource = false) {
        const sample = region.locator("[data-home-code-sample]");
        const bounds = await sample.evaluate((node) => {
          const pane = node.parentElement;
          const outer = pane.getBoundingClientRect(),
            inner = node.getBoundingClientRect();
          return {
            left: inner.left - outer.left,
            right: outer.right - inner.right,
            top: inner.top - outer.top,
            bottom: outer.bottom - inner.bottom,
            border: parseFloat(getComputedStyle(pane).borderTopWidth),
            children: pane.children.length,
          };
        });
        assert.equal(
          bounds.children,
          1,
          "The source pane contains only its code sample, without commentary",
        );
        assert.ok(
          Math.abs(bounds.left) <= 1 &&
            Math.abs(bounds.right) <= 1 &&
            Math.abs(bounds.top - bounds.border) <= 1 &&
            Math.abs(bounds.bottom) <= 1,
          `The code sample fills its pane: ${JSON.stringify(bounds)}`,
        );
        const code = sample.locator("code");
        const source = await code.textContent();
        const lines = sample.locator(".home-code-lines > span");
        const lineCount = source.split("\n").length;
        assert.equal(await lines.count(), lineCount);
        assert.equal(await lines.first().getAttribute("data-line"), "1");
        assert.equal(await lines.last().getAttribute("data-line"), String(lineCount));
        assert.equal(
          await lines.first().evaluate((node) => getComputedStyle(node, "::before").content),
          '"1"',
        );
        assert.equal(await sample.locator(".home-code-lines").getAttribute("aria-hidden"), "true");
        assert.equal(
          await sample.locator("pre").textContent(),
          source,
          "Line numbers do not pollute source text",
        );
        if (copySource) {
          const copyCode = sample.getByRole("button", {
            name: /^Copy (component HTML|theme CSS)$/,
          });
          await copyCode.focus();
          await page.keyboard.press("Enter");
          await page.waitForFunction(
            (node) => node.textContent === "Code copied.",
            await sample.getByRole("status").elementHandle(),
          );
          assert.equal(
            await page.evaluate(() => window.copiedCommand),
            source.trim(),
            "Copy uses the current source without line numbers",
          );
          assert.notEqual(
            await copyCode.evaluate((node) => getComputedStyle(node).outlineStyle),
            "none",
          );
        }
      }
      await componentTabs.first().focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(
        await componentLibrary
          .getByRole("tab", { name: "Fields", exact: true })
          .getAttribute("aria-selected"),
        "true",
      );
      await page.keyboard.press("Tab");
      assert.equal(
        await componentLibrary
          .getByRole("tabpanel", { name: "Fields", exact: true })
          .evaluate((node) => node === document.activeElement),
        true,
      );
      await componentLibrary
        .getByRole("textbox", { name: "Email address", exact: true })
        .fill("maker@example.com");
      await componentLibrary.getByRole("tab", { name: "Fields", exact: true }).focus();
      await page.keyboard.press("End");
      assert.equal(
        await componentLibrary
          .getByRole("tab", { name: "Accordions", exact: true })
          .getAttribute("aria-selected"),
        "true",
      );
      const disclosure = componentLibrary.locator("summary").first();
      await disclosure.focus();
      await page.keyboard.press("Enter");
      assert.equal(await disclosure.evaluate((node) => node.parentElement.open), true);
      await componentTabs.last().focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await componentTabs.first().getAttribute("aria-selected"), "true");
      await page.keyboard.press("ArrowLeft");
      assert.equal(await componentTabs.last().getAttribute("aria-selected"), "true");
      await page.keyboard.press("Home");
      assert.equal(await componentTabs.first().getAttribute("aria-selected"), "true");
      await componentLibrary.getByRole("tablist").evaluate((node) => {
        node.dir = "rtl";
      });
      await page.keyboard.press("ArrowLeft");
      assert.equal(await componentTabs.nth(1).getAttribute("aria-selected"), "true");
      await componentLibrary.getByRole("tablist").evaluate((node) => {
        node.dir = "ltr";
      });
      for (const width of [1440, 1024, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.emulateMedia({ colorScheme: width < 500 ? "dark" : "light" });
        await page.waitForFunction(
          (dark) => document.documentElement.dataset.theme === (dark ? "dark" : "light"),
          width < 500,
        );
        const appearance = width < 500 ? "dark" : "light";
        const stage = page.locator(".home-hero-stage");
        const collage = stage.locator(".home-collage");
        assert.equal(
          await collage.first().isVisible(),
          width >= 1350,
          `${width}: collage adapts to available space`,
        );
        {
          const specimens = await stage.evaluate((node) => {
            const stageBounds = node.getBoundingClientRect();
            return [
              ...node.querySelectorAll(
                ".home-collage-media img, .home-collage-stack .wm-toggle, .home-collage-stack .wm-slider",
              ),
            ].map((item) => {
              const rect = item.getBoundingClientRect();
              return {
                visible:
                  rect.left < stageBounds.right &&
                  rect.right > stageBounds.left &&
                  rect.top >= stageBounds.top &&
                  rect.bottom <= stageBounds.bottom,
                loaded: item.tagName !== "IMG" || (item.complete && item.naturalWidth > 0),
              };
            });
          });
          assert.equal(specimens.length, 3);
          assert.ok(
            specimens.every((item) => item.visible && item.loaded),
            "Controls and real media are visible together in the collage",
          );
        }
        const heroControls = stage.getByRole("form", { name: "Hero preview controls" });
        assert.equal(
          await heroControls.evaluate((node) =>
            Boolean(node.closest("[inert], [aria-hidden=true]")),
          ),
          false,
        );
        const livePreview = heroControls.getByRole("checkbox", { name: "Live preview" });
        const grid = heroControls.getByRole("checkbox", { name: "Show grid" });
        const zoom = heroControls.getByRole("slider", { name: "Canvas zoom" });
        const canvas = stage.locator("[data-home-canvas]");
        await livePreview.focus();
        await page.keyboard.press("Space");
        await zoom.focus();
        await page.keyboard.press("Home");
        assert.equal(await zoom.inputValue(), "25");
        assert.equal(
          await canvas.evaluate((node) => node.style.getPropertyValue("--home-preview-scale")),
          "1",
          "Paused preview holds its image",
        );
        await heroControls.getByRole("button", { name: "Apply", exact: true }).click();
        assert.equal(
          await canvas.evaluate((node) => node.style.getPropertyValue("--home-preview-scale")),
          "0.2",
        );
        assert.match(
          await heroControls.locator("[data-home-canvas-status]").textContent(),
          /Preview applied/,
        );
        await heroControls.locator(".wm-toggle").click();
        assert.equal(await livePreview.isChecked(), true);
        await grid.uncheck();
        assert.equal(
          await canvas.evaluate((node) => node.classList.contains("home-canvas-grid")),
          false,
        );
        await zoom.focus();
        await page.keyboard.press("End");
        assert.equal(
          await canvas.evaluate((node) => node.style.getPropertyValue("--home-preview-scale")),
          "1.6",
        );
        assert.equal(
          await canvas.locator("img").evaluate((node) => getComputedStyle(node).transform),
          "matrix(1.6, 0, 0, 1.6, 0, 0)",
        );
        await heroControls.getByRole("button", { name: "Reset", exact: true }).focus();
        await page.keyboard.press("Enter");
        await page.waitForFunction(() =>
          document
            .querySelector("[data-home-canvas-status]")
            .textContent.startsWith("Preview reset"),
        );
        assert.equal(await zoom.inputValue(), "125");
        assert.equal(await livePreview.isChecked(), true);
        assert.equal(await grid.isChecked(), true);
        assert.equal(
          await canvas.evaluate((node) => node.style.getPropertyValue("--home-preview-scale")),
          "1",
        );
        assert.equal(await canvas.getAttribute("href"), "./gallery.html");
        const heroDisclosure = stage.locator(".home-collage-stack summary");
        await heroDisclosure.focus();
        await page.keyboard.press("Enter");
        assert.equal(await heroDisclosure.evaluate((node) => node.parentElement.open), true);
        assert.equal(
          await heroDisclosure.evaluate((node) => {
            const outer = node.closest(".home-hero-stage").getBoundingClientRect();
            const disclosure = node.parentElement.getBoundingClientRect();
            return (
              disclosure.left >= outer.left &&
              disclosure.right <= outer.right &&
              disclosure.bottom <= outer.bottom
            );
          }),
          true,
          "Expanded hero content remains fully reachable",
        );
        await page.keyboard.press("Enter");
        assert.equal(await heroDisclosure.evaluate((node) => node.parentElement.open), false);
        const heroBounds = await stage.evaluate((node) => {
          const outer = node.getBoundingClientRect();
          const live = node.querySelector(".home-workbench").getBoundingClientRect();
          return {
            contained:
              live.left >= outer.left &&
              live.right <= outer.right &&
              live.top >= outer.top &&
              live.bottom <= outer.bottom,
            sourceTop: node.querySelector(".home-collage-source").getBoundingClientRect().top,
            liveBottom: live.bottom,
          };
        });
        assert.equal(
          heroBounds.contained,
          true,
          `${width}: the interactive workbench is not clipped`,
        );
        if (width >= 1350)
          assert.ok(
            heroBounds.sourceTop > heroBounds.liveBottom,
            "The code specimen does not overlap the live workbench",
          );
        const expectedAccent = width < 500 ? "rgb(115, 227, 148)" : "rgb(19, 122, 54)";
        await page.waitForFunction(
          (color) =>
            getComputedStyle(document.querySelector(".home-theme-card .wm-btn-primary")).color ===
            color,
          expectedAccent,
        );
        await page.waitForFunction(() =>
          document.querySelector("[data-home-theme-code] .token.property"),
        );
        await checkCodeControls(theming, width === 1440 || width === 320);
        assert.match(
          await theming.locator("[data-home-theme-code]").textContent(),
          new RegExp(`Herb, ${appearance} appearance`),
        );
        const codeProperties = [
          ...(await theming.locator("[data-home-theme-code]").textContent()).matchAll(
            /(--wm-[\w-]+): ([^;]+);/g,
          ),
        ];
        assert.ok(codeProperties.length > 0);
        for (const [, name, value] of codeProperties) {
          assert.equal(
            await themePreview.evaluate(
              (node, property) => node.style.getPropertyValue(property),
              name,
            ),
            value,
          );
        }
        assert.equal(await page.locator("html").getAttribute("data-theme"), appearance);
        assert.equal(await page.evaluate(() => localStorage.getItem("wm-showcase-theme")), null);
        assert.notEqual(
          await page
            .locator("html")
            .evaluate((node) =>
              getComputedStyle(node).getPropertyValue("--wm-color-accent").trim(),
            ),
          await themePreview.evaluate((node) =>
            getComputedStyle(node).getPropertyValue("--wm-color-accent").trim(),
          ),
        );
        await defaultPreset.click();
        assert.equal(await defaultPreset.getAttribute("aria-pressed"), "true");
        assert.equal(await herbPreset.getAttribute("aria-pressed"), "false");
        assert.equal(await themePreview.evaluate((node) => node.style.length), 0);
        await page.waitForFunction(() =>
          document.querySelector("[data-home-theme-code] .token.atrule"),
        );
        await checkCodeControls(theming, width === 1440);
        await page.waitForFunction(
          () =>
            getComputedStyle(document.querySelector(".home-theme-card .wm-btn-primary")).color ===
            getComputedStyle(document.querySelector(".home-actions .wm-btn-primary")).color,
        );
        assert.equal(
          await previewAction.evaluate((node) => getComputedStyle(node).color),
          await page
            .locator(".home-actions .wm-btn-primary")
            .first()
            .evaluate((node) => getComputedStyle(node).color),
        );
        await herbPreset.click();
        assert.equal(
          await themePreview
            .getByRole("textbox", { name: "Project name", exact: true })
            .inputValue(),
          "A handcrafted app",
        );
        const tabCells = await componentTabs.evaluateAll((nodes) =>
          nodes.map((node) => {
            const rect = node.getBoundingClientRect();
            return {
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
              overflow: node.scrollWidth > node.clientWidth,
            };
          }),
        );
        assert.equal(tabCells[0].top, tabCells[1].top, `${width}: two choices share the first row`);
        assert.ok(tabCells[1].left > tabCells[0].left, `${width}: choices occupy separate columns`);
        assert.ok(
          tabCells[2].top > tabCells[0].top,
          `${width}: the third choice starts the next row`,
        );
        assert.ok(
          Math.abs(tabCells[0].width - tabCells[1].width) < 1,
          `${width}: equal column widths`,
        );
        assert.equal(
          tabCells.some((cell) => cell.overflow),
          false,
          `${width}: labels fit their cells`,
        );
        for (const tab of await componentTabs.all()) {
          await tab.click();
          await page.waitForFunction(() =>
            document.querySelector("[data-home-component-code] .token.tag"),
          );
          await checkCodeControls(componentLibrary, width === 1440 || width === 320);
          const panel = componentLibrary.getByRole("tabpanel");
          const sample = await panel.locator(".home-component-sample").innerHTML();
          const source = await componentLibrary.locator("[data-home-component-code]").textContent();
          assert.equal(source.replace(/\s+/g, " ").trim(), sample.replace(/\s+/g, " ").trim());
          assert.equal(
            await componentLibrary.locator('[role="tab"][aria-selected="true"]').count(),
            1,
          );
          assert.equal(await panel.isVisible(), true);
          if (width > 760) {
            const alignment = await componentLibrary.evaluate((node) => ({
              heading: node.querySelector("#home-components-title").getBoundingClientRect().top,
              preview: node.querySelector(".home-component-example").getBoundingClientRect().top,
            }));
            assert.ok(
              Math.abs(alignment.heading - alignment.preview) <= 1,
              `${width}: heading and preview align for ${await tab.textContent()}: ${JSON.stringify(alignment)}`,
            );
          }
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            true,
            `${width}: component example overflow`,
          );
          assert.notEqual(
            await componentLibrary
              .locator("[data-home-component-code] .token.tag")
              .first()
              .evaluate((node) => getComputedStyle(node).color),
            await componentLibrary
              .locator("[data-home-component-code]")
              .evaluate((node) => getComputedStyle(node).color),
          );
        }
        await componentLibrary.getByRole("tab", { name: "Fields", exact: true }).click();
        assert.equal(
          await componentLibrary
            .getByRole("textbox", { name: "Email address", exact: true })
            .inputValue(),
          "maker@example.com",
        );
        await componentTabs.first().click();
        if (width === 1440) {
          await page.evaluate(() => {
            window.rejectCopy = true;
          });
          await componentLibrary.getByRole("button", { name: "Copy component HTML" }).click();
          await page.waitForFunction(() =>
            document
              .getElementById("home-component-copy-status")
              .textContent.includes("Could not copy."),
          );
          assert.match(
            await componentLibrary.getByRole("status").textContent(),
            /copy it manually/,
          );
          await page.evaluate(() => {
            window.rejectCopy = false;
          });
          await componentTabs.nth(1).click();
          assert.equal(
            await componentLibrary.getByRole("status").textContent(),
            "",
            "Changing source clears obsolete copy feedback",
          );
          await componentTabs.first().click();
        }
        const projectSection = page.getByRole("region", {
          name: "Built with Wintermuted UI",
          exact: true,
        });
        await projectSection.scrollIntoViewIfNeeded();
        for (const image of await projectSection.locator("img").all()) {
          await image.evaluate((node) => node.decode());
          assert.equal(await image.evaluate((node) => node.naturalWidth > 0), true);
        }
        const projectLink = projectSection.getByRole("link", { name: "Game of Life", exact: true });
        await projectLink.focus();
        assert.equal(await projectLink.evaluate((node) => node === document.activeElement), true);
        await page.keyboard.press("Tab");
        const nextProjectLink = projectSection.getByRole("link", {
          name: "Icon Builder",
          exact: true,
        });
        assert.equal(
          await nextProjectLink.evaluate((node) => node === document.activeElement),
          true,
        );
        assert.notEqual(
          await nextProjectLink.evaluate((node) => getComputedStyle(node).outlineStyle),
          "none",
        );
        for (const icon of await page.locator(".home-foundation-title .docs-content-icon").all()) {
          const colors = await icon.evaluate((node) => ({
            stroke: getComputedStyle(node).stroke,
            text: getComputedStyle(node.parentElement).color,
          }));
          assert.equal(
            colors.stroke,
            colors.text,
            "Callout icons match heading text in both appearances",
          );
        }
        for (const name of ["Get started", "Find a component"]) {
          const action = page.getByRole("link", { name, exact: true });
          assert.equal(
            await action.evaluate((node) => getComputedStyle(node).textDecorationLine),
            "none",
          );
          await action.hover();
          assert.equal(
            await action.evaluate((node) => getComputedStyle(node).textDecorationLine),
            "none",
          );
          await action.focus();
          assert.equal(
            await action.evaluate((node) => getComputedStyle(node).textDecorationLine),
            "none",
          );
        }
        for (const tab of [data, controls, navigation]) {
          await tab.click();
          const geometry = await page.evaluate(() => {
            const header = document.querySelector(".docs-topbar-brand").getBoundingClientRect();
            const main = document.querySelector(".home-main").getBoundingClientRect();
            const gap = (first, second) =>
              second.getBoundingClientRect().top - first.getBoundingClientRect().bottom;
            const input = document.getElementById("home-workspace-name");
            return {
              overflow: document.documentElement.scrollWidth > innerWidth,
              left: main.left,
              right: innerWidth - main.right,
              headerLeft: header.left,
              copyGap: gap(
                document.querySelector(".home-lead"),
                document.querySelector(".home-actions"),
              ),
              fieldGap: input.closest("[hidden]") ? null : gap(input.labels[0], input),
            };
          });
          assert.equal(geometry.overflow, false, `${width}: ${JSON.stringify(geometry)}`);
          assert.ok(Math.abs(geometry.left - geometry.headerLeft) <= 1, JSON.stringify(geometry));
          assert.ok(Math.abs(geometry.right - geometry.headerLeft) <= 1, JSON.stringify(geometry));
          assert.ok(geometry.copyGap >= 23, JSON.stringify(geometry));
          if (geometry.fieldGap !== null)
            assert.ok(geometry.fieldGap >= 7, JSON.stringify(geometry));
        }
        await data.click();
        await page.evaluate(() => window.scrollTo(0, 0));
        if (artifacts && [1440, 390].includes(width)) {
          await page.locator(".home-hero").screenshot({
            path: join(artifacts, `home-hero-${width}.png`),
            animations: "disabled",
          });
          await page.screenshot({
            path: join(artifacts, `home-workbench-${width}.png`),
            fullPage: true,
            animations: "disabled",
          });
          await theming.screenshot({
            path: join(artifacts, `home-theming-${width}.png`),
            animations: "disabled",
            style: ".docs-topbar { visibility: hidden; }",
          });
          await componentLibrary.screenshot({
            path: join(artifacts, `home-components-${width}.png`),
            animations: "disabled",
            style: ".docs-topbar { visibility: hidden; }",
          });
        }
      }
      assert.deepEqual(errors, []);
      const plain = await browser.newContext({
        javaScriptEnabled: false,
        viewport: { width: 390, height: 900 },
      });
      await plain.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const staticPage = await plain.newPage();
      await staticPage.goto(url);
      assert.equal(await staticPage.locator("[data-home-theme-options]").isVisible(), false);
      assert.equal(await staticPage.locator("[data-home-component-tabs]").isVisible(), false);
      assert.equal(await staticPage.locator("[data-home-component-source]").isVisible(), false);
      assert.equal(await staticPage.locator("[data-home-copy-code]:not([hidden])").count(), 0);
      for (const panel of await staticPage.locator("[data-home-component-panel]").all())
        assert.equal(await panel.isVisible(), true);
      assert.equal(
        await staticPage.getByRole("region", { name: "Themed component preview" }).isVisible(),
        true,
      );
      assert.match(
        await staticPage.locator("[data-home-theme-code]").textContent(),
        /No overrides needed/,
      );
      assert.equal(await staticPage.locator(".home-project-logos a").count(), 5);
      assert.equal(await staticPage.locator("[data-home-views]").isVisible(), false);
      for (const panel of await staticPage.locator("[data-home-panel]").all())
        assert.equal(await panel.isVisible(), true);
      await staticPage.setViewportSize({ width: 1440, height: 1000 });
      assert.equal(await staticPage.locator(".home-collage").first().isVisible(), false);
      assert.equal(
        await staticPage
          .locator(".home-hero-stage")
          .evaluate((node) => node.scrollHeight <= node.clientHeight),
        true,
        "The no-JavaScript stage grows with all three examples",
      );
      await staticPage.setViewportSize({ width: 390, height: 900 });
      assert.equal(
        await staticPage.getByRole("button", { name: "Update preview" }).isDisabled(),
        true,
      );
      assert.equal(
        await staticPage
          .getByRole("form", { name: "Hero preview controls" })
          .getByRole("button", { name: "Apply", exact: true })
          .isDisabled(),
        true,
      );
      assert.equal(await staticPage.getByRole("slider", { name: "Canvas zoom" }).isVisible(), true);
      assert.equal(await staticPage.locator("[data-home-copy]").isVisible(), false);
      assert.equal(await staticPage.locator(".home-foundation-title svg").count(), 3);
      assert.equal(
        await staticPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
      await staticPage
        .getByRole("navigation", { name: "Example documentation navigation" })
        .getByRole("link", { name: "Architecture", exact: true })
        .click();
      assert.match(staticPage.url(), /\/architecture\.html$/);
      await staticPage.goto(url.replace("index.html", "buttons.html"));
      for (const name of ["Link Primary", "Link Secondary"]) {
        assert.equal(
          await staticPage
            .getByRole("link", { name, exact: true })
            .evaluate((node) => getComputedStyle(node).textDecorationLine),
          "none",
        );
      }
      for (const selector of [".component-source a", ".btn-link", ".wm-btn.wm-btn-link"]) {
        assert.equal(
          await staticPage
            .locator(selector)
            .evaluate((node) => getComputedStyle(node).textDecorationLine),
          "underline",
        );
      }
      await plain.close();
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
