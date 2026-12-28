import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

test(
  "compact page outlines support hover, explicit pinning, keyboard and touch without a React mount",
  { timeout: 90000 },
  async (t) => {
    const cacheDir = await mkdtemp(join(tmpdir(), "wm-compact-outline-vite-"));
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
      const url = `http://127.0.0.1:${server.httpServer.address().port}/showcase/installation.html`;
      const context = await browser.newContext({ viewport: { width: 1100, height: 844 } });
      await context.route(externalRequests, (route) => route.fulfill({ body: "" }));
      const page = await context.newPage();
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      await page.goto(url);
      const summary = page.locator(".docs-outline-label");
      const list = page.locator(".docs-outline-links");
      const pin = page.getByRole("button", { name: "Pin page outline", exact: true });
      const articleWidth = await page
        .locator(".docs-main")
        .evaluate((node) => node.getBoundingClientRect().width);
      assert.equal(await list.isVisible(), false);
      await summary.hover();
      await list.waitFor({ state: "visible" });
      await list.locator("a").first().hover();
      assert.equal(await list.isVisible(), true);
      await pin.click();
      assert.equal(await pin.getAttribute("aria-pressed"), "true");
      const docked = await page.evaluate(() => ({
        main: document.querySelector(".docs-main").getBoundingClientRect().toJSON(),
        rail: document.querySelector(".docs-outline-rail").getBoundingClientRect().toJSON(),
        position: getComputedStyle(document.querySelector(".docs-outline-rail")).position,
      }));
      assert.equal(
        docked.position,
        "sticky",
        "Pinning restores the real sidebar, not a fixed popover",
      );
      assert.ok(docked.main.width < articleWidth && docked.main.right <= docked.rail.left);
      const headerBounds = await summary.boundingBox();
      const pinBounds = await pin.boundingBox();
      assert.ok(
        Math.abs(headerBounds.y - pinBounds.y) < 1 &&
          Math.abs(headerBounds.y + headerBounds.height / 2 - pinBounds.y - pinBounds.height / 2) <
            1,
        "The pin is aligned with the docked header",
      );
      assert.ok(
        pinBounds.x >= headerBounds.x + headerBounds.width - pinBounds.width - 1,
        "The pin sits at the right edge of the header",
      );
      await page.mouse.move(0, 0);
      assert.equal(await list.isVisible(), true);
      await list.locator('a[href="#design-tokens"]').click();
      assert.equal(new URL(page.url()).hash, "#design-tokens");
      assert.equal(await list.isVisible(), true);
      await pin.click();
      await page.mouse.move(0, 0);
      await list.waitFor({ state: "hidden" });
      assert.equal(
        await page.locator(".docs-main").evaluate((node) => node.getBoundingClientRect().width),
        articleWidth,
      );
      await summary.focus();
      await page.keyboard.press("Enter");
      await pin.focus();
      await page.keyboard.press("Space");
      assert.equal(
        await pin.getAttribute("aria-pressed"),
        "true",
        "The keyboard can dock the sidebar",
      );
      const fonts = page.locator(".docs-footer-fonts");
      await fonts.locator("summary").click();
      await fonts.locator("input").first().focus();
      const scrollBeforeFontsEscape = await page.evaluate(() => scrollY);
      await page.keyboard.press("Escape");
      assert.equal(await fonts.getAttribute("open"), null);
      assert.equal(
        await fonts.locator("summary").evaluate((node) => node === document.activeElement),
        true,
      );
      assert.equal(await page.evaluate(() => scrollY), scrollBeforeFontsEscape);
      assert.equal(
        await pin.getAttribute("aria-pressed"),
        "true",
        "Fonts consumes Escape without unpinning the outline",
      );
      await page.keyboard.press("Escape");
      assert.equal(
        await page.locator(".docs-outline-pin").getAttribute("aria-pressed"),
        "false",
        "Closed Fonts leaves Escape available to the outline",
      );
      await summary.press("Enter");
      await pin.press("Space");
      await page.evaluate(() => {
        const dialog = document.createElement("dialog");
        dialog.id = "outline-dialog-fixture";
        dialog.innerHTML = '<button type="button">Dialog action</button>';
        document.body.append(dialog);
        dialog.showModal();
      });
      await page.keyboard.press("Escape");
      await page.locator("#outline-dialog-fixture").waitFor({ state: "hidden" });
      assert.equal(
        await pin.getAttribute("aria-pressed"),
        "true",
        "Native dialog cancellation retains the pinned outline",
      );
      await page.evaluate(() => {
        document.getElementById("outline-dialog-fixture").remove();
        const popover = document.createElement("div");
        popover.id = "outline-popover-fixture";
        popover.setAttribute("popover", "auto");
        popover.innerHTML = '<button type="button" autofocus>Popover action</button>';
        document.body.append(popover);
        popover.showPopover();
      });
      await page.keyboard.press("Escape");
      await page.locator("#outline-popover-fixture").waitFor({ state: "hidden" });
      assert.equal(
        await pin.getAttribute("aria-pressed"),
        "true",
        "Native popover dismissal retains the pinned outline",
      );
      await page.evaluate(() => document.getElementById("outline-popover-fixture").remove());
      await pin.focus();
      await page.keyboard.press("Space");
      assert.equal(await list.isVisible(), false);
      assert.equal(await summary.evaluate((node) => node === document.activeElement), true);
      await summary.hover();
      await list.waitFor({ state: "visible" });
      await page.keyboard.press("Escape");
      assert.equal(await list.isVisible(), false);
      await page.setViewportSize({ width: 1280, height: 844 });
      await list.waitFor({ state: "visible" });
      assert.equal(await page.locator(".docs-outline-pin").isVisible(), false);
      await page.evaluate(() => {
        const links = document.querySelector(".docs-outline-links");
        for (let index = 0; index < 40; index++)
          links.append(links.firstElementChild.cloneNode(true));
        document.querySelector(".docs-outline-rail").scrollTop = 100000;
      });
      const lastLink = await list.locator("a").last().boundingBox();
      const footer = await page.locator(".docs-site-footer").boundingBox();
      assert.ok(
        lastLink.y + lastLink.height < footer.y,
        "The final desktop outline link clears the footer",
      );
      await page.setViewportSize({ width: 1100, height: 844 });
      await list.waitFor({ state: "hidden" });
      assert.deepEqual(failures, []);
      await context.close();

      const touch = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      });
      await touch.route(externalRequests, (route) => route.fulfill({ body: "" }));
      const touchPage = await touch.newPage();
      await touchPage.goto(url);
      const touchList = touchPage.locator(".docs-outline-links");
      assert.equal(await touchList.isVisible(), false);
      await touchPage.locator(".docs-outline-label").tap();
      assert.equal(
        await touchPage.getByRole("button", { name: "Pin page outline", exact: true }).count(),
        0,
      );
      assert.equal(await touchList.isVisible(), true, "Phones retain the touch-operated slide-out");
      await touchList.locator('a[href="#design-tokens"]').tap();
      assert.equal(await touchList.isVisible(), false);
      assert.equal(new URL(touchPage.url()).hash, "#design-tokens");
      await touch.close();
      const noJS = await browser.newContext({
        viewport: { width: 390, height: 844 },
        javaScriptEnabled: false,
      });
      await noJS.route(externalRequests, (route) => route.fulfill({ body: "" }));
      const staticPage = await noJS.newPage();
      await staticPage.goto(url);
      await staticPage.locator(".docs-outline-label").focus();
      await staticPage.keyboard.press("Enter");
      assert.equal(await staticPage.locator(".docs-outline-links").isVisible(), false);
      await staticPage.keyboard.press("Enter");
      assert.equal(await staticPage.locator(".docs-outline-links").isVisible(), true);
      assert.equal(await staticPage.locator(".docs-outline-pin").isVisible(), false);
      await noJS.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

