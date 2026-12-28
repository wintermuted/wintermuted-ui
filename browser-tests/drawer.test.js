import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { engines, launchEngine } from "./helpers/engines.js";
import { axeOptions } from "./helpers/axe.js";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { chromium } from "playwright";
import { externalRequests } from "./helpers/network.js";

test(
  "Drawer native HTML and unified React showcase examples are runnable",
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
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/showcase/drawer.html`);
      const trigger = page.getByRole("button", { name: "Open native drawer", exact: true });
      await trigger.focus();
      await page.keyboard.press("Enter");
      const native = page.getByRole("dialog", { name: "Native review", exact: true });
      assert.equal(await native.evaluate((node) => node.matches(":modal")), true);
      assert.equal(
        await native
          .getByRole("button", { name: "Close native review" })
          .evaluate((node) => node === document.activeElement),
        true,
      );
      await page.mouse.click(1200, 400);
      assert.equal(await native.isVisible(), true);
      await page.keyboard.press("Escape");
      await native.waitFor({ state: "hidden" });
      assert.equal(await trigger.evaluate((node) => node === document.activeElement), true);
      await trigger.click();
      await native.getByRole("button", { name: "Close native review" }).click();
      await native.waitFor({ state: "hidden" });
      const react = page.getByRole("button", { name: "Open review drawer", exact: true });
      await react.click();
      const drawer = page.getByRole("dialog", { name: "Review details", exact: true });
      assert.equal(await drawer.evaluate((node) => node.matches(":modal")), true);
      await drawer.getByRole("button", { name: "Open confirmation" }).click();
      await page.keyboard.press("Escape");
      assert.equal(await drawer.isVisible(), true);
      await page.keyboard.press("Escape");
      await drawer.waitFor({ state: "hidden" });
      assert.equal(await react.evaluate((node) => node === document.activeElement), true);
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);

for (const engine of engines) {
  test(
    `${engine.name()}: text-only Drawer scroll keys and long close copy at 320px`,
    { timeout: 90000 },
    async (t) => {
      const server = await createServer({
        configFile: false,
        root: fileURLToPath(new URL("../", import.meta.url)),
        server: { host: "127.0.0.1", port: 0 },
      });
      let browser;
      try {
        await listenTestServer(server);
        browser = await launchEngine(engine, t);
        const page = await browser.newPage({ viewport: { width: 320, height: 800 } });
        await page.goto(
          `http://127.0.0.1:${server.httpServer.address().port}/browser-tests/fixtures/drawer.html`,
        );
        const trigger = page.getByRole("button", { name: "Open reading drawer", exact: true });
        await trigger.focus();
        await page.keyboard.press("Enter");
        const drawer = page.getByRole("dialog", { name: "Reading details", exact: true });
        const close = drawer.getByRole("button", { name: /^Close reading details/ });
        assert.equal(
          await close.evaluate((node) => {
            const box = node.getBoundingClientRect();
            return box.left >= 0 && box.right <= innerWidth && node.scrollWidth <= node.clientWidth;
          }),
          true,
          "Long caller close copy is fully inside the viewport without text clipping",
        );
        await page.keyboard.press("Tab");
        const body = drawer.getByRole("region", { name: "Reading details", exact: true });
        assert.equal(await body.evaluate((node) => node === document.activeElement), true);
        assert.equal(await body.evaluate((node) => node.scrollTop), 0);
        const backgroundScroll = await page.evaluate(() => scrollY);
        await page.keyboard.press("PageDown");
        await page.waitForFunction(
          () => document.querySelector(".wm-drawer[open] > .wm-dialog-body").scrollTop > 0,
        );
        assert.equal(await page.evaluate(() => scrollY), backgroundScroll);
        await page.keyboard.press(engine.name() === "webkit" ? "End" : "Control+End");
        await page.waitForFunction(() => {
          const body = document.querySelector(".wm-drawer[open] > .wm-dialog-body");
          return body.scrollTop + body.clientHeight >= body.scrollHeight - 2;
        });
        assert.equal(await close.evaluate((node) => node.getBoundingClientRect().top >= 0), true);
        await page.keyboard.press("Tab");
        assert.equal(await close.evaluate((node) => node === document.activeElement), true);
        await page.keyboard.press("Shift+Tab");
        assert.equal(await body.evaluate((node) => node === document.activeElement), true);
        await page.keyboard.press("Escape");
        await drawer.waitFor({ state: "hidden" });
        assert.equal(await trigger.evaluate((node) => node === document.activeElement), true);
        for (const direction of ["ltr", "rtl"]) {
          await page.keyboard.press("Enter");
          await drawer.evaluate(
            (node, direction) => node.setAttribute("dir", direction),
            direction,
          );
          assert.equal(
            await close.evaluate((node) => {
              const box = node.getBoundingClientRect();
              const hit = document.elementFromPoint(
                box.left + box.width / 2,
                box.top + box.height / 2,
              );
              return (
                box.left >= 0 &&
                box.right <= innerWidth &&
                node.scrollWidth <= node.clientWidth &&
                node.contains(hit)
              );
            }),
            true,
            `Complete close copy remains visible and hit-testable in ${direction}`,
          );
          await close.click();
          await drawer.waitFor({ state: "hidden" });
          assert.equal(await trigger.evaluate((node) => node === document.activeElement), true);
        }
        const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
        if (artifacts && engine.name() === "chromium") {
          await mkdir(artifacts, { recursive: true });
          await trigger.focus();
          await page.keyboard.press("Enter");
          await drawer.evaluate((node) => node.setAttribute("dir", "ltr"));
          await page.keyboard.press("Tab");
          await page.screenshot({ path: join(artifacts, "drawer-reading-long-close-320.png") });
        }
      } finally {
        await browser?.close();
        await server.close();
      }
    },
  );
  test(
    `${engine.name()}: Drawer native focus, nesting, RTL, scrolling and StrictMode lifecycle`,
    { timeout: 120000 },
    async (t) => {
      const server = await createServer({
        configFile: false,
        root: fileURLToPath(new URL("../", import.meta.url)),
        server: { host: "127.0.0.1", port: 0 },
      });
      let browser;
      try {
        await listenTestServer(server);
        browser = await launchEngine(engine, t);
        const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(
          `http://127.0.0.1:${server.httpServer.address().port}/browser-tests/fixtures/drawer.html`,
        );
        const trigger = page.getByRole("button", { name: "Open drawer", exact: true });
        await trigger.waitFor();
        const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
        if (artifacts) await mkdir(artifacts, { recursive: true });
        if (artifacts && engine.name() === "chromium") {
          await page.getByRole("button", { name: "Open baseline dialog" }).click();
          await page.screenshot({ path: join(artifacts, "drawer-before-dialog-context.png") });
          await page.keyboard.press("Escape");
        }
        await page.evaluate(() => {
          document.body.style.overflow = "scroll";
          document.documentElement.style.scrollBehavior = "auto";
          window.scrollTo(0, 80);
        });
        await trigger.focus();
        const before = await page.evaluate(() => ({
          body: document.body.style.cssText,
          root: document.documentElement.style.cssText,
          y: scrollY,
        }));
        await page.keyboard.press("Enter");
        const drawer = page.getByRole("dialog", { name: "Review details", exact: true });
        await drawer.waitFor();
        const close = drawer.getByRole("button", { name: "Close review", exact: true });
        const focused = (locator) => locator.evaluate((node) => node === document.activeElement);
        assert.equal(await focused(close), true);
        assert.equal(await drawer.evaluate((node) => node.matches(":modal")), true);
        const last = drawer.getByRole("button", { name: "Done reviewing" });
        await last.focus();
        await page.keyboard.press("Tab");
        assert.equal(await focused(close), true);
        await page.keyboard.press("Shift+Tab");
        assert.equal(await focused(last), true);
        await page.keyboard.press("Tab");
        await page.mouse.click(4, 400);
        assert.equal(await drawer.isVisible(), true, "Backdrop click does not dismiss");
        await drawer.getByRole("textbox", { name: "Review note" }).fill("Retained note");
        await drawer.getByRole("button", { name: "Open child drawer", exact: true }).focus();
        await page.keyboard.press("Enter");
        const child = page.getByRole("dialog", { name: "Child details", exact: true });
        await child.getByRole("button", { name: "Open child confirmation" }).focus();
        await page.keyboard.press("Enter");
        await page.keyboard.press("Escape");
        assert.equal(await child.isVisible(), true);
        assert.equal(
          await focused(child.getByRole("button", { name: "Open child confirmation" })),
          true,
        );
        await page.keyboard.press("Escape");
        await child.waitFor({ state: "hidden" });
        assert.equal(await drawer.isVisible(), true);
        assert.equal(
          await focused(drawer.getByRole("button", { name: "Open child drawer", exact: true })),
          true,
        );
        await drawer.getByRole("button", { name: "Open confirmation", exact: true }).focus();
        await page.keyboard.press("Enter");
        await page.keyboard.press("Escape");
        assert.equal(await drawer.isVisible(), true);
        assert.equal(
          await focused(drawer.getByRole("button", { name: "Open confirmation", exact: true })),
          true,
        );
        await page.keyboard.press("Escape");
        await drawer.waitFor({ state: "hidden" });
        assert.equal(await focused(trigger), true);
        assert.deepEqual(
          await page.evaluate(() => ({
            body: document.body.style.cssText,
            root: document.documentElement.style.cssText,
            y: scrollY,
          })),
          before,
        );
        await trigger.focus();
        await page.keyboard.press("Enter");
        assert.equal(
          await drawer.getByRole("textbox", { name: "Review note" }).inputValue(),
          "Retained note",
        );
        await drawer.getByRole("button", { name: "Unmount drawer" }).click();
        await drawer.waitFor({ state: "detached" });
        assert.equal(await focused(trigger), true);
        await trigger.focus();
        await page.keyboard.press("Enter");
        await drawer.waitFor();
        assert.equal(await focused(close), true);
        await close.click();
        assert.equal(await focused(trigger), true);
        const axe = await readFile(
          createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
          "utf8",
        );
        await page.addScriptTag({ content: axe });
        for (const theme of ["light", "dark"]) {
          for (const width of [1280, 320]) {
            await page.setViewportSize({ width, height: 800 });
            await page
              .locator("html")
              .evaluate((node, value) => (node.dataset.theme = value), theme);
            for (const direction of ["ltr", "rtl"]) {
              await page.locator("html").evaluate((node, value) => (node.dir = value), direction);
              for (const edge of ["start", "end"]) {
                await page.getByRole("combobox", { name: "Edge" }).selectOption(edge);
                await trigger.click();
                const geometry = await drawer.evaluate((node) => {
                  const bounds = node.getBoundingClientRect();
                  const body = node.querySelector(".wm-dialog-body");
                  return {
                    left: bounds.left,
                    right: bounds.right,
                    top: bounds.top,
                    bottom: bounds.bottom,
                    width: innerWidth,
                    height: innerHeight,
                    scrolls: body.scrollHeight > body.clientHeight,
                    overscroll: getComputedStyle(body).getPropertyValue("overscroll-behavior-y"),
                    supportsOverscroll: CSS.supports("overscroll-behavior-y", "contain"),
                  };
                });
                assert.equal(geometry.top, 0);
                assert.equal(geometry.bottom, geometry.height);
                assert.ok(geometry.left >= 0 && geometry.right <= geometry.width);
                assert.equal(
                  (edge === "start") === (direction === "ltr")
                    ? geometry.left
                    : geometry.width - geometry.right,
                  0,
                );
                assert.equal(geometry.scrolls, true);
                if (geometry.supportsOverscroll) assert.equal(geometry.overscroll, "contain");
                else
                  t.diagnostic(
                    "This WebKit port lacks overscroll-behavior; independent body scrolling is covered, scroll chaining requires browser support.",
                  );
                const body = drawer.locator(":scope > .wm-dialog-body");
                await body.evaluate((node) => (node.scrollTop = node.scrollHeight));
                assert.equal(await close.isVisible(), true);
                assert.equal(
                  await close.evaluate((node) => node.getBoundingClientRect().top >= 0),
                  true,
                );
                assert.deepEqual(
                  await page.evaluate(
                    async (options) =>
                      (await window.axe.run(".wm-drawer[open]", options)).violations.map(
                        (item) => item.id,
                      ),
                    axeOptions,
                  ),
                  [],
                  `${theme} ${width} ${direction} ${edge}`,
                );
                if (
                  artifacts &&
                  engine.name() === "chromium" &&
                  direction === "ltr" &&
                  edge === "end"
                ) {
                  await body.evaluate((node) => (node.scrollTop = 0));
                  await page.screenshot({
                    path: join(artifacts, `drawer-after-${theme}-${width}.png`),
                  });
                }
                await close.click();
              }
            }
          }
        }
        await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
        await trigger.focus();
        await page.keyboard.press("Enter");
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
        assert.equal(await focused(close), true);
        assert.equal(await close.evaluate((node) => getComputedStyle(node).outlineStyle), "solid");
        assert.equal(await drawer.evaluate((node) => getComputedStyle(node).animationName), "none");
        await page.keyboard.press("Escape");
        assert.equal(await focused(trigger), true);
        assert.deepEqual(errors, []);
      } finally {
        await browser?.close();
        await server.close();
      }
    },
  );
}
