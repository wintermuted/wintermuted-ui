import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { contrastRatio } from "../packages/showcase/src/examples/theme-playground-model.js";
import { starterPresets } from "../packages/showcase/src/examples/theme-playground-presets.js";
import { externalRequests } from "./helpers/network.js";

test(
  "appearance bootstrap restores palettes before runtime owners and shares preferences with React",
  { timeout: 90000 },
  async (t) => {
    const cacheDir = await mkdtemp(join(tmpdir(), "wm-appearance-vite-"));
    t.after(() => rm(cacheDir, { recursive: true, force: true }));
    const server = await createServer({
      cacheDir,
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const context = await browser.newContext({ colorScheme: "light" });
      await context.route(externalRequests, (route) => route.fulfill({ body: "" }));
      const page = await context.newPage();
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      await page.goto(`${base}installation.html`);
      await page.evaluate(() => {
        localStorage.setItem("wm-showcase-theme", "dark");
        localStorage.setItem("wm-showcase-theme:palette", "press-maintenance-part-one");
      });
      const runtimeOwner = /\/showcase\/(?:showcase\.js|examples\/react\.js)(?:\?|$)/;
      await page.route(runtimeOwner, (route) =>
        route.fulfill({ body: "", contentType: "text/javascript" }),
      );
      for (const file of ["installation.html", "react.html"]) {
        await page.goto(`${base}${file}`);
        const beforeOwners = await page.evaluate(() => ({
          theme: document.documentElement.dataset.theme,
          scheme: document.documentElement.style.colorScheme,
          background: getComputedStyle(document.documentElement)
            .getPropertyValue("--wm-color-bg")
            .trim(),
        }));
        const preset = starterPresets.find((preset) => preset.id === "press-maintenance-part-one");
        assert.deepEqual(beforeOwners, {
          theme: "dark",
          scheme: "dark",
          background: preset.themes.dark["--wm-color-bg"],
        });
      }
      await page.unroute(runtimeOwner);
      await page.goto(`${base}react.html`);
      const appearance = page.getByRole("combobox", { name: "Appearance", exact: true });
      await appearance.waitFor();
      assert.equal(await appearance.inputValue(), "dark");
      await appearance.selectOption("light");
      assert.equal(await page.evaluate(() => localStorage.getItem("wm-showcase-theme")), "light");
      await page.goto(`${base}installation.html`);
      await page.getByRole("button", { name: "Appearance: Light", exact: true }).waitFor();
      assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
      assert.deepEqual(failures, []);
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "footer density changes real controls, persists across pages and tabs, and reports storage failures",
  { timeout: 90000 },
  async (t) => {
    const cacheDir = await mkdtemp(join(tmpdir(), "wm-density-vite-"));
    t.after(() => rm(cacheDir, { recursive: true, force: true }));
    const server = await createServer({
      cacheDir,
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await context.route(externalRequests, (route) => route.fulfill({ body: "" }));
      const page = await context.newPage(),
        other = await context.newPage();
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      const key = "wm-showcase-theme:palette:density";
      await page.goto(`${base}forms.html`);
      await other.goto(`${base}cards.html`);
      const controlHeight = () =>
        page.locator("#document-name").evaluate((node) => node.getBoundingClientRect().height);
      const comfortableHeight = await controlHeight();
      const density = page.getByRole("button", { name: /^Density: / });
      assert.equal(await density.getAttribute("aria-label"), "Density: Comfortable");
      await density.click();
      await page.getByRole("menuitemradio", { name: "Compact", exact: true }).click();
      assert.ok(
        (await controlHeight()) < comfortableHeight,
        "Compact reduces the actual input height",
      );
      await other.getByRole("button", { name: "Density: Compact", exact: true }).waitFor();
      await page.reload();
      assert.equal(await page.locator("html").getAttribute("data-density"), "compact");
      await page.goto(`${base}components.html`);
      assert.equal(await page.locator("#site-density").inputValue(), "compact");
      await density.press("ArrowDown");
      await page.keyboard.press("Home");
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("html").getAttribute("data-density"), "comfortable");
      assert.equal(await page.evaluate((key) => localStorage.getItem(key), key), null);
      assert.equal(await density.evaluate((node) => node === document.activeElement), true);
      await page.setViewportSize({ width: 320, height: 844 });
      await density.click();
      const menu = page.getByRole("menu", { name: "Density", exact: true });
      const bounds = await menu.boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 320);
      await page.keyboard.press("Escape");
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
      await other.evaluate((key) => localStorage.setItem(key, "unknown"), key);
      await page
        .getByText(
          "Incoming density preference was rejected; the current density remains applied.",
          { exact: true },
        )
        .waitFor();
      assert.equal(await page.locator("html").getAttribute("data-density"), "comfortable");
      await page.reload();
      assert.match(
        await page.locator("#site-density-status").textContent(),
        /could not be restored/,
      );
      await page.goto(`${base}layout-example-sidebar.html`);
      assert.equal(await page.locator("html").getAttribute("data-density"), null);
      assert.equal(await page.locator(".docs-site-footer").count(), 0);
      await context.close();

      const denied = await browser.newContext();
      await denied.route(externalRequests, (route) => route.fulfill({ body: "" }));
      await denied.addInitScript(() => {
        Storage.prototype.setItem = () => {
          throw new DOMException("Storage denied", "SecurityError");
        };
      });
      const deniedPage = await denied.newPage();
      await deniedPage.goto(`${base}docs.html`);
      await deniedPage.locator("#site-density").selectOption("compact", { force: true });
      assert.equal(await deniedPage.locator("html").getAttribute("data-density"), "compact");
      assert.equal(await deniedPage.locator("#site-density-status").isVisible(), true);
      assert.match(
        await deniedPage.locator("#site-density-status").textContent(),
        /could not be saved/,
      );
      await denied.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "footer palettes persist across pages and tabs, follow appearance, and preserve isolated previews",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
      // index.html and about.html load img.shields.io badges, so don't wait on a host we don't control (#292).
      await context.route(externalRequests, (route) => route.fulfill({ body: "" }));
      await context.route("https://api.github.com/**", (route) => route.fulfill({ json: [] }));
      await context.route("**/styles/showcase.css?v=24", (route) =>
        route.fulfill({
          contentType: "text/css",
          body: "/* Cached stylesheet from before the global footer. */",
        }),
      );
      const page = await context.newPage(),
        other = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      await page.goto(`${base}typography.html`);
      assert.match(
        await page.locator("#site-font-status").textContent(),
        /Following the selected palette/,
      );
      await other.goto(`${base}cards.html`);
      const baseline = await page
        .locator("html")
        .evaluate((el) => getComputedStyle(el).getPropertyValue("--wm-color-bg").trim());
      const themeButton = page.getByRole("button", { name: /^Theme: / });
      await themeButton.click();
      const themeMenu = page.getByRole("menu", { name: "Theme", exact: true });
      const maintenance = themeMenu.getByRole("menuitemradio", {
        name: "Maintenance",
        exact: true,
      });
      const original = themeMenu.getByRole("menuitemradio", {
        name: "Wintermuted defaults",
        exact: true,
      });
      const appearanceSelect = page.locator("[data-theme-select]");
      for (const theme of ["light", "dark"]) {
        await appearanceSelect.selectOption(theme, { force: true });
        await page.waitForFunction(
          (theme) => document.documentElement.dataset.theme === theme,
          theme,
        );
        const preview = await maintenance.evaluate((el) => {
          const style = getComputedStyle(el);
          return { background: style.backgroundColor, color: style.color, font: style.fontFamily };
        });
        assert.equal(
          preview.background,
          theme === "light" ? "rgb(223, 199, 142)" : "rgb(110, 102, 91)",
        );
        assert.match(preview.font, /Georgia/);
        const hex = (value) =>
          `#${value
            .match(/\d+/g)
            .slice(0, 3)
            .map((channel) => Number(channel).toString(16).padStart(2, "0"))
            .join("")}`;
        assert.ok(contrastRatio(hex(preview.background), hex(preview.color)) >= 4.5);
        assert.match(await original.evaluate((el) => getComputedStyle(el).fontFamily), /Inter/);
      }
      await appearanceSelect.selectOption("light", { force: true });
      await maintenance.focus();
      assert.equal(
        await maintenance.evaluate(
          (el) => getComputedStyle(el).outlineColor === getComputedStyle(el).color,
        ),
        true,
      );
      assert.deepEqual(
        await themeMenu.getByRole("menuitemradio").allTextContents(),
        starterPresets.map((preset) => preset.label),
      );
      assert.equal(
        await themeMenu
          .getByRole("group", { name: "Press", exact: true })
          .getByRole("menuitemradio")
          .count(),
        22,
      );
      await themeMenu.getByRole("menuitemradio", { name: "High Growth", exact: true }).click();
      assert.equal(await themeButton.getAttribute("aria-label"), "Theme: High Growth");
      await page.reload();
      assert.equal(await page.locator("#site-palette").inputValue(), "press-high-growth-handbook");
      await page.getByRole("button", { name: "Theme: High Growth", exact: true }).waitFor();
      assert.match(
        await page.locator(".docs-topbar").evaluate((el) => getComputedStyle(el).fontFamily),
        /ui-monospace/,
      );
      await themeButton.click();
      assert.equal(
        await original.evaluate((el) => getComputedStyle(el).backgroundColor),
        "rgb(255, 255, 255)",
      );
      assert.match(await original.evaluate((el) => getComputedStyle(el).fontFamily), /Inter/);
      await themeMenu.getByRole("menuitemradio", { name: "Press", exact: true }).click();
      assert.equal(await themeButton.getAttribute("aria-label"), "Theme: Press");
      await themeButton.press("ArrowDown");
      await page.keyboard.press("Home");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      assert.equal(await themeButton.evaluate((el) => el === document.activeElement), true);
      await themeButton.press("ArrowUp");
      await page.keyboard.press("Escape");
      assert.equal(await themeButton.getAttribute("aria-expanded"), "false");
      assert.equal(await themeButton.evaluate((el) => el === document.activeElement), true);
      await other.locator('html[data-site-palette="press"]').waitFor({ state: "attached" });
      assert.equal(await other.locator("#site-palette").inputValue(), "press");
      assert.equal(
        await other.getByRole("button", { name: "Theme: Press", exact: true }).isVisible(),
        true,
      );
      assert.equal(await page.locator("#site-palette-status").isVisible(), false);
      assert.equal(await page.locator(".docs-topbar .docs-theme-chooser").count(), 0);
      assert.equal(await page.locator(".docs-site-footer .docs-theme-chooser").count(), 3);
      assert.equal(
        await themeButton.evaluate((el) => {
          const appearance = document.querySelector(
            ".docs-theme-chooser:has([data-theme-select]) .docs-theme-trigger",
          );
          return ["borderRadius", "padding", "fontSize"].every(
            (property) => getComputedStyle(el)[property] === getComputedStyle(appearance)[property],
          );
        }),
        true,
      );
      assert.match(
        await page
          .locator(".page-header > .page-title")
          .evaluate((el) => getComputedStyle(el).fontFamily),
        /Georgia/,
      );
      assert.match(
        await page.locator("body").evaluate((el) => getComputedStyle(el).fontFamily),
        /Helvetica Neue/,
      );
      assert.match(
        await page.locator(".docs-topbar").evaluate((el) => getComputedStyle(el).fontFamily),
        /ui-monospace/,
      );
      await page.locator(".docs-footer-fonts summary").click();
      const headingFont = page.getByLabel("Heading font", { exact: true });
      const customHeading = '"Custom Heading", Georgia, serif';
      await headingFont.fill(customHeading);
      await headingFont.press("Tab");
      await other.waitForFunction(
        (stack) => document.documentElement.style.getPropertyValue("--wm-font-heading") === stack,
        customHeading,
      );
      await headingFont.fill('url("font.woff2")');
      await headingFont.press("Tab");
      assert.equal(await headingFont.getAttribute("aria-invalid"), "true");
      assert.equal(
        await page.locator("html").evaluate((el) => el.style.getPropertyValue("--wm-font-heading")),
        customHeading,
      );
      await page.getByLabel("Body font", { exact: true }).fill("Arial, sans-serif");
      await page.getByLabel("Body font", { exact: true }).press("Tab");
      assert.equal(await headingFont.inputValue(), 'url("font.woff2")');
      assert.equal(await headingFont.getAttribute("aria-invalid"), "true");
      await page.getByRole("button", { name: "Use palette fonts" }).click();
      assert.match(
        await page
          .locator(".page-header > .page-title")
          .evaluate((el) => getComputedStyle(el).fontFamily),
        /Georgia/,
      );
      await page.getByLabel("Code font", { exact: true }).fill("Consolas, monospace");
      await page.getByLabel("Code font", { exact: true }).press("Tab");
      await page.reload();
      assert.equal(
        await page.getByLabel("Code font", { exact: true }).inputValue(),
        "Consolas, monospace",
      );
      assert.match(
        await page
          .locator("pre.code-block")
          .first()
          .evaluate((el) => getComputedStyle(el).fontFamily),
        /Consolas/,
      );
      await page.locator(".docs-footer-fonts summary").click();
      await page.getByRole("button", { name: "Use palette fonts" }).click();
      await page.locator(".docs-footer-fonts summary").click();
      assert.equal(
        await page.evaluate(() => localStorage.getItem("wm-showcase-theme:palette:fonts")),
        null,
      );
      await page.locator("[data-theme-select]").selectOption("dark", { force: true });
      await page.waitForFunction(
        () => getComputedStyle(document.body).backgroundColor === "rgb(0, 0, 0)",
      );
      assert.equal(
        await page.locator("body").evaluate((el) => getComputedStyle(el).color),
        "rgb(247, 247, 239)",
      );
      await page.goto(`${base}theme-playground.html`);
      assert.equal(await page.locator("#site-palette").inputValue(), "press");
      await page.getByLabel("Preview appearance").waitFor();
      const frame = page.frameLocator("#theme-preview");
      assert.equal(await frame.locator("html").getAttribute("data-site-palette"), null);
      assert.notEqual(
        await frame
          .locator("html")
          .evaluate((el) => getComputedStyle(el).getPropertyValue("--wm-color-bg").trim()),
        "#000000",
      );
      await page.locator("#site-palette").selectOption("original", { force: true });
      assert.equal(
        await page.evaluate(() => localStorage.getItem("wm-showcase-theme:palette")),
        null,
      );
      await page.locator("[data-theme-select]").selectOption("light", { force: true });
      assert.equal(
        await page
          .locator("html")
          .evaluate((el) => getComputedStyle(el).getPropertyValue("--wm-color-bg").trim()),
        baseline,
      );
      assert.equal(
        await page.evaluate(() => {
          const scope = document.createElement("section");
          scope.style.setProperty("--wm-font-sans", '"Courier New", monospace');
          scope.style.fontFamily = "var(--wm-font-sans)";
          const heading = document.createElement("h3");
          heading.textContent = "Scoped heading";
          scope.append(heading);
          document.body.append(scope);
          const inherited =
            getComputedStyle(heading).fontFamily === getComputedStyle(scope).fontFamily;
          scope.remove();
          return inherited;
        }),
        true,
      );
      await page.goto(`${base}react.html`);
      await page.locator("#site-palette").selectOption("press", { force: true });
      for (const file of [
        "index.html",
        "docs.html",
        "charts.html",
        "examples.html",
        "blog.html",
        "about.html",
        "reference-theme-provider.html",
        "react.html",
      ]) {
        await page.goto(`${base}${file}`);
        assert.equal(await page.locator("#site-palette").inputValue(), "press", file);
        assert.equal(
          await page.getByRole("button", { name: "Theme: Press", exact: true }).isEnabled(),
          true,
          file,
        );
        assert.equal(
          await page.locator(".docs-site-footer").evaluate((el) => {
            const rect = el.getBoundingClientRect();
            return (
              getComputedStyle(el).position === "sticky" &&
              rect.top >= 0 &&
              Math.abs(rect.bottom - innerHeight) < 1
            );
          }),
          true,
          file,
        );
      }
      const appearance = page
        .locator(".docs-site-footer")
        .getByRole("combobox", { name: "Appearance", exact: true });
      await appearance.selectOption("dark");
      await page.getByText("Preference: dark. Resolved: dark.", { exact: true }).waitFor();
      await page
        .getByRole("combobox", { name: "Reference appearance", exact: true })
        .selectOption("light");
      assert.equal(await appearance.inputValue(), "light");
      assert.equal(
        await page.locator(".docs-site-footer").evaluate((el) => getComputedStyle(el).position),
        "sticky",
      );
      for (const offset of [0, 1000]) {
        await page.evaluate((y) => window.scrollTo(0, y), offset);
        assert.equal(
          await page
            .locator(".docs-site-footer")
            .evaluate((el) => Math.abs(el.getBoundingClientRect().bottom - innerHeight) < 1),
          true,
        );
      }
      await page.evaluate(() => document.fonts.ready);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
      await themeButton.click();
      const menuPageScroll = await page.evaluate(() => scrollY);
      await page.keyboard.press("End");
      assert.equal(
        await page.evaluate(() => scrollY),
        menuPageScroll,
        "Menu keyboard navigation must not scroll the article",
      );
      await page.keyboard.press("Home");
      await themeMenu.evaluate(async (el) => {
        el.scrollTop = el.scrollHeight;
        await new Promise(requestAnimationFrame);
      });
      assert.equal(
        await themeMenu.isVisible(),
        true,
        "Scrolling a long book menu must not dismiss it",
      );
      assert.equal(await page.evaluate(() => scrollY), menuPageScroll);
      assert.equal(
        await themeMenu.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return (
            rect.top >= 0 &&
            rect.left >= 0 &&
            rect.bottom <= innerHeight &&
            rect.right <= innerWidth
          );
        }),
        true,
      );
      await page.keyboard.press("Escape");
      await themeButton.click();
      await themeMenu
        .getByRole("menuitemradio", { name: "Stubborn Attachments", exact: true })
        .click();
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
        true,
      );
      await page.locator("#site-palette").selectOption("press", { force: true });
      await page.waitForFunction(
        () =>
          Math.abs(
            document.querySelector(".docs-site-footer").getBoundingClientRect().height -
              Number.parseFloat(
                document.documentElement.style.getPropertyValue("--docs-footer-height"),
              ),
          ) < 1,
      );
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      assert.equal(
        await page.evaluate(() => {
          const footer = document.querySelector(".docs-site-footer").getBoundingClientRect();
          return (
            Math.abs(footer.bottom - innerHeight) < 1 &&
            document.querySelector(".docs-shell").getBoundingClientRect().bottom <= footer.top + 1
          );
        }),
        true,
      );
      await page.locator(".docs-footer-fonts summary").click();
      assert.equal(
        await page.locator(".docs-footer-font-panel").evaluate((el) => {
          const bounds = el.getBoundingClientRect();
          return (
            bounds.left >= 0 &&
            bounds.right <= innerWidth &&
            bounds.top >= 0 &&
            bounds.bottom <= document.querySelector(".docs-site-footer").getBoundingClientRect().top
          );
        }),
        true,
      );
      await page.getByLabel("Body font", { exact: true }).press("Escape");
      assert.equal(await page.locator(".docs-footer-fonts").getAttribute("open"), null);
      assert.deepEqual(errors, []);

      const denied = await browser.newContext();
      await denied.route("https://api.github.com/**", (route) => route.fulfill({ json: [] }));
      await denied.addInitScript(() => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (key.startsWith("wm-showcase-theme:palette"))
            throw new DOMException("Storage denied", "SecurityError");
          return original.call(this, key, value);
        };
      });
      const deniedPage = await denied.newPage();
      await deniedPage.goto(`${base}typography.html`);
      await deniedPage.locator("#site-palette").selectOption("press", { force: true });
      assert.equal(await deniedPage.locator("html").getAttribute("data-site-palette"), "press");
      assert.match(
        await deniedPage.locator("#site-palette-status").textContent(),
        /Could not save the preference/,
      );
      assert.equal(await deniedPage.locator("#site-palette-status").isVisible(), true);
      await deniedPage.locator(".docs-footer-fonts summary").click();
      await deniedPage.getByLabel("Body font", { exact: true }).fill("Georgia, serif");
      await deniedPage.getByLabel("Body font", { exact: true }).press("Tab");
      assert.match(
        await deniedPage.locator("#site-font-status").textContent(),
        /could not be saved/,
      );
      await denied.close();
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "playground edits, resets, exports and contrast remain isolated and keyboard usable",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
      const page = await context.newPage(),
        failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      await page.route("https://api.github.com/**", (route) => route.fulfill({ json: [] }));
      await context.addInitScript(() => {
        if (window === window.top) {
          localStorage.setItem("wm-showcase-theme", "dark");
          localStorage.setItem("wintermuted:theme", "consumer-sentinel");
        }
      });
      const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
      await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
      await page.goto(`${origin}/showcase/theme-playground.html`);
      const appearance = page.getByLabel("Preview appearance");
      await page.getByLabel("Accent text and focus", { exact: true }).waitFor();
      const frame = page.frameLocator("#theme-preview");
      const accent = page.getByLabel("Accent text and focus", { exact: true });
      const output = page.getByLabel("Copyable CSS");
      const originalLight = await accent.inputValue();
      const hostBefore = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        accent: getComputedStyle(document.documentElement)
          .getPropertyValue("--wm-color-accent")
          .trim(),
        storage: { ...localStorage },
      }));
      assert.equal(hostBefore.theme, "dark");
      assert.equal(await frame.locator("html").getAttribute("data-theme"), "light");

      await accent.focus();
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.type("#123");
      await frame
        .getByRole("button", { name: "Save changes" })
        .evaluate((node) => getComputedStyle(node).color);
      await page.waitForFunction(
        () =>
          getComputedStyle(
            document.querySelector("iframe").contentDocument.querySelector(".wm-btn-primary"),
          ).color === "rgb(17, 34, 51)",
      );
      assert.match(await output.inputValue(), /--wm-color-accent: #112233;/);
      await accent.fill("#fff; } body { display: none");
      assert.equal(await accent.inputValue(), "#fff; } body { display: none");
      assert.equal(await accent.getAttribute("aria-invalid"), "true");
      assert.equal(
        await page.getByRole("button", { name: "Copy CSS", exact: true }).isDisabled(),
        true,
      );
      assert.equal(await output.inputValue(), "");
      assert.equal(
        await frame
          .getByRole("button", { name: "Save changes" })
          .evaluate((node) => getComputedStyle(node).color),
        "rgb(17, 34, 51)",
      );
      assert.match(await page.locator("#token-color-accent-error").textContent(), /opaque hex/);

      await appearance.focus();
      await page.keyboard.press("ArrowDown");
      assert.equal(await appearance.inputValue(), "dark");
      const originalDark = await accent.inputValue();
      assert.notEqual(originalDark, originalLight);
      await accent.fill("#ffffff");
      await appearance.selectOption("light");
      assert.equal(await accent.getAttribute("aria-invalid"), "true");
      await page.getByRole("button", { name: "Reset selected appearance" }).focus();
      await page.keyboard.press("Enter");
      assert.equal(await accent.inputValue(), originalLight);
      assert.equal(await accent.getAttribute("aria-invalid"), "false");
      await appearance.selectOption("dark");
      assert.equal(await accent.inputValue(), "#ffffff");

      await page.getByLabel("Scope class (without a dot)").fill("product-theme");
      assert.match(await output.inputValue(), /^\.product-theme\[data-theme="dark"\]/);
      const exported = await output.inputValue();
      assert.deepEqual(
        await page.evaluate((css) => {
          const sheet = document.createElement("style");
          sheet.textContent = css;
          const scope = document.createElement("section");
          scope.className = "product-theme";
          scope.dataset.theme = "dark";
          const other = document.createElement("section");
          other.className = "different-theme";
          other.dataset.theme = "dark";
          document.head.append(sheet);
          document.body.append(scope, other);
          const result = {
            scoped: getComputedStyle(scope).getPropertyValue("--wm-color-accent").trim(),
            outside: getComputedStyle(other).getPropertyValue("--wm-color-accent").trim(),
          };
          sheet.remove();
          scope.remove();
          other.remove();
          return result;
        }, exported),
        { scoped: "#ffffff", outside: originalDark },
      );
      await page.getByRole("button", { name: "Copy CSS", exact: true }).click();
      await page.getByText("CSS copied.", { exact: true }).waitFor();
      assert.equal(
        (await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n"),
        await output.inputValue(),
      );
      await page.getByLabel("Scope class (without a dot)").fill("x } body");
      assert.equal(
        await page.getByRole("button", { name: "Copy CSS", exact: true }).isDisabled(),
        true,
      );
      await page.getByLabel("Export target").selectOption("document");
      assert.match(await output.inputValue(), /^:root\[data-theme="dark"\]/);
      assert.equal(await page.getByLabel("Scope class (without a dot)").isDisabled(), true);
      await page.evaluate(() => {
        navigator.clipboard.writeText = async () => {
          throw new Error("Clipboard denied");
        };
      });
      await page.getByRole("button", { name: "Copy CSS", exact: true }).click();
      await page.getByText(/Copy failed: Clipboard denied/).waitFor();
      assert.equal(await output.evaluate((node) => node === document.activeElement), true);

      await appearance.selectOption("light");
      await page.getByLabel("Secondary text", { exact: true }).fill("#777777");
      await page.getByLabel("Solid card surface", { exact: true }).fill("#ffffff");
      const pair = page
        .locator("#contrast-results article")
        .filter({ has: page.getByRole("heading", { name: "Card body / solid card" }) });
      assert.match(
        await pair.textContent(),
        new RegExp(`${contrastRatio("#777", "#fff").toFixed(2)}:1 - Warning: below 4.5:1`),
      );
      await page.waitForFunction(
        () =>
          getComputedStyle(
            document.querySelector("iframe").contentDocument.querySelector(".wm-card-text"),
          ).color === "rgb(119, 119, 119)",
      );
      assert.equal(
        await frame.locator(".wm-card").evaluate((node) => getComputedStyle(node).backgroundColor),
        "rgb(255, 255, 255)",
      );
      assert.equal(
        await frame.locator(".wm-card-title").evaluate((node) => getComputedStyle(node).fontSize),
        "24px",
      );
      const length = page.getByLabel("Content padding", { exact: true });
      await length.fill("65px");
      assert.equal(await length.getAttribute("aria-invalid"), "true");
      await length.fill("2rem");
      await page.waitForFunction(
        () =>
          getComputedStyle(
            document.querySelector("iframe").contentDocument.querySelector(".wm-card-body"),
          ).paddingTop === "32px",
      );

      const downloadEvent = page.waitForEvent("download");
      await page.getByRole("button", { name: "Download preset", exact: true }).click();
      const download = await downloadEvent;
      assert.equal(download.suggestedFilename(), "wintermuted-theme-preset.json");
      const preset = await readFile(await download.path(), "utf8");
      assert.equal(preset, await page.getByLabel("Preset JSON", { exact: true }).inputValue());
      const data = JSON.parse(preset);
      assert.equal(data.themes.light["--wm-space-4"], "2rem");
      assert.equal(data.themes.dark["--wm-color-accent"], "#ffffff");
      await page.getByRole("button", { name: "Copy share link", exact: true }).click();
      await page.getByText(/Select and copy the share link manually/).waitFor();
      const shareLink = page.getByLabel("Copyable share link", { exact: true });
      assert.equal(await shareLink.evaluate((node) => node === document.activeElement), true);
      const shared = await context.newPage();
      await shared.goto(await shareLink.inputValue());
      await shared.getByText(/Preset imported for light and dark/).waitFor();
      assert.equal(
        await shared.getByLabel("Content padding", { exact: true }).inputValue(),
        "2rem",
      );
      await shared.getByLabel("Preview appearance").selectOption("dark");
      assert.equal(
        await shared.getByLabel("Accent text and focus", { exact: true }).inputValue(),
        "#ffffff",
      );
      await shared.close();

      await page.getByRole("button", { name: "Reset selected appearance" }).click();
      const localPadding = await length.inputValue();
      const json = page.getByLabel("Preset JSON", { exact: true });
      await json.fill('{"schemaVersion":2}');
      await page.getByRole("button", { name: "Import preset JSON", exact: true }).click();
      await page.getByText(/Preset not imported:.*Existing drafts are unchanged/).waitFor();
      assert.equal(await length.inputValue(), localPadding);
      assert.equal(await json.getAttribute("aria-invalid"), "true");
      await json.fill(preset);
      await page.getByRole("button", { name: "Import preset JSON", exact: true }).focus();
      await page.keyboard.press("Enter");
      await page.getByText(/Preset imported for light and dark/).waitFor();
      assert.equal(await length.inputValue(), "2rem");
      assert.equal(await json.getAttribute("aria-invalid"), "false");
      await page.getByRole("button", { name: "Reset selected appearance" }).click();
      await page.getByLabel("Choose a preset JSON file").setInputFiles({
        name: "theme.json",
        mimeType: "application/json",
        buffer: Buffer.from(preset),
      });
      await page.waitForFunction(() => document.getElementById("token-space-4").value === "2rem");
      assert.equal(await page.getByLabel("Choose a preset JSON file").inputValue(), "");
      await page.getByLabel("Choose a preset JSON file").setInputFiles({
        name: "oversized.json",
        mimeType: "application/json",
        buffer: Buffer.alloc(16385, " "),
      });
      await page.getByText(/no larger than 16 KB/).waitFor();
      assert.equal(await length.inputValue(), "2rem");

      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });
      const starter = page.getByRole("combobox", { name: "Starter preset", exact: true });
      const editor = page.locator(".theme-playground");
      await appearance.selectOption("light");
      await editor.getByLabel("Body font", { exact: true }).fill("Arial, sans-serif");
      await editor.getByLabel("Heading font", { exact: true }).fill('"Times New Roman", serif');
      await editor.getByLabel("Code font", { exact: true }).fill("Consolas, monospace");
      await page.waitForFunction(() => {
        const preview = document.querySelector("iframe").contentDocument;
        return (
          getComputedStyle(preview.querySelector("h1")).fontFamily.includes("Times New Roman") &&
          getComputedStyle(preview.querySelector("code")).fontFamily.includes("Consolas")
        );
      });
      assert.match(await output.inputValue(), /--wm-font-heading: "Times New Roman", serif;/);
      await editor.getByLabel("Code font", { exact: true }).fill("var(--unsafe)");
      assert.equal(
        await editor.getByLabel("Code font", { exact: true }).getAttribute("aria-invalid"),
        "true",
      );
      assert.match(
        await frame.locator("code").evaluate((el) => getComputedStyle(el).fontFamily),
        /Consolas/,
      );
      assert.equal(
        await page.getByRole("button", { name: "Copy CSS", exact: true }).isDisabled(),
        true,
      );
      await page.getByRole("button", { name: "Reset selected appearance" }).click();
      assert.deepEqual(
        await starter.locator("option").allTextContents(),
        starterPresets.map((preset) => preset.label),
      );
      assert.equal(await starter.locator('optgroup[label="Press"] option').count(), 22);
      for (const id of [
        "press",
        "press-maintenance-part-one",
        "press-working-in-public",
        "herb",
        "citrus",
        "tomato",
        "oat",
      ]) {
        const before = await accent.inputValue();
        await starter.selectOption(id);
        assert.equal(await accent.inputValue(), before, "Selection alone must not replace drafts");
        await page.getByRole("button", { name: "Apply starter preset", exact: true }).focus();
        await page.keyboard.press("Enter");
        await page
          .locator("#starter-status")
          .getByText(/applied to light and dark/)
          .waitFor();
        const palette = JSON.parse(await json.inputValue());
        assert.equal(
          await length.inputValue(),
          localPadding,
          "Starter palettes must not carry previous spacing edits",
        );
        for (const theme of ["light", "dark"]) {
          await appearance.selectOption(theme);
          assert.equal(await accent.inputValue(), palette.themes[theme]["--wm-color-accent"]);
          await page.waitForFunction(
            ({ theme, color }) => {
              const root = document.querySelector("iframe").contentDocument.documentElement;
              return (
                root.dataset.theme === theme &&
                getComputedStyle(root).getPropertyValue("--wm-color-bg").trim() === color
              );
            },
            { theme, color: palette.themes[theme]["--wm-color-bg"] },
          );
          assert.doesNotMatch(
            await page.locator("#contrast-results").textContent(),
            /Warning: below/,
          );
          if (artifacts) {
            await page.setViewportSize({ width: 1440, height: 1000 });
            await page.locator("#theme-preview").screenshot({
              animations: "disabled",
              path: join(artifacts, `starter-${id}-${theme}.png`),
            });
          }
        }
      }
      await accent.fill("#123456");
      const starterDownloadEvent = page.waitForEvent("download");
      await page.getByRole("button", { name: "Download preset", exact: true }).click();
      const starterDownload = JSON.parse(
        await readFile(await (await starterDownloadEvent).path(), "utf8"),
      );
      assert.equal(
        starterDownload.themes.dark["--wm-color-accent"],
        "#123456",
        "Starter palettes stay editable and export current values",
      );
      await page.getByRole("button", { name: "Copy share link", exact: true }).click();
      const starterShared = await context.newPage();
      await starterShared.goto(await shareLink.inputValue());
      await starterShared.getByText(/Preset imported for light and dark/).waitFor();
      await starterShared.getByLabel("Preview appearance").selectOption("dark");
      assert.equal(
        await starterShared.getByLabel("Accent text and focus", { exact: true }).inputValue(),
        "#123456",
      );
      await starterShared.close();
      await page.getByRole("button", { name: "Reset selected appearance" }).click();
      assert.equal(await accent.inputValue(), originalDark);
      await appearance.selectOption("light");
      assert.equal(
        await accent.inputValue(),
        starterDownload.themes.light["--wm-color-accent"],
        "Reset must leave the other preset appearance intact",
      );
      await starter.selectOption("original");
      await page.getByRole("button", { name: "Apply starter preset", exact: true }).click();
      assert.equal(await accent.inputValue(), originalLight);
      await appearance.selectOption("dark");
      assert.equal(await accent.inputValue(), originalDark);
      for (const value of ["0.0000001px", "0.0000001rem"]) {
        for (const theme of ["light", "dark"]) {
          await appearance.selectOption(theme);
          await length.fill(value);
        }
        const event = page.waitForEvent("download");
        await page.getByRole("button", { name: "Download preset", exact: true }).click();
        const file = await readFile(await (await event).path());
        assert.equal(JSON.parse(file).themes.dark["--wm-space-4"], value);
        await page.getByRole("button", { name: "Reset selected appearance" }).click();
        await page.getByLabel("Choose a preset JSON file").setInputFiles({
          name: "fractional-theme.json",
          mimeType: "application/json",
          buffer: file,
        });
        await page.waitForFunction(
          (value) => document.getElementById("token-space-4").value === value,
          value,
        );
        await page.getByRole("button", { name: "Copy share link", exact: true }).click();
        const fractionalShared = await context.newPage();
        await fractionalShared.goto(await shareLink.inputValue());
        await fractionalShared.getByText(/Preset imported for light and dark/).waitFor();
        assert.equal(
          await fractionalShared.getByLabel("Content padding", { exact: true }).inputValue(),
          value,
        );
        await fractionalShared.getByLabel("Preview appearance").selectOption("dark");
        assert.equal(
          await fractionalShared.getByLabel("Content padding", { exact: true }).inputValue(),
          value,
        );
        await fractionalShared.close();
      }
      await starter.selectOption("oat");
      await page.getByRole("button", { name: "Apply starter preset", exact: true }).click();
      for (const theme of ["light", "dark"]) {
        await appearance.selectOption(theme);
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 1000 });
          if (width <= 1000) {
            await page.waitForFunction(
              () => document.querySelector(".docs-sidebar").getBoundingClientRect().right <= 0,
            );
          }
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
            true,
          );
          assert.equal(
            await frame.locator("html").evaluate((node) => node.scrollWidth <= window.innerWidth),
            true,
          );
          await frame.getByLabel("Project name").focus();
          await page.keyboard.press("Tab");
          assert.equal(
            await frame
              .getByLabel("Project status")
              .evaluate((node) => node === document.activeElement),
            true,
          );
          if (artifacts) {
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.screenshot({
              animations: "disabled",
              path: join(artifacts, `theme-playground-${theme}-${width}.png`),
            });
            await page
              .locator('section[aria-labelledby="preset-heading"]')
              .screenshot({ path: join(artifacts, `theme-presets-${theme}-${width}.png`) });
          }
        }
      }
      assert.deepEqual(
        await page.evaluate(() => ({
          theme: document.documentElement.dataset.theme,
          accent: getComputedStyle(document.documentElement)
            .getPropertyValue("--wm-color-accent")
            .trim(),
          storage: { ...localStorage },
        })),
        hostBefore,
      );
      await page.reload();
      await accent.waitFor();
      assert.equal(
        await accent.inputValue(),
        originalLight,
        "Drafts must not persist across reloads",
      );
      assert.match(await output.inputValue(), /No token overrides/);
      assert.deepEqual(failures, []);
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