test(
  "page outlines support native fragments, keyboard, no-JS, dynamic updates and narrow layouts",
  { timeout: 120000 },
  async (t) => {
    const cacheDir = await mkdtemp(join(tmpdir(), "wm-page-outline-vite-"));
    t.after(() => rm(cacheDir, { recursive: true, force: true }));
    const server = await createServer({
      cacheDir,
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      browser = await chromium.launch();
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
      await context.route(externalRequests, (route) => route.fulfill({ body: "" }));
      const page = await context.newPage(),
        failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      const visit = (file) => page.goto(`${base}${file}`, { waitUntil: "domcontentloaded" });
      const assertClearTarget = async (id) => {
        await page.waitForFunction(
          (id) =>
            document.getElementById(id).getBoundingClientRect().top >=
            document.querySelector(".docs-topbar").getBoundingClientRect().bottom,
          id,
          { timeout: 5000 },
        );
        const bounds = await page.evaluate(
          (id) => ({
            heading: document.getElementById(id).getBoundingClientRect().top,
            header: document.querySelector(".docs-topbar").getBoundingClientRect().bottom,
          }),
          id,
        );
        assert.ok(bounds.heading >= bounds.header, JSON.stringify(bounds));
      };
      const capture = async (name) => {
        if (!process.env.WM_PAGE_OUTLINE_CAPTURE_DIR) return;
        await mkdir(process.env.WM_PAGE_OUTLINE_CAPTURE_DIR, { recursive: true });
        await page.screenshot({
          path: join(process.env.WM_PAGE_OUTLINE_CAPTURE_DIR, `${name}.png`),
        });
      };
      await visit("installation.html#design-tokens");
      await page.waitForFunction(
        () => document.getElementById("design-tokens").getBoundingClientRect().top < innerHeight,
      );
      await assertClearTarget("design-tokens");
      const outline = page.getByRole("navigation", { name: "On this page", exact: true });
      const disclosure = outline.locator("summary");
      for (const width of [1440, 1280, 1100, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.waitForFunction(
          () =>
            document.querySelector(".docs-outline-group").open ===
            !matchMedia("(max-width: 1200px)").matches,
        );
        const layout = await page.evaluate(() => {
          const bounds = (selector) =>
            document.querySelector(selector).getBoundingClientRect().toJSON();
          return {
            sidebar: bounds(".docs-sidebar"),
            main: bounds(".docs-main"),
            outline: bounds(".docs-outline-rail"),
            viewportWidth: document.documentElement.clientWidth,
            overflow: document.documentElement.scrollWidth > innerWidth,
          };
        });
        assert.equal(layout.overflow, false, `${width}px document fits`);
        if (width > 1200) {
          assert.ok(
            layout.sidebar.right <= layout.main.left && layout.main.right <= layout.outline.left,
            `${width}px article is between the sidebar and outline`,
          );
          assert.ok(
            layout.main.width > layout.outline.width,
            `${width}px article owns the wide column`,
          );
          assert.ok(
            Math.abs(layout.sidebar.top - layout.outline.top) < 1,
            `${width}px outline and sidebar share the same sticky top`,
          );
          await page.evaluate(() => scrollTo({ top: 700, behavior: "instant" }));
          const scrolled = await page.evaluate(() => ({
            sidebar: document.querySelector(".docs-sidebar").getBoundingClientRect().top,
            outline: document.querySelector(".docs-outline-rail").getBoundingClientRect().top,
            header: document.querySelector(".docs-topbar").getBoundingClientRect().bottom,
          }));
          assert.ok(
            Math.abs(scrolled.sidebar - scrolled.outline) < 1 && scrolled.outline > scrolled.header,
            `${width}px both rails stay aligned below the header while scrolling`,
          );
        } else {
          assert.ok(
            layout.outline.width < 50 && Math.abs(layout.outline.right - layout.viewportWidth) < 1,
            `${width}px collapsed outline is a right-edge tab`,
          );
          assert.equal(await outline.locator("ol").isVisible(), false);
          await page.locator(".docs-topbar a").first().focus();
          await disclosure.hover();
          assert.equal(
            await outline.locator("ol").isVisible(),
            true,
            "Hovering the tab reveals its links",
          );
          await outline.locator("ol a").first().hover();
          assert.equal(
            await outline.locator("ol").isVisible(),
            true,
            "The revealed panel remains hoverable",
          );
          await page.mouse.move(0, 0);
          assert.equal(
            await outline.locator("ol").isVisible(),
            false,
            "Leaving an unpinned panel closes it",
          );
          if (width > 1000) {
            await disclosure.hover();
            const pin = outline.getByRole("button", { name: "Pin page outline", exact: true });
            assert.equal(await pin.getAttribute("aria-pressed"), "false");
            await pin.click();
            assert.equal(await pin.getAttribute("aria-pressed"), "true");
            await page.mouse.move(0, 0);
            assert.equal(
              await outline.locator("ol").isVisible(),
              true,
              "The pin button shows the docked sidebar",
            );
            await outline.locator("ol a").first().click();
            assert.equal(
              await outline.locator("ol").isVisible(),
              true,
              "Pinned navigation stays open after selecting a section",
            );
            await pin.click();
            assert.equal(
              await outline.locator(".docs-outline-pin").getAttribute("aria-pressed"),
              "false",
            );
            await page.mouse.move(0, 0);
            assert.equal(
              await outline.locator("ol").isVisible(),
              false,
              "Unpinning restores the collapsed tab",
            );
          }
          await disclosure.click();
          await page.mouse.move(0, 0);
          assert.equal(
            await outline.locator("ol").isVisible(),
            true,
            "Clicking keeps the disclosure open",
          );
          const panel = await outline.locator("ol").boundingBox();
          assert.ok(
            panel.x >= 0 &&
              panel.x + panel.width <= width &&
              panel.y >= 0 &&
              panel.y + panel.height <= 1000,
            `${width}px side panel fits the viewport`,
          );
          assert.equal(
            await page.locator(".docs-main").evaluate((node) => node.getBoundingClientRect().width),
            layout.main.width,
            "Opening the side panel does not resize the article",
          );
          await page.evaluate(() => document.dispatchEvent(new Event("wm-showcase-content")));
          assert.equal(
            await outline.locator("details").evaluate((node) => node.open),
            true,
            "Dynamic heading updates preserve the user's expanded state",
          );
          await page.keyboard.press("Escape");
          assert.equal(await outline.locator("ol").isVisible(), false);
          assert.equal(await disclosure.evaluate((node) => node === document.activeElement), true);
        }
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
      await outline.locator("ol").waitFor({ state: "visible" });
      const install = outline.getByRole("link", { name: "Install", exact: true });
      await install.focus();
      await page.keyboard.press("Enter");
      await page.waitForURL((url) => url.hash === "#install");
      await assertClearTarget("install");
      const permalink = page.getByRole("link", { name: "Link to Install", exact: true });
      await permalink.focus();
      assert.equal(await permalink.evaluate((node) => getComputedStyle(node).position), "absolute");
      await page.keyboard.press("Tab");
      assert.equal(
        await page.locator("#install").evaluate((node) => node.contains(document.activeElement)),
        false,
      );
      await outline.locator('a[href="#design-tokens"]').click();
      const selected = page.locator("#design-tokens");
      const selectedMarker = selected.locator(":scope > .wm-heading-anchor");
      await page.mouse.move(0, 0);
      const flash = await selected.evaluate((node) => {
        const animation = node
          .getAnimations()
          .find((animation) => animation.animationName === "docs-heading-flash");
        if (!animation) return null;
        animation.pause();
        animation.currentTime = 0;
        const start = getComputedStyle(node).backgroundColor;
        animation.finish();
        return {
          start,
          end: getComputedStyle(node).backgroundColor,
          outline: getComputedStyle(node).outlineStyle,
        };
      });
      assert.ok(flash, "Selecting a heading starts a brief highlight");
      assert.notEqual(flash.start, flash.end);
      assert.equal(flash.end, "rgba(0, 0, 0, 0)");
      assert.equal(flash.outline, "none", "Selection does not leave a permanent outline");
      assert.equal(await selectedMarker.evaluate((node) => getComputedStyle(node).opacity), "1");
      await selectedMarker.hover();
      assert.equal(
        await selectedMarker.evaluate((node) => getComputedStyle(node).textDecorationLine),
        "none",
      );
      await page.emulateMedia({ reducedMotion: "reduce" });
      await outline.locator('a[href="#install"]').click();
      assert.equal(
        await page.locator("#install").evaluate((node) => node.getAnimations().length),
        0,
      );
      assert.equal(await permalink.evaluate((node) => getComputedStyle(node).opacity), "1");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await visit("installation.html");
      await capture("installation-after");

      await visit("icons.html");
      const title = page.locator("#icons");
      const marker = title.locator(":scope > .wm-heading-anchor");
      for (const width of [1440, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        for (const direction of ["ltr", "rtl"]) {
          await page.evaluate(() => {
            location.hash = "";
          });
          await title.evaluate((node, value) => {
            node.dir = value;
          }, direction);
          await title.scrollIntoViewIfNeeded();
          await page.locator(".docs-topbar a").first().focus();
          await page.mouse.move(0, 0);
          assert.equal(await marker.evaluate((node) => getComputedStyle(node).opacity), "0");
          const geometry = () =>
            title.evaluate((node) => {
              const heading = node.getBoundingClientRect();
              const anchor = node.querySelector(".wm-heading-anchor").getBoundingClientRect();
              return {
                gutter:
                  node.dir === "rtl" ? anchor.left >= heading.right : anchor.right <= heading.left,
                contained: anchor.left >= 0 && anchor.right <= innerWidth,
                padding: getComputedStyle(node).paddingInlineStart,
              };
            });
          const beforeHover = await geometry();
          assert.deepEqual(
            beforeHover,
            { gutter: true, contained: true, padding: "0px" },
            `${width}px/${direction}`,
          );
          await title.hover();
          assert.equal(await marker.evaluate((node) => getComputedStyle(node).opacity), "1");
          assert.deepEqual(
            await geometry(),
            beforeHover,
            "Revealing the marker does not move the heading",
          );
          await marker.click();
          assert.equal(new URL(page.url()).hash, "#icons");
          await page.mouse.move(0, 0);
          await page.locator(".docs-topbar a").first().focus();
          await marker.focus();
          await page.keyboard.press("Tab");
          await page.keyboard.press("Shift+Tab");
          assert.equal(await marker.evaluate((node) => getComputedStyle(node).opacity), "1");
          assert.equal(
            await marker.evaluate((node) => getComputedStyle(node).outlineStyle),
            "solid",
          );
        }
        await title.evaluate((node) => {
          node.removeAttribute("dir");
        });
      }
      await capture("icons-gutter-focused");
      await page.setViewportSize({ width: 1440, height: 1000 });
      await visit("react.html");
      await outline.locator('a[href="#appearance"]').waitFor({ state: "attached" });
      for (const width of [1440, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        const indentation = await outline.evaluate((node) => {
          const padding = (id) =>
            parseFloat(getComputedStyle(node.querySelector(`a[href="#${id}"]`)).paddingInlineStart);
          return {
            title: padding("react-components"),
            section: padding("appearance"),
            peer: padding("html-counterparts"),
          };
        });
        assert.ok(
          indentation.section > indentation.title,
          `${width}px sections are indented below the page title`,
        );
        assert.equal(
          indentation.section,
          indentation.peer,
          `${width}px peer headings share indentation`,
        );
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
      assert.equal(
        await page.getByRole("heading", { name: "React components", exact: true }).count(),
        1,
      );
      assert.equal(await page.getByRole("heading", { name: "Appearance", exact: true }).count(), 1);
      const ids = await page
        .locator("[data-docs-heading]")
        .evaluateAll((nodes) => nodes.map((node) => node.id));
      assert.equal(ids.length, new Set(ids).size);
      assert.equal(await page.locator("#html-counterparts").count(), 1);
      assert.equal(await page.locator("#searchable-selection").count(), 1);
      assert.equal(
        await outline.getByRole("link", { name: "Connection lost" }).count(),
        0,
        "Demo headings are excluded",
      );
      await page.evaluate(() => {
        const reserved = document.createElement("div");
        reserved.id = "duplicate";
        document.body.append(reserved);
        const section = document.createElement("section");
        section.className = "react-doc-section";
        section.id = "dynamic-outline-fixture";
        section.innerHTML =
          '<h2>Duplicate</h2><h2>Duplicate</h2><h2 id="authored / fragment">A very long heading with an_unbroken_word_that_must_wrap_without_covering_the_document_or_keyboard_focus_in_a_narrow_layout</h2>';
        document.querySelector(".docs-main").append(section);
        document.dispatchEvent(new Event("wm-showcase-content"));
      });
      assert.deepEqual(
        await page
          .locator("#dynamic-outline-fixture h2")
          .evaluateAll((nodes) => nodes.map((node) => node.id)),
        ["duplicate-2", "duplicate-3", "authored / fragment"],
      );
      assert.equal(await outline.locator('a[href="#authored%20%2F%20fragment"]').count(), 1);
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        const bounds = await page.locator('[id="authored / fragment"]').boundingBox();
        assert.ok(
          bounds.x >= 0 && bounds.x + bounds.width <= width,
          `${width}px long heading overflow`,
        );
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
        );
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
      // The outline reopens in its matchMedia change listener, which can run after the resize
      // resolves, and focus() doesn't wait for the link to be rendered (#176).
      await outline.locator("ol").waitFor({ state: "visible" });
      const stable = outline.locator('a[href="#appearance"]');
      await stable.focus();
      await page.evaluate(() => {
        for (let i = 0; i < 3; i++) document.dispatchEvent(new Event("wm-showcase-content"));
      });
      assert.equal(await stable.evaluate((node) => node === document.activeElement), true);
      assert.equal(await page.locator("[data-page-outline]").count(), 1);
      assert.deepEqual(
        (
          await page
            .locator("[data-docs-heading]")
            .evaluateAll((nodes) => nodes.map((node) => node.id))
        ).slice(0, ids.length),
        ids,
      );
      const surviving = outline.locator('a[href="#duplicate-3"]');
      await surviving.focus();
      const scrollBefore = await page.evaluate(() => ({ x: scrollX, y: scrollY }));
      await page.evaluate(() => {
        document.getElementById("duplicate-2").remove();
        document.dispatchEvent(new Event("wm-showcase-content"));
      });
      assert.equal(
        await surviving.evaluate((node) => node === document.activeElement),
        true,
        "Removing a preceding section retains focus on the surviving outline link",
      );
      assert.deepEqual(await page.evaluate(() => ({ x: scrollX, y: scrollY })), scrollBefore);
      await page.keyboard.press("Enter");
      await page.waitForURL((url) => url.hash === "#duplicate-3");
      await page.evaluate(() => {
        document.getElementById("dynamic-outline-fixture").remove();
        document.dispatchEvent(new Event("wm-showcase-content"));
      });
      assert.equal(await outline.locator('a[href="#duplicate-2"]').count(), 0);
      await visit("react.html");
      await outline.locator('a[href="#appearance"]').waitFor({ state: "attached" });
      await capture("react-after");

      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        await outline.locator("ol").waitFor({ state: "hidden" });
        assert.equal(await outline.isVisible(), true);
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          `${width}px document overflow`,
        );
        await disclosure.focus();
        await page.keyboard.press("Enter");
        await outline.locator("ol").waitFor({ state: "visible" });
        assert.equal(
          await outline.getByRole("button", { name: "Pin page outline", exact: true }).count(),
          0,
        );
        const link = outline.locator('a[href="#html-counterparts"]');
        await link.focus();
        await page.keyboard.press("Enter");
        assert.equal(
          await outline.locator("ol").isVisible(),
          false,
          "Selecting a fragment closes the compact panel",
        );
        await assertClearTarget("html-counterparts");
        const target = page.locator("#html-counterparts");
        const rect = await target.boundingBox();
        assert.ok(rect.x >= 0 && rect.x + rect.width <= width);
        await page
          .getByRole("link", { name: "Link to HTML/CSS counterparts", exact: true })
          .focus();
        await capture(`react-narrow-${width}`);
      }
      assert.deepEqual(failures, []);
      await context.close();

      const noJS = await browser.newContext({
        javaScriptEnabled: false,
        viewport: { width: 1440, height: 1000 },
      });
      await noJS.route(externalRequests, (route) => route.fulfill({ body: "" }));
      const staticPage = await noJS.newPage();
      await staticPage.goto(`${base}installation.html#theme-select`, {
        waitUntil: "domcontentloaded",
      });
      assert.equal(await staticPage.getByRole("navigation", { name: "On this page" }).count(), 1);
      assert.ok(
        await staticPage
          .locator("#theme-select")
          .evaluate(
            (node) =>
              node.getBoundingClientRect().top >=
              document.querySelector(".docs-topbar").getBoundingClientRect().bottom,
          ),
      );
      const staticLink = staticPage.locator('[data-page-outline] a[href="#dark-mode"]');
      await staticLink.focus();
      await staticPage.keyboard.press("Enter");
      // Keyboard activation commits the fragment navigation asynchronously.
      await staticPage.waitForURL((url) => url.hash === "#dark-mode");
      await staticPage.setViewportSize({ width: 390, height: 844 });
      const staticDisclosure = staticPage.locator(".docs-outline-label");
      await staticDisclosure.focus();
      await staticPage.keyboard.press("Enter");
      assert.equal(await staticPage.locator(".docs-outline-links").isVisible(), false);
      await staticPage.keyboard.press("Enter");
      assert.equal(await staticPage.locator(".docs-outline-links").isVisible(), true);
      await noJS.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
