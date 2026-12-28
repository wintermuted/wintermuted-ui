import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

const themeRoot = new URL("../packages/ui-theme/styles/", import.meta.url);
const tokens = await readFile(new URL("tokens.css", themeRoot), "utf8");
const css = await readFile(new URL("components/side-nav.css", themeRoot), "utf8");
const markup = `
  <nav aria-label="Sections">
    <ul class="wm-side-nav">
      <li><a href="#summary" class="active">Summary</a></li>
      <li class="wm-side-nav-group">
        <a href="#experience" aria-expanded="true" aria-controls="roles">Experience</a>
        <ul class="wm-side-nav-sublist" id="roles">
          <li class="wm-side-nav-subgroup-label">Recent roles</li>
          <li class="wm-side-nav-subitem"><a class="wm-side-nav-sublink" href="#current" aria-current="location">Current role with a very long responsibility label</a></li>
          <li class="wm-side-nav-subitem"><a class="wm-side-nav-sublink" href="#earlier">Earlier work</a></li>
        </ul>
      </li>
      <li><a href="#projects">Projects</a></li>
    </ul>
  </nav>`;

test(
  "showcase left sidebar collapses independently of the outline and retains mobile navigation",
  { timeout: 90000 },
  async (t) => {
    const cacheDir = await mkdtemp(join(tmpdir(), "wm-sidebar-vite-"));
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
      const page = await context.newPage();
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      const url = `http://127.0.0.1:${server.httpServer.address().port}/showcase/installation.html`;
      await page.goto(url);
      const menu = page.getByRole("button", { name: "Toggle page navigation", exact: true });
      const sidebar = page.locator(".docs-sidebar");
      const main = page.locator(".docs-main");
      const width = () => main.evaluate((node) => node.getBoundingClientRect().width);
      const assertGutterToggle = async () => {
        assert.equal(await page.locator(".docs-topbar [data-docs-sidebar-toggle]").count(), 0);
        const bounds = await menu.boundingBox();
        const header = await page.locator(".docs-topbar").boundingBox();
        assert.equal(bounds.x, 0);
        assert.ok(bounds.y >= header.y + header.height);
        assert.equal(await menu.evaluate((node) => getComputedStyle(node).position), "fixed");
      };
      const assertContentToggle = async () => {
        assert.equal(await sidebar.locator("[data-docs-sidebar-toggle]").count(), 1);
        assert.equal(await page.locator(".docs-topbar [data-docs-sidebar-toggle]").count(), 0);
        assert.equal(await menu.evaluate((node) => getComputedStyle(node).position), "static");
        const filterBounds = await sidebar
          .getByRole("searchbox", { name: "Filter pages" })
          .boundingBox();
        const buttonBounds = await menu.boundingBox();
        assert.ok(
          buttonBounds.x + buttonBounds.width <= filterBounds.x,
          "The collapse button sits to the left of the sidebar filter",
        );
        assert.ok(Math.abs(filterBounds.y - buttonBounds.y) < 1);
        assert.equal(
          buttonBounds.height,
          filterBounds.height,
          "The filter and collapse button have matching heights",
        );
      };
      const assertSeparateOutline = async () => {
        const bounds = await page.evaluate(() => ({
          main: document.querySelector(".docs-main").getBoundingClientRect().toJSON(),
          outline: document.querySelector(".docs-outline-rail").getBoundingClientRect().toJSON(),
          overflow: document.documentElement.scrollWidth > innerWidth,
        }));
        assert.ok(bounds.main.right <= bounds.outline.left);
        assert.equal(bounds.overflow, false);
      };
      const capture = async (name) => {
        if (!process.env.WM_BROWSER_ARTIFACT_DIR) return;
        await mkdir(process.env.WM_BROWSER_ARTIFACT_DIR, { recursive: true });
        await page.locator(".docs-version-details").evaluate((node) => (node.open = false));
        await page.screenshot({
          path: join(process.env.WM_BROWSER_ARTIFACT_DIR, `${name}.png`),
          animations: "disabled",
        });
      };
      assert.equal(await menu.getAttribute("aria-expanded"), "true");
      await assertContentToggle();
      await capture("left-gutter-desktop-expanded");
      const expandedWidth = await width();
      await menu.click();
      assert.equal(await sidebar.isVisible(), false);
      assert.equal(await sidebar.evaluate((node) => node.inert), true);
      assert.equal(await menu.getAttribute("aria-expanded"), "false");
      assert.ok((await width()) > expandedWidth);
      await assertGutterToggle();
      await assertSeparateOutline();
      await capture("left-sidebar-desktop-collapsed");
      await page.keyboard.press("Enter");
      assert.equal(await sidebar.isVisible(), true);
      assert.equal(await width(), expandedWidth);
      await assertContentToggle();
      assert.equal(await menu.evaluate((node) => node === document.activeElement), true);

      await page.setViewportSize({ width: 1100, height: 900 });
      await page.locator(".docs-outline-label").hover();
      const pin = page.getByRole("button", { name: "Pin page outline", exact: true });
      await pin.click();
      const dockedWidth = await width();
      await menu.click();
      assert.ok((await width()) > dockedWidth);
      assert.equal(await pin.getAttribute("aria-pressed"), "true");
      await assertSeparateOutline();
      await capture("left-sidebar-collapsed-outline-docked");
      await pin.click();
      await page.setViewportSize({ width: 390, height: 844 });
      assert.equal(await menu.getAttribute("aria-expanded"), "false");
      await menu.click();
      assert.equal(await sidebar.evaluate((node) => node.inert), false);
      await page.waitForFunction(
        () => document.querySelector(".docs-sidebar").getBoundingClientRect().left >= 0,
      );
      await assertContentToggle();
      await capture("left-sidebar-mobile-open");
      await sidebar.getByRole("searchbox", { name: "Filter pages" }).focus();
      await page.keyboard.press("Escape");
      assert.equal(await sidebar.evaluate((node) => node.inert), true);
      assert.equal(await menu.evaluate((node) => node === document.activeElement), true);
      await page.setViewportSize({ width: 1100, height: 900 });
      assert.equal(
        await menu.getAttribute("aria-expanded"),
        "false",
        "Desktop collapse survives a mobile visit",
      );
      await menu.click();
      await page.locator(".docs-outline-label").hover();
      await page.keyboard.press("Escape");
      assert.equal(
        await menu.getAttribute("aria-expanded"),
        "true",
        "Outline dismissal does not collapse the left sidebar",
      );
      assert.deepEqual(failures, []);
      await context.close();

      const noJS = await browser.newContext({ javaScriptEnabled: false });
      const staticPage = await noJS.newPage();
      await staticPage.goto(url);
      assert.equal(await staticPage.locator(".docs-sidebar").isVisible(), true);
      assert.equal(await staticPage.locator("[data-docs-sidebar-toggle]").isVisible(), false);
      await noJS.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "showcase breadcrumbs wrap and support parent navigation with or without JavaScript",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      for (const [width, colorScheme, javaScriptEnabled] of [
        [1440, "light", true],
        [390, "dark", true],
        [390, "light", false],
      ]) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          colorScheme,
          javaScriptEnabled,
        });
        await context.route(externalRequests, (route) =>
          route.fulfill({ body: "", contentType: "text/plain" }),
        );
        await context.route("**/releases/index.json", (route) =>
          route.fulfill({ json: { schemaVersion: 1, snapshots: [] } }),
        );
        const page = await context.newPage();
        const assertAnchorAtTop = async (id, step) => {
          try {
            await page.waitForFunction(
              ({ id, javaScriptEnabled }) => {
                const target = document.getElementById(id);
                const header = document.querySelector(".docs-topbar");
                const gap =
                  target.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
                const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
                return javaScriptEnabled
                  ? gap >= 12 && (gap <= 20 || atEnd)
                  : gap >= 0 && (gap <= 64 || atEnd);
              },
              { id, javaScriptEnabled },
            );
          } catch (error) {
            // Report the final geometry so an intermittent CI misalignment can be diagnosed from the log alone.
            const state = await page
              .evaluate((id) => {
                const target = document.getElementById(id)?.getBoundingClientRect();
                const header = document.querySelector(".docs-topbar")?.getBoundingClientRect();
                return {
                  url: location.href,
                  scrollY,
                  innerHeight,
                  scrollHeight: document.documentElement.scrollHeight,
                  targetTop: target?.top,
                  headerBottom: header?.bottom,
                  headerHeight: header?.height,
                  gap: target && header ? target.top - header.bottom : undefined,
                  topbarHeightVariable:
                    document.documentElement.style.getPropertyValue("--docs-topbar-height"),
                };
              }, id)
              .catch((stateError) => ({ stateError: stateError.message }));
            assert.fail(
              `#${id} was not aligned ${step} at ${width}px ${colorScheme} with JavaScript ` +
                `${javaScriptEnabled ? "enabled" : "disabled"}: ${JSON.stringify(state)}\n${error.message}`,
            );
          }
        };
        await page.goto(`${base}layout-topnav.html`);
        assert.equal(
          await page.evaluate(() => document.fonts.size),
          0,
          "External font stylesheets stay stubbed, so fragment and reload positions don't depend on font download timing",
        );
        const trail = page.getByRole("navigation", { name: "Breadcrumb", exact: true });
        await trail.scrollIntoViewIfNeeded();
        assert.deepEqual(await trail.locator("li").allTextContents(), [
          "Docs",
          "Components",
          "Layout",
          "Top Nav",
        ]);
        assert.equal(await trail.evaluate((node) => node.scrollWidth <= node.clientWidth), true);
        assert.equal(
          await trail.locator("ol").evaluate((node) => node.scrollWidth <= node.clientWidth),
          true,
        );
        const trailBounds = await trail.boundingBox();
        assert.ok(
          trailBounds.x >= 0 && trailBounds.x + trailBounds.width <= width,
          "Breadcrumbs fit the viewport",
        );
        for (const icon of await trail.locator(".docs-breadcrumb-icon").all()) {
          const bounds = await icon.boundingBox();
          assert.equal(bounds?.width, 16);
          assert.equal(bounds?.height, 16);
        }
        if (javaScriptEnabled) {
          await page.locator(".page-title").click();
          const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
          if (artifacts) {
            await mkdir(artifacts, { recursive: true });
            await page.screenshot({
              path: join(artifacts, `breadcrumbs-${width}.png`),
              animations: "disabled",
            });
          }
        }
        await trail.getByRole("link", { name: "Docs", exact: true }).focus();
        await page.keyboard.press("Tab");
        assert.equal(await page.locator(":focus").textContent(), "Components");
        await page.keyboard.press("Tab");
        assert.equal(await page.locator(":focus").textContent(), "Layout");
        await page.keyboard.press("Enter");
        await page.waitForURL(`${base}layout.html`);
        assert.deepEqual(
          await page
            .getByRole("navigation", { name: "Breadcrumb", exact: true })
            .locator("li")
            .allTextContents(),
          ["Docs", "Components", "Layout"],
        );
        await page
          .getByRole("navigation", { name: "Breadcrumb", exact: true })
          .getByRole("link", { name: "Components" })
          .click();
        await page.waitForURL(`${base}docs.html#components`);
        assert.equal(await page.locator("#components").count(), 1);
        assert.equal(await page.locator(".docs-breadcrumbs").count(), 0);
        await assertAnchorAtTop("components", "after parent breadcrumb navigation");
        await page.goto(`${base}buttons.html`);
        if (!javaScriptEnabled) {
          await page.locator(".docs-outline-label").focus();
          await page.keyboard.press("Enter");
          assert.equal(await page.locator(".docs-outline-links").isVisible(), false);
        }
        if (javaScriptEnabled) {
          await page.addInitScript(() =>
            window.addEventListener(
              "load",
              () => {
                document.querySelector(".docs-topbar").style.paddingTop = "40px";
              },
              { once: true },
            ),
          );
        }
        await page
          .getByRole("navigation", { name: "Breadcrumb", exact: true })
          .getByRole("link", { name: "Components", exact: true })
          .click();
        await page.waitForURL(`${base}docs.html#components`);
        await assertAnchorAtTop("components", "after cross-page breadcrumb navigation");
        await page.reload();
        await assertAnchorAtTop("components", "after reload");
        await page.evaluate(() => {
          window.location.hash = "foundations";
        });
        await assertAnchorAtTop("foundations", "after a same-page hash change");
        if (javaScriptEnabled) {
          await page.evaluate(() => {
            document.querySelector(".docs-topbar").style.paddingBottom = "24px";
          });
          await assertAnchorAtTop("foundations", "after the header grew");
          await page.evaluate(() => {
            scrollTo({ top: 0, behavior: "instant" });
            document.querySelector(".docs-topbar").style.paddingBottom = "48px";
          });
          await page.waitForFunction(() => {
            const topbar = document.querySelector(".docs-topbar");
            return (
              Math.abs(
                parseFloat(
                  document.documentElement.style.getPropertyValue("--docs-topbar-height"),
                ) - topbar.getBoundingClientRect().height,
              ) < 1
            );
          });
          assert.equal(
            await page.evaluate(() => scrollY),
            0,
            "Header resizing does not drag the reader back to an old fragment",
          );
        }
        await context.close();
      }
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "classic showcase follows system appearance until explicitly overridden",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext({ colorScheme: "dark" });
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const page = await context.newPage();
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      const appearance = async (value) => {
        await page.waitForFunction(
          (theme) => document.documentElement.dataset.theme === theme,
          value,
        );
        assert.equal(await page.locator("html").evaluate((node) => node.style.colorScheme), value);
      };
      await page.goto(base);
      await appearance("dark");
      assert.equal(await page.evaluate(() => localStorage.getItem("wm-showcase-theme")), null);
      await page.emulateMedia({ colorScheme: "light" });
      await appearance("light");
      await page.emulateMedia({ colorScheme: "dark" });
      await appearance("dark");
      const themeButton = page.getByRole("button", { name: /^Appearance: / });
      const choose = async (label) => {
        await themeButton.click();
        const option = page.getByRole("menuitemradio", { name: label, exact: true });
        const icon = await option.locator("svg").innerHTML();
        await option.click();
        assert.equal(await themeButton.locator("svg").first().innerHTML(), icon);
        assert.equal(
          await page
            .locator(
              ".docs-theme-chooser:has([data-theme-select]) .docs-theme-menu [aria-checked=true]",
            )
            .textContent(),
          label,
        );
      };
      assert.equal(await themeButton.getAttribute("aria-label"), "Appearance: Auto");
      assert.equal(await themeButton.locator('svg[aria-hidden="true"]').count(), 2);
      await choose("Light");
      await appearance("light");
      assert.equal(await page.evaluate(() => localStorage.getItem("wm-showcase-theme")), "light");
      await page.emulateMedia({ colorScheme: "light" });
      await page.emulateMedia({ colorScheme: "dark" });
      await appearance("light");
      await page.goto(`${base}forms.html`);
      await appearance("light");
      assert.equal(await themeButton.getAttribute("aria-label"), "Appearance: Light");
      await themeButton.focus();
      await page.keyboard.press("ArrowDown");
      const options = page.getByRole("menuitemradio");
      assert.deepEqual(await options.allTextContents(), ["Auto", "Light", "Dark"]);
      assert.equal(
        new Set(
          await options.locator("svg").evaluateAll((nodes) => nodes.map((node) => node.innerHTML)),
        ).size,
        3,
      );
      const autoIcon = await options.nth(0).locator("svg").innerHTML();
      await page.keyboard.press("Home");
      await page.keyboard.press("Enter");
      await appearance("dark");
      assert.equal(await themeButton.getAttribute("aria-label"), "Appearance: Auto");
      assert.equal(await themeButton.locator("svg").first().innerHTML(), autoIcon);
      assert.equal(await themeButton.evaluate((node) => node === document.activeElement), true);
      assert.equal(await page.evaluate(() => localStorage.getItem("wm-showcase-theme")), null);
      await page.emulateMedia({ colorScheme: "light" });
      await appearance("light");
      await page.emulateMedia({ colorScheme: "dark" });
      await appearance("dark");
      await page.reload();
      assert.equal(await themeButton.getAttribute("aria-label"), "Appearance: Auto");
      await themeButton.click();
      await page.keyboard.press("End");
      await page.keyboard.press("Escape");
      assert.equal(await themeButton.getAttribute("aria-expanded"), "false");
      assert.equal(await themeButton.evaluate((node) => node === document.activeElement), true);
      await themeButton.click();
      await page.keyboard.press("Tab");
      assert.equal(await themeButton.getAttribute("aria-expanded"), "false");
      await themeButton.click();
      await page.locator(".docs-main").click({ position: { x: 10, y: 10 } });
      assert.equal(await themeButton.getAttribute("aria-expanded"), "false");
      const other = await context.newPage();
      await other.goto(base);
      await other.evaluate(() => localStorage.setItem("wm-showcase-theme", "dark"));
      await appearance("dark");
      await other.evaluate(() => localStorage.removeItem("wm-showcase-theme"));
      await page.emulateMedia({ colorScheme: "light" });
      await appearance("light");
      for (const value of ["system", "invalid"]) {
        await page.evaluate((value) => localStorage.setItem("wm-showcase-theme", value), value);
        await page.reload();
        await appearance("light");
        await page.emulateMedia({ colorScheme: "dark" });
        await appearance("dark");
        await page.emulateMedia({ colorScheme: "light" });
      }
      await page.evaluate(() => localStorage.setItem("wm-showcase-theme", "dark"));
      await page.reload();
      await appearance("dark");
      await other.evaluate(() => localStorage.clear());
      await appearance("light");
      const warnings = [];
      page.on("console", (message) => {
        if (message.type() === "warning") warnings.push(message.text());
      });
      await page.addInitScript(() => {
        Storage.prototype.getItem = () => {
          throw new Error("Storage unavailable");
        };
        Storage.prototype.setItem = () => {
          throw new Error("Storage unavailable");
        };
      });
      await page.reload();
      await appearance("light");
      await choose("Dark");
      await appearance("dark");
      assert.ok(
        warnings.some((text) => text.includes("Showcase theme preference could not be read.")),
      );
      assert.ok(
        warnings.some((text) => text.includes("Showcase theme preference could not be saved.")),
      );
      assert.deepEqual(failures, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "site areas keep an interactive homepage and focused accessible navigation",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      await context.route("**/releases/index.json", (route) =>
        route.fulfill({ json: { schemaVersion: 1, snapshots: [] } }),
      );
      const page = await context.newPage();
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      const siteNav = page.getByRole("navigation", { name: "Site navigation", exact: true });
      await page.goto(base);
      const assertBrandMarks = async () => {
        for (const [selector, size] of [
          [".docs-topbar-brand-icon", 28],
          [".home-brand-mark", 96],
        ]) {
          const image = page.locator(selector);
          await image.evaluate((node) => node.decode());
          assert.ok((await image.getAttribute("src")).endsWith("/wintermuted-ui.svg"));
          assert.deepEqual(
            await image.evaluate((node) => ({
              width: node.getBoundingClientRect().width,
              height: node.getBoundingClientRect().height,
            })),
            { width: size, height: size },
          );
        }
      };
      await assertBrandMarks();
      const npmLink = page.getByRole("link", {
        name: "View @wintermuted/ui-theme on npm",
        exact: true,
      });
      assert.equal(await npmLink.isVisible(), true);
      assert.equal(
        await npmLink.getAttribute("href"),
        "https://www.npmjs.com/package/@wintermuted/ui-theme",
      );
      await npmLink.focus();
      assert.equal(await npmLink.evaluate((node) => node === document.activeElement), true);
      assert.equal(await page.locator(".docs-sidebar, .docs-outline-rail").count(), 0);
      assert.equal(
        await page.getByRole("heading", { name: "Your interface. Less overhead." }).isVisible(),
        true,
      );
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) {
        await mkdir(artifacts, { recursive: true });
        await page.screenshot({
          path: join(artifacts, "homepage-desktop-light.png"),
          fullPage: true,
          animations: "disabled",
        });
      }
      await page.getByRole("tab", { name: "Controls", exact: true }).click();
      await page.getByLabel("Workspace name", { exact: true }).fill("A quieter workspace");
      await page.getByRole("button", { name: "Appearance: Auto", exact: true }).click();
      await page.getByRole("menuitemradio", { name: "Dark", exact: true }).click();
      assert.equal(
        await page.getByRole("button", { name: "Appearance: Dark", exact: true }).isVisible(),
        true,
      );
      assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
      assert.equal(
        await page.getByLabel("Workspace name", { exact: true }).inputValue(),
        "A quieter workspace",
      );
      await page.setViewportSize({ width: 320, height: 800 });
      await assertBrandMarks();
      assert.equal(await npmLink.isVisible(), true);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
      const headerRows = await page.locator(".docs-topbar-inner").evaluate((node) => ({
        brandBottom: node.querySelector(".docs-topbar-brand").getBoundingClientRect().bottom,
        actionsBottom: node.querySelector(".docs-topbar-actions").getBoundingClientRect().bottom,
        navigationTop: node.querySelector(".docs-site-nav").getBoundingClientRect().top,
        titleDisplay: getComputedStyle(node.querySelector(".docs-topbar-page-title")).display,
      }));
      assert.ok(
        headerRows.navigationTop >= Math.max(headerRows.brandBottom, headerRows.actionsBottom),
        JSON.stringify(headerRows),
      );
      for (const name of ["Docs", "Examples", "Blog", "About"]) {
        assert.equal(await siteNav.getByRole("link", { name, exact: true }).isVisible(), true);
      }
      if (artifacts)
        await page.screenshot({
          path: join(artifacts, "homepage-mobile-dark.png"),
          fullPage: true,
          animations: "disabled",
        });
      await siteNav.getByRole("link", { name: "Docs", exact: true }).click();
      await page.waitForURL(`${base}docs.html`);
      assert.equal(await siteNav.locator("[aria-current]").textContent(), "Docs");
      await page.getByRole("button", { name: "Toggle page navigation" }).click();
      await page.waitForFunction(() => {
        const sidebar = document.querySelector(".docs-sidebar").getBoundingClientRect();
        const header = document.querySelector(".docs-topbar-global").getBoundingClientRect();
        return sidebar.left >= 0 && sidebar.top >= header.bottom - 1;
      });
      await page.keyboard.press("Escape");
      await siteNav.getByRole("link", { name: "Examples", exact: true }).click();
      await page.waitForURL(`${base}examples.html`);
      assert.equal(await siteNav.locator("[aria-current]").textContent(), "Examples");
      assert.deepEqual(await page.locator(".docs-sidebar [data-page]").allTextContents(), [
        "Overview",
        "Project Gallery",
        "Composition Recipes",
        "Web page / App Templates",
        "Page Shell and Landing Page",
        "Page and App Template Source",
      ]);
      await page
        .locator(".docs-main")
        .getByRole("link", { name: "Project gallery", exact: true })
        .click();
      await page.waitForURL(`${base}projects.html`);
      assert.equal(await page.locator(".docs-main article.component-card").count(), 5);
      assert.equal(await siteNav.locator("[aria-current]").textContent(), "Examples");
      await siteNav.getByRole("link", { name: "Blog", exact: true }).click();
      await page.waitForURL(`${base}blog.html`);
      assert.equal(await page.getByRole("heading", { name: "No articles yet" }).isVisible(), true);
      assert.deepEqual(await page.locator(".docs-sidebar [data-page]").allTextContents(), [
        "All articles",
      ]);
      assert.equal(await siteNav.locator("[aria-current]").textContent(), "Blog");
      await siteNav.getByRole("link", { name: "About", exact: true }).click();
      await page.waitForURL(`${base}about.html`);
      assert.equal(await siteNav.locator("[aria-current]").textContent(), "About");
      assert.deepEqual(await page.locator(".docs-sidebar [data-page]").allTextContents(), [
        "About",
        "Architecture",
      ]);
      for (const name of ["The library", "Design philosophy", "Architecture"]) {
        assert.equal(await page.getByRole("heading", { name, exact: true }).isVisible(), true);
      }
      assert.equal(await page.locator(".docs-breadcrumbs").count(), 0);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
      if (artifacts)
        await page.screenshot({
          path: join(artifacts, "about-mobile-dark.png"),
          fullPage: true,
          animations: "disabled",
        });
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.emulateMedia({ colorScheme: "light" });
      await page.getByRole("button", { name: "Appearance: Dark", exact: true }).click();
      await page.getByRole("menuitemradio", { name: "Auto", exact: true }).click();
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
      for (const name of ["The library", "Design philosophy", "Architecture", "Start building"]) {
        assert.equal(
          await page
            .getByRole("navigation", { name: "On this page", exact: true })
            .getByRole("link", { name, exact: true })
            .isVisible(),
          true,
        );
      }
      if (artifacts)
        await page.screenshot({
          path: join(artifacts, "about-desktop-light.png"),
          fullPage: true,
          animations: "disabled",
        });
      await page
        .locator(".docs-main")
        .getByRole("link", { name: "library architecture", exact: true })
        .click();
      await page.waitForURL(`${base}architecture.html`);
      assert.equal(await siteNav.locator("[aria-current]").textContent(), "About");
      assert.deepEqual(await page.locator(".docs-breadcrumbs li").allTextContents(), [
        "About",
        "Architecture",
      ]);
      assert.equal(await page.locator(".mermaid").count(), 2);
      assert.equal(
        await page.getByRole("heading", { name: "Theme initialization", exact: true }).isVisible(),
        true,
      );
      await page.getByRole("link", { name: "Wintermuted UI", exact: true }).click();
      await page.waitForURL(`${base}index.html`);
      assert.equal(await page.locator(".docs-sidebar").count(), 0);
      assert.deepEqual(failures, []);
      const plain = await browser.newContext({ javaScriptEnabled: false });
      await plain.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const staticPage = await plain.newPage();
      await staticPage.goto(`${base}examples.html`);
      assert.equal(
        await staticPage.locator(".docs-sidebar [aria-current=page]").textContent(),
        "Overview",
      );
      assert.equal(await staticPage.locator(".docs-nav-filter").isVisible(), false);
      await staticPage.goto(`${base}about.html`);
      assert.equal(
        await staticPage.getByRole("heading", { name: "About Wintermuted UI" }).isVisible(),
        true,
      );
      assert.equal(
        await staticPage
          .getByRole("navigation", { name: "Site navigation", exact: true })
          .locator("[aria-current]")
          .textContent(),
        "About",
      );
      await staticPage.goto(`${base}architecture.html`);
      assert.equal(await staticPage.locator(".mermaid").count(), 2);
      assert.match(
        await staticPage.locator(".docs-main").textContent(),
        /flowchart TB.*sequenceDiagram/s,
      );
      await plain.close();
      const fallback = await browser.newContext({ colorScheme: "dark" });
      await fallback.addInitScript(() => {
        delete HTMLElement.prototype.showPopover;
      });
      await fallback.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const fallbackPage = await fallback.newPage();
      const fallbackErrors = [];
      fallbackPage.on("pageerror", (error) => fallbackErrors.push(error.message));
      await fallbackPage.goto(`${base}index.html`);
      const nativeTheme = fallbackPage.getByRole("combobox", { name: "Appearance", exact: true });
      assert.equal(await nativeTheme.isVisible(), true);
      assert.equal(await nativeTheme.isEnabled(), true);
      assert.equal(await fallbackPage.locator(".docs-theme-trigger, .docs-theme-menu").count(), 0);
      const nativePalette = fallbackPage.getByRole("combobox", { name: "Theme", exact: true });
      assert.equal(await nativePalette.isVisible(), true);
      await nativePalette.selectOption("press");
      await fallbackPage.reload();
      assert.equal(await nativePalette.inputValue(), "press");
      assert.equal(await fallbackPage.locator("html").getAttribute("data-theme"), "dark");
      await nativeTheme.selectOption("light");
      assert.equal(await nativeTheme.inputValue(), "light");
      assert.equal(await fallbackPage.locator("html").getAttribute("data-theme"), "light");
      assert.equal(
        await fallbackPage.evaluate(() => localStorage.getItem("wm-showcase-theme")),
        "light",
      );
      await fallbackPage.reload();
      assert.equal(await nativeTheme.inputValue(), "light");
      await nativeTheme.selectOption("system");
      assert.equal(await nativeTheme.inputValue(), "system");
      assert.equal(
        await fallbackPage.evaluate(() => localStorage.getItem("wm-showcase-theme")),
        null,
      );
      assert.equal(await fallbackPage.locator("html").getAttribute("data-theme"), "dark");
      await fallbackPage.emulateMedia({ colorScheme: "light" });
      await fallbackPage.waitForFunction(() => document.documentElement.dataset.theme === "light");
      assert.deepEqual(fallbackErrors, []);
      await fallback.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "docs sidebar filters, restores disclosures and reveals the current page without scrolling content",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext({ viewport: { width: 1280, height: 600 } });
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const page = await context.newPage();
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      const sidebar = page.locator(".docs-sidebar");
      const filter = page.getByRole("searchbox", { name: "Filter pages", exact: true });
      const sections = sidebar.locator(".docs-nav-section");
      const state = () =>
        sidebar.locator("details").evaluateAll((nodes) => nodes.map((node) => node.open));
      const visiblePages = () => sidebar.locator("a:visible").allTextContents();
      const currentVisible = async () => {
        await page.waitForFunction(() => {
          const sidebar = document.querySelector(".docs-sidebar");
          const current = sidebar.querySelector('[aria-current="page"]').getBoundingClientRect();
          const bounds = sidebar.getBoundingClientRect();
          const filter = sidebar.querySelector(".docs-nav-filter").getBoundingClientRect();
          return (
            current.top >= filter.bottom - 1 &&
            current.bottom <= Math.min(bounds.bottom, innerHeight) + 1
          );
        });
      };
      await page.goto(`${base}docs.html`);
      await filter.waitFor();
      const icons = sections.locator(":scope > summary > .docs-nav-section-icon");
      const checkIcons = async () => {
        const sizes = await icons.evaluateAll((nodes) =>
          nodes.map((node) => {
            const bounds = node.getBoundingClientRect();
            return [bounds.width, bounds.height, getComputedStyle(node).transform];
          }),
        );
        assert.equal(sizes.length, 6);
        assert.ok(
          sizes.every(
            ([width, height, transform]) => width === 16 && height === 16 && transform === "none",
          ),
        );
      };
      await checkIcons();
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) {
        await mkdir(artifacts, { recursive: true });
        await page.screenshot({
          path: join(artifacts, "sidebar-icons-desktop.png"),
          animations: "disabled",
        });
      }
      assert.deepEqual(await sections.evaluateAll((nodes) => nodes.map((node) => node.open)), [
        true,
        false,
        false,
        false,
        false,
        false,
      ]);
      assert.deepEqual(await sections.first().locator("a").allTextContents(), [
        "Overview",
        "Installation",
        "Usage",
        "Supported Platforms",
        "Search documentation",
      ]);
      await sections.first().getByRole("link", { name: "Usage", exact: true }).click();
      await page.waitForURL(`${base}usage.html`);
      await page.getByRole("heading", { name: "Usage", exact: true }).waitFor();
      await page.goto(`${base}docs.html`);
      const componentSection = sections.filter({
        has: page.getByText("Components", { exact: true }),
      });
      const inputSection = componentSection.locator(":scope > summary");
      await inputSection.focus();
      await page.keyboard.press("Enter");
      assert.equal(await componentSection.evaluate((node) => node.open), true);
      await checkIcons();
      await inputSection.focus();
      await page.keyboard.press("Space");
      assert.equal(await componentSection.evaluate((node) => node.open), false);
      const original = await state();
      await filter.fill("  lAyOuT   top ");
      assert.deepEqual(await visiblePages(), ["Top Nav"]);
      assert.equal(
        await sidebar
          .locator(".docs-nav-disclosure")
          .filter({
            has: page.locator('[data-page="layout-topnav.html"]'),
          })
          .evaluate((node) => node.open),
        true,
      );
      assert.equal(await sidebar.getByRole("status").textContent(), "1 matching page.");
      await filter.fill("visual data");
      assert.deepEqual(await visiblePages(), [
        "Code Block",
        "Mermaid",
        "Data Display Overview",
        "Ranked Bar List",
        "Sample Data Showcase",
        "Tables",
        "Charts",
        "Gallery",
      ]);
      await filter.fill("storybook");
      assert.deepEqual(await visiblePages(), ["Storybook"]);
      await filter.fill("unfindable page");
      assert.deepEqual(await visiblePages(), []);
      assert.match(await sidebar.getByRole("status").textContent(), /No matching pages/);
      await filter.fill("");
      assert.deepEqual(await state(), original);
      assert.equal(await filter.evaluate((node) => node === document.activeElement), true);

      for (const file of ["layout-topnav.html", "toast.html", "icons.html"]) {
        await page.goto(`${base}${file}`);
        await filter.waitFor();
        await currentVisible();
        assert.equal(await page.evaluate(() => scrollY), 0);
      }
      await page.setViewportSize({ width: 390, height: 600 });
      await page.reload();
      await page.getByRole("button", { name: "Toggle page navigation" }).click();
      await currentVisible();
      assert.equal(await page.evaluate(() => scrollY), 0);
      await page.emulateMedia({ colorScheme: "dark" });
      await checkIcons();
      if (artifacts)
        await page.screenshot({
          path: join(artifacts, "sidebar-icons-mobile.png"),
          animations: "disabled",
        });
      await filter.fill("color picker");
      assert.deepEqual(await visiblePages(), ["Color Picker"]);
      await filter.fill("");
      await page.keyboard.press("Escape");
      assert.equal(
        await page.locator("body").evaluate((node) => node.classList.contains("docs-sidebar-open")),
        false,
      );
      assert.deepEqual(failures, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "mobile docs navigation scrolls by touch without scrolling the page behind it",
  { timeout: 90000 },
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
        viewport: { width: 390, height: 664 },
        isMobile: true,
        hasTouch: true,
      });
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const page = await context.newPage();
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      const cdp = await context.newCDPSession(page);
      const swipeUp = async (x, distance) => {
        for (let moved = 0; moved < distance; moved += 250) {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ x, y: 500 }],
          });
          for (let step = 1; step <= 10; step++) {
            await cdp.send("Input.dispatchTouchEvent", {
              type: "touchMove",
              touchPoints: [{ x, y: 500 - step * 25 }],
            });
          }
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        }
        await page.waitForTimeout(300);
      };
      const sidebar = page.locator(".docs-sidebar");
      const pageScroll = () => page.evaluate(() => scrollY);
      const sidebarScroll = () =>
        sidebar.evaluate((node) => [node.scrollTop, node.scrollHeight - node.clientHeight]);
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/showcase/docs.html`);
      await sidebar.locator("details").first().waitFor();
      await sidebar.locator("details").evaluateAll((nodes) =>
        nodes.forEach((node) => {
          node.open = true;
        }),
      );
      await page.getByRole("button", { name: "Toggle page navigation", exact: true }).tap();
      await page.waitForFunction(
        () => document.querySelector(".docs-sidebar").getBoundingClientRect().left >= 0,
      );

      await swipeUp(120, 500);
      const [top, max] = await sidebarScroll();
      assert.ok(max > 0 && top > 0, "A swipe scrolls the open navigation");
      await swipeUp(120, max + 1000);
      assert.deepEqual(
        await sidebarScroll(),
        [max, max],
        "The navigation scrolls to its last link",
      );
      assert.equal(
        await pageScroll(),
        0,
        "Scrolling the navigation never scrolls the page behind it",
      );
      await swipeUp(375, 500);
      assert.equal(
        await pageScroll(),
        0,
        "A swipe on the backdrop does not scroll the page behind the drawer",
      );

      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.body.classList.contains("docs-sidebar-open"));
      await swipeUp(200, 500);
      assert.ok((await pageScroll()) > 0, "Closing the drawer releases the page scroll lock");
      assert.deepEqual(failures, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "sidebar child text aligns with section headings at each nesting level",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext();
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      await context.route("**/releases/index.json", (route) =>
        route.fulfill({ json: { schemaVersion: 1, snapshots: [] } }),
      );
      const page = await context.newPage();
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 800 });
        await page.emulateMedia({ colorScheme: width === 1280 ? "light" : "dark" });
        for (const file of ["layout-topnav.html", "recipes.html", "blog.html"]) {
          await page.goto(`${base}${file}`);
          if (width === 390)
            await page.getByRole("button", { name: "Toggle page navigation" }).click();
          await page.locator(".docs-sidebar details").evaluateAll((nodes) =>
            nodes.forEach((node) => {
              node.open = true;
            }),
          );
          for (const fontSize of ["16px", "20px"]) {
            await page.locator("html").evaluate((node, size) => {
              node.style.fontSize = size;
            }, fontSize);
            const headings = await page.locator(".docs-nav-section-title").evaluateAll((nodes) =>
              nodes.map((node) => {
                const range = document.createRange();
                range.selectNodeContents(node);
                return {
                  label: node.textContent,
                  alignment: getComputedStyle(node).textAlign,
                  offset: Math.abs(
                    range.getBoundingClientRect().left - node.getBoundingClientRect().left,
                  ),
                };
              }),
            );
            assert.ok(
              headings.every((item) => item.alignment === "start" && item.offset < 1),
              `${file}, ${width}px, ${fontSize}: ${JSON.stringify(headings)}`,
            );
            const alignments = await page.locator(".docs-sidebar details").evaluateAll((nodes) =>
              nodes.flatMap((node) => {
                const title = node.querySelector(":scope > summary > .docs-nav-section-title");
                const left = title.getBoundingClientRect().left;
                return [
                  ...node.querySelectorAll(
                    ":scope > div > a, :scope > div > details > summary > .docs-nav-section-icon",
                  ),
                ].map((child) => {
                  const range = document.createRange();
                  range.selectNodeContents(child);
                  const childLeft = child.matches("a")
                    ? range.getBoundingClientRect().left
                    : child.getBoundingClientRect().left;
                  return {
                    heading: title.textContent,
                    child: child.textContent,
                    offset: Math.abs(left - childLeft),
                  };
                });
              }),
            );
            assert.ok(alignments.length > 0, file);
            assert.ok(
              alignments.every((item) => item.offset < 1),
              `${file}, ${width}px, ${fontSize}: ${JSON.stringify(alignments)}`,
            );
          }
          await page.locator("html").evaluate((node) => {
            node.style.fontSize = "";
          });
          if (file === "layout-topnav.html" && process.env.WM_BROWSER_ARTIFACT_DIR) {
            await mkdir(process.env.WM_BROWSER_ARTIFACT_DIR, { recursive: true });
            await page.locator(".docs-nav-filter input").fill("layout");
            await page.screenshot({
              path: join(process.env.WM_BROWSER_ARTIFACT_DIR, `sidebar-alignment-${width}.png`),
              animations: "disabled",
            });
          }
        }
      }
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "nested side navigation is opt-in, directional, keyboard-safe and modular",
  { timeout: 90000 },
  async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await page.setContent(
        `<style>${tokens}</style><style id="component">${css.split("/* Opt-in nested")[0]}</style>${markup}`,
      );
      const readDefault = () =>
        page.locator(".wm-side-nav a").evaluateAll((links) =>
          links.map((link) => {
            const style = getComputedStyle(link);
            return Object.fromEntries(
              [
                "display",
                "padding",
                "fontSize",
                "fontWeight",
                "textTransform",
                "letterSpacing",
                "color",
                "backgroundColor",
                "borderInlineStart",
                "borderInlineEnd",
                "borderRadius",
              ].map((key) => [key, style[key]]),
            );
          }),
        );
      const original = await readDefault();
      await page.locator("#component").evaluate((node, source) => {
        node.textContent = source;
      }, css);
      assert.deepEqual(
        await readDefault(),
        original,
        "Existing flat/unopted descendant styles stay unchanged",
      );
      const root = page.locator(".wm-side-nav");
      await root.evaluate((node) => node.classList.add("wm-side-nav-nested"));
      const parent = page.locator("a[aria-expanded]");
      const sublist = page.locator("#roles");
      const current = page.locator("[aria-current]");
      const state = (locator) =>
        locator.evaluate((node) => {
          const style = getComputedStyle(node);
          return {
            start: style.borderInlineStartWidth,
            end: style.borderInlineEndWidth,
            startColor: style.borderInlineStartColor,
            endColor: style.borderInlineEndColor,
            color: style.color,
            transform: getComputedStyle(node, "::after").transform,
          };
        });

      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((node, value) => {
          node.dataset.theme = value;
        }, theme);
        for (const direction of ["ltr", "rtl"]) {
          await root.evaluate((node, value) => {
            node.dir = value;
          }, direction);
          for (const end of [false, true]) {
            await root.evaluate(
              (node, value) => node.classList.toggle("wm-side-nav-end", value),
              end,
            );
            await page.emulateMedia({ reducedMotion: "reduce" });
            assert.equal(await sublist.isVisible(), true);
            const expanded = (await state(parent)).transform;
            const active = await state(current);
            assert.equal(active[end ? "end" : "start"], "2px");
            assert.equal(active[end ? "endColor" : "startColor"], active.color);
            assert.equal(active[end ? "start" : "end"], "0px");
            await current.hover();
            assert.equal(
              (await state(current))[end ? "endColor" : "startColor"],
              active.color,
              "Hover preserves the current indicator at either edge",
            );
            const earlier = page.locator('a[href="#earlier"]');
            await earlier.hover();
            assert.equal(
              await earlier.evaluate((node) => getComputedStyle(node).color),
              active.color,
            );
            await page.mouse.move(0, 0);
            const geometry = await sublist.evaluate((node) => {
              const style = getComputedStyle(node),
                connector = getComputedStyle(node, "::before");
              return {
                start: style.paddingInlineStart,
                end: style.paddingInlineEnd,
                lineStart: connector.insetInlineStart,
                lineEnd: connector.insetInlineEnd,
              };
            });
            assert.equal(geometry[end ? "start" : "end"], "0px");
            assert.equal(geometry[end ? "end" : "start"], "14.4px");
            assert.ok(parseFloat(geometry[end ? "lineStart" : "lineEnd"]) > 5.12);
            assert.equal(geometry[end ? "lineEnd" : "lineStart"], "5.12px");
            await parent.evaluate((node) => node.setAttribute("aria-expanded", "false"));
            assert.equal(await sublist.isVisible(), false);
            assert.notEqual(
              (await state(parent)).transform,
              expanded,
              "Chevron follows the same state as visibility",
            );
            await parent.focus();
            await page.keyboard.press("Tab");
            assert.equal(
              await page.evaluate(() => document.activeElement.getAttribute("href")),
              "#projects",
            );
            await parent.evaluate((node) => node.setAttribute("aria-expanded", "true"));
            await parent.focus();
            await page.keyboard.press("Tab");
            assert.equal(await current.evaluate((node) => node === document.activeElement), true);
            assert.equal(
              await current.evaluate((node) => getComputedStyle(node).outlineStyle),
              "solid",
            );
            assert.equal(
              await current.evaluate((node) => getComputedStyle(node).transitionDuration),
              "0s",
            );
            await sublist.evaluate((node) => {
              node.hidden = true;
            });
            assert.equal(
              await sublist.isVisible(),
              false,
              "Explicit hidden overrides expanded state",
            );
            await sublist.evaluate((node) => {
              node.hidden = false;
            });
          }
        }
      }

      await page.emulateMedia({ forcedColors: "active" });
      const highlight = await page.evaluate(() => {
        const node = document.createElement("span");
        node.style.color = "Highlight";
        document.body.append(node);
        const color = getComputedStyle(node).color;
        node.remove();
        return color;
      });
      assert.equal((await state(current)).endColor, highlight);
      await root.evaluate((node) => node.classList.remove("wm-side-nav-end"));
      assert.equal((await state(current)).startColor, highlight);
      assert.equal(
        await current.evaluate((node) => getComputedStyle(node).textDecorationLine),
        "underline",
      );
      await page.emulateMedia({ forcedColors: "none" });
      await root.evaluate((node) => node.classList.remove("wm-side-nav-nested"));
      await root.evaluate((node) => node.classList.add("wm-side-nav-end"));
      assert.equal(
        (await state(page.locator("a.active"))).endColor,
        (await state(page.locator("a.active"))).color,
        "End alignment is independently usable with flat navigation",
      );
    } finally {
      await browser.close();
    }
  },
);

test(
  "showcase nested navigation demonstrates activation, themes and narrow layouts",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();
      await page.route("https://api.github.com/**", (route) => route.fulfill({ json: [] }));
      await page.goto(
        `http://127.0.0.1:${server.httpServer.address().port}/showcase/navigation.html`,
      );
      const nav = page.getByRole("navigation", { name: "Nested inline-start example" });
      const parent = nav.getByRole("link", { name: /^experience$/i });
      await parent.focus();
      await page.keyboard.press("Enter");
      assert.equal(await parent.getAttribute("aria-expanded"), "false");
      assert.equal(await nav.locator(".wm-side-nav-sublist").isVisible(), false);
      await parent.focus();
      await page.keyboard.press("Enter");
      assert.equal(await parent.getAttribute("aria-expanded"), "true");
      assert.equal(await nav.locator(".wm-side-nav-sublist").isVisible(), true);
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((node, value) => {
          node.dataset.theme = value;
        }, theme);
        for (const width of [320, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          if (width <= 1000) {
            await page.waitForFunction(
              () => document.querySelector(".docs-sidebar").getBoundingClientRect().right <= 0,
            );
          }
          await nav.scrollIntoViewIfNeeded();
          for (const example of await page.locator("[data-nested-nav-demo]").all()) {
            assert.equal(
              await example.evaluate((node) => node.scrollWidth <= node.clientWidth),
              true,
              `${theme}/${width}: long links wrap within each navigation`,
            );
          }
          if (artifacts)
            await nav.locator("..").screenshot({
              path: join(artifacts, `nested-navigation-${theme}-${width}.png`),
              animations: "disabled",
            });
        }
      }
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
