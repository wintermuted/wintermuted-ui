import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

test(
  "opt-in media viewer contains SVG/images, wraps metadata and preserves legacy defaults",
  { timeout: 60000 },
  async () => {
    const [tokens, gallery] = await Promise.all([
      readFile(new URL("../packages/ui-theme/styles/tokens.css", import.meta.url), "utf8"),
      readFile(
        new URL("../packages/ui-theme/styles/components/gallery.css", import.meta.url),
        "utf8",
      ),
    ]);
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>${tokens}\n${gallery}</style>
      <div class="wm-gallery-lightbox-overlay wm-gallery-lightbox-viewer wm-active" role="dialog" aria-label="Preview">
        <header class="wm-gallery-lightbox-header">
          <h2 class="wm-gallery-lightbox-title">${"LongProjectName".repeat(12)}</h2>
          <span class="wm-gallery-lightbox-meta">January 2025 - November 2026</span>
        </header>
        <button class="wm-gallery-lightbox-close" aria-label="Close">X</button>
        <button class="wm-gallery-lightbox-nav wm-gallery-lightbox-nav-prev" disabled aria-label="Previous">
          <span class="wm-gallery-lightbox-nav-icon" aria-hidden="true"></span>
        </button>
        <div class="wm-gallery-lightbox-content">
          <div class="wm-gallery-lightbox-svg"><svg viewBox="0 0 4000 3000" role="img" aria-label="Diagram"><rect width="4000" height="3000" fill="green"/></svg></div>
          <img class="wm-gallery-lightbox-img" hidden alt="Large preview"
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4000' height='3000'/%3E">
        </div>
        <button class="wm-gallery-lightbox-nav wm-gallery-lightbox-nav-next" aria-label="Next">
          <span class="wm-gallery-lightbox-nav-icon" aria-hidden="true"></span>
        </button>
        <div class="wm-gallery-lightbox-status">
          <p class="wm-gallery-lightbox-caption">${"LongCaption".repeat(15)}</p>
          <span class="wm-gallery-lightbox-counter">1 / 2</span>
        </div>
      </div>
      <div id="legacy" class="gallery-lightbox-overlay active"><button class="gallery-lightbox-nav gallery-lightbox-nav-prev">Previous</button></div>`);
      const viewer = page.locator(".wm-gallery-lightbox-viewer");
      const svg = viewer.locator("svg");
      const image = viewer.locator("img");
      const next = viewer.getByRole("button", { name: "Next", exact: true });
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((node, value) => (node.dataset.theme = value), theme);
        for (const width of [1440, 390, 320]) {
          await page.setViewportSize({ width, height: 844 });
          for (const aspect of ["0 0 4000 3000", "0 0 200 5000", "0 0 5000 200"]) {
            await svg.evaluate((node, value) => node.setAttribute("viewBox", value), aspect);
            assert.ok(
              await viewer.evaluate((node) => {
                const slots = [
                  ".wm-gallery-lightbox-header",
                  ".wm-gallery-lightbox-content",
                  ".wm-gallery-lightbox-status",
                ];
                return (
                  slots.every((selector) => {
                    const rect = node.querySelector(selector).getBoundingClientRect();
                    return (
                      rect.left >= 0 &&
                      rect.right <= innerWidth &&
                      rect.top >= 0 &&
                      rect.bottom <= innerHeight
                    );
                  }) && node.scrollWidth <= node.clientWidth
                );
              }),
              `${theme} ${width}: slots stay within viewport`,
            );
            assert.ok(
              await svg.evaluate((node) => {
                const rect = node.getBoundingClientRect();
                const stage = node.closest(".wm-gallery-lightbox-content").getBoundingClientRect();
                return (
                  rect.width > 0 &&
                  rect.height > 0 &&
                  rect.left >= stage.left &&
                  rect.right <= stage.right &&
                  rect.top >= stage.top &&
                  rect.bottom <= stage.bottom
                );
              }),
              "SVG viewport fits stage for all aspect ratios",
            );
          }
          assert.equal(await image.isVisible(), false);
          const nav = await next.boundingBox(),
            stage = await viewer.locator(".wm-gallery-lightbox-content").boundingBox();
          assert.ok(width > 640 ? nav.x >= stage.x + stage.width : nav.y >= stage.y + stage.height);
          assert.ok(
            await viewer.getByRole("button", { name: "Previous", exact: true }).isDisabled(),
          );
        }
      }
      await page.locator("#legacy").evaluate((node) => node.remove());
      await next.focus();
      assert.equal(await next.evaluate((node) => getComputedStyle(node).outlineStyle), "solid");
      await next.evaluate((node) => node.setAttribute("aria-disabled", "true"));
      await next.hover();
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector('[aria-label="Next"]')).opacity === "0.3",
      );
      assert.equal(await next.evaluate((node) => getComputedStyle(node).opacity), "0.3");
      assert.equal(
        await next.evaluate((node) => getComputedStyle(node).backgroundColor),
        "rgba(255, 255, 255, 0.15)",
      );
      await next.evaluate((node) => (node.hidden = true));
      assert.equal(await next.isVisible(), false);
      await image.evaluate((node) => (node.hidden = false));
      await viewer.locator(".wm-gallery-lightbox-svg").evaluate((node) => (node.hidden = true));
      await image.evaluate((node) => node.decode());
      assert.ok(
        await image.evaluate((node) => {
          const rect = node.getBoundingClientRect(),
            stage = node.parentElement.getBoundingClientRect();
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            rect.width <= stage.width &&
            rect.height <= stage.height
          );
        }),
      );
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(
        await viewer.evaluate((node) => getComputedStyle(node).transitionDuration),
        "0s",
      );
      await viewer.evaluate((node) => node.classList.remove("wm-active"));
      assert.equal(await viewer.isVisible(), false);
      await page.setContent(
        `<style>${tokens}\n${gallery}</style><div class="gallery-lightbox-overlay active"><button class="gallery-lightbox-nav">Previous</button></div>`,
      );
      assert.equal(
        await page
          .locator(".gallery-lightbox-overlay")
          .evaluate((node) => getComputedStyle(node).display),
        "flex",
      );
      assert.equal(
        await page.locator("button").evaluate((node) => getComputedStyle(node).position),
        "absolute",
      );
    } finally {
      await browser.close();
    }
  },
);

test(
  "showcase media specimen renders in both themes at desktop and mobile widths",
  { timeout: 60000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const page = await browser.newPage();
      await page.route(externalRequests, (route) => route.abort());
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/showcase/gallery.html`);
      const specimen = page.getByRole("group", { name: "Service architecture" });
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((node, value) => (node.dataset.theme = value), theme);
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 1000 });
          await specimen.scrollIntoViewIfNeeded();
          assert.ok(await specimen.isVisible());
          assert.ok(
            await specimen
              .getByRole("img", { name: "Requests flow from client to API to storage" })
              .isVisible(),
          );
          assert.equal(await specimen.getAttribute("aria-modal"), null);
          assert.equal(await specimen.locator("button:disabled").count(), 3);
          assert.ok(await specimen.evaluate((node) => node.scrollWidth <= node.clientWidth));
          assert.ok((await specimen.boundingBox()).width <= width);
          assert.equal(
            await specimen
              .locator(".wm-gallery-lightbox-caption")
              .evaluate((node) => getComputedStyle(node).color),
            "rgb(255, 255, 255)",
          );
          if (artifacts)
            await specimen.screenshot({
              path: join(artifacts, `gallery-${theme}-${width}.png`),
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

test(
  "showcase gallery lightbox demos open local full-size screenshots",
  { timeout: 60000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      await page.route(externalRequests, (route) => route.abort());
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/showcase/gallery.html`);
      const size = (image) =>
        image.evaluate((node) => node.decode().then(() => [node.naturalWidth, node.naturalHeight]));
      const thumbnail = page.locator("[data-gallery-lightbox-demo] figure img").first();
      await thumbnail.scrollIntoViewIfNeeded();
      assert.deepEqual(await size(thumbnail), [640, 400]);
      await thumbnail.click();
      assert.deepEqual(
        await size(page.locator("[data-gallery-lightbox] .gallery-lightbox-img")),
        [1280, 800],
      );
      await page.keyboard.press("Escape");
      await page.locator("[data-gallery-lightbox-paginated-demo] figure").last().click();
      assert.deepEqual(
        await size(page.locator("[data-gallery-lightbox-paginated] .gallery-lightbox-img")),
        [1280, 800],
      );
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

// WCAG 2.1.1, 2.4.3 and 4.1.2: gallery tiles open their lightbox from the keyboard, and the lightbox
// is a named modal dialog that keeps focus and returns it to the tile (#218).

/** Presses Tab until the given locator has focus, and fails if it never does. */
async function tabTo(page, locator) {
  const target = await locator.elementHandle();
  for (let presses = 0; presses < 300; presses += 1) {
    await page.keyboard.press("Tab");
    if (await page.evaluate((node) => document.activeElement === node, target)) return;
  }
  assert.fail(
    `Tab never reached ${await locator.evaluate((node) => node.outerHTML.slice(0, 120))}`,
  );
}

/** Checks the open dialog: name, modal state, and focus that stays inside it while tabbing. */
async function assertModal(page, dialog) {
  assert.equal(await dialog.evaluate((node) => node.open && node.matches(":modal")), true);
  assert.equal(await dialog.isVisible(), true);
  for (let presses = 0; presses < 6; presses += 1) {
    const where = await dialog.evaluate((node) => {
      const active = document.activeElement;
      if (node.contains(active)) return "inside";
      // Past the dialog's last control, focus may move to the browser's own UI.
      return active === document.body || active === null
        ? "browser"
        : active.outerHTML.slice(0, 80);
    });
    if (presses === 0) assert.equal(where, "inside", "opening the dialog moves focus into it");
    assert.ok(where === "inside" || where === "browser", `focus left the dialog for ${where}`);
    await page.keyboard.press("Tab");
  }
}

test(
  "gallery lightboxes open from the keyboard as named modal dialogs and return focus",
  { timeout: 120000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
      logLevel: "warn",
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/showcase/gallery.html`);

      const triggers = page.locator("[data-lightbox-trigger]");
      assert.equal(await triggers.count(), 6);
      for (const trigger of await triggers.all()) {
        assert.equal(await trigger.evaluate((node) => node.tagName), "BUTTON");
        assert.equal(await trigger.getAttribute("aria-haspopup"), "dialog");
        assert.ok((await trigger.evaluate((node) => node.querySelector("img").alt)).length > 0);
        assert.equal(await trigger.evaluate((node) => getComputedStyle(node).cursor), "pointer");
      }
      const tileCursors = await page.$$eval(
        ".gallery-item:not(:has(.gallery-item-trigger))",
        (tiles) => tiles.map((tile) => getComputedStyle(tile).cursor),
      );
      assert.ok(tileCursors.length > 0);
      assert.ok(
        tileCursors.every((cursor) => cursor !== "pointer"),
        `tiles without a trigger show ${tileCursors}`,
      );

      // Single-image lightbox: Tab to a tile, open it with Enter, close it with Escape.
      const first = page.getByRole("button", {
        name: "Workbench with controls, an inspector and live diagnostics",
      });
      await tabTo(page, first);
      const outline = await first.evaluate((node) => {
        const style = getComputedStyle(node.closest(".gallery-item"));
        return `${style.outlineStyle} ${style.outlineWidth}`;
      });
      assert.equal(outline, "solid 2px", "the focused trigger's tile shows a focus outline");
      await page.keyboard.press("Enter");
      const preview = page.getByRole("dialog", { name: "Image preview" });
      await assertModal(page, preview);
      assert.equal(
        await preview.locator(".gallery-lightbox-img").getAttribute("alt"),
        "Workbench with controls, an inspector and live diagnostics",
      );
      await page.keyboard.press("Escape");
      await preview.waitFor({ state: "hidden" });
      assert.equal(
        await first.evaluate((node) => document.activeElement === node),
        true,
        "focus returns to the tile",
      );

      // Paginated lightbox: open with Space, page with the arrow keys, close with Escape.
      const slide = page.getByRole("button", { name: "Editorial article in the dark theme" });
      await tabTo(page, slide);
      await page.keyboard.press("Space");
      const slides = page.getByRole("dialog", { name: "Project screenshots" });
      await assertModal(page, slides);
      const status = slides.locator("[data-gallery-lightbox-status]");
      assert.equal(await status.getAttribute("aria-live"), "polite");
      assert.equal(await status.textContent(), "1 / 3");
      await page.keyboard.press("ArrowRight");
      assert.equal(await status.textContent(), "2 / 3");
      assert.equal(
        await slides.locator(".gallery-lightbox-img").getAttribute("alt"),
        "Project page in the dark theme",
      );
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowLeft");
      assert.equal(await status.textContent(), "3 / 3");
      await page.keyboard.press("Escape");
      await slides.waitFor({ state: "hidden" });
      assert.equal(
        await slide.evaluate((node) => document.activeElement === node),
        true,
        "focus returns to the tile",
      );

      // A click on the backdrop still closes it.
      await slide.click();
      await slides.waitFor({ state: "visible" });
      await page.mouse.click(8, 450);
      await slides.waitFor({ state: "hidden" });
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
