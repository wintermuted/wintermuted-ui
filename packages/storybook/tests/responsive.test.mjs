import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";

const output = new URL("../../../dist/packages/storybook/", import.meta.url);
const scenarios = [
  { id: "components-filterpanel--narrow", width: 390, height: 844, disclosure: true },
  { id: "components-filterpanel--wide", width: 1280, height: 900, disclosure: false },
  { id: "components-filterpanel--at-breakpoint", width: 768, height: 900, disclosure: true },
  { id: "components-filterpanel--above-breakpoint", width: 769, height: 900, disclosure: false },
  { id: "components-pageheader--narrow", width: 390, height: 844 },
  { id: "components-pageheader--wide", width: 1280, height: 900 },
];

test(
  "responsive stories apply named viewports and preserve canonical layouts",
  { timeout: 180000 },
  async (t) => {
    let server, browser;
    let base = process.env.STORYBOOK_TEST_URL;
    try {
      if (!base) {
        await access(new URL("iframe.html", output));
        await access(new URL("index.json", output));
        server = await preview({
          configFile: false,
          build: { outDir: fileURLToPath(output) },
          preview: { host: "127.0.0.1", port: 0, open: false },
        });
        base = `http://127.0.0.1:${server.httpServer.address().port}/`;
      }
      assert.ok(
        base.endsWith("/"),
        "STORYBOOK_TEST_URL must include the base path and trailing slash",
      );
      browser = await chromium.launch();
      for (const theme of ["light", "dark"]) {
        for (const scenario of scenarios) {
          await t.test(`${scenario.id} (${theme})`, { timeout: 25000 }, async () => {
            const context = await browser.newContext({ viewport: { width: 1920, height: 1200 } });
            try {
              const page = await context.newPage();
              page.setDefaultTimeout(10000);
              const errors = [];
              page.on("pageerror", (error) => errors.push(error.message));
              const index = await context.request.get(new URL("index.json", base).href);
              assert.ok(index.ok(), "Storybook index must exist");
              assert.equal(
                (await index.json()).entries[scenario.id]?.type,
                "story",
                `Missing story: ${scenario.id}`,
              );
              const url = new URL(base);
              url.search = new URLSearchParams({
                path: `/story/${scenario.id}`,
                globals: `theme:${theme}`,
              }).toString();
              // The manager applies viewport globals; direct iframe URLs alone do not resize the browser.
              await page.goto(url.href);
              const canvas = page.frameLocator("#storybook-preview-iframe");
              await canvas.locator(`html[data-theme="${theme}"]`).waitFor({ state: "attached" });
              await page
                .getByRole("button", { name: "Hide addon panel", exact: true })
                .first()
                .click();
              await page.waitForFunction(({ width, height }) => {
                const frame = document.querySelector("#storybook-preview-iframe");
                return (
                  frame?.contentWindow?.innerWidth === width &&
                  frame.contentWindow.innerHeight === height
                );
              }, scenario);
              // Theme/viewport visibility can precede Storybook's final args render.
              await page.waitForFunction((id) => {
                const render = document.querySelector("#storybook-preview-iframe")?.contentWindow
                  ?.__STORYBOOK_PREVIEW__?.currentRender;
                return render?.id === id && render.phase === "finished" && !render.rerenderEnqueued;
              }, scenario.id);
              const root = canvas.locator("#storybook-root");
              if (scenario.disclosure !== undefined) {
                const search = canvas.getByRole("textbox", { name: "Find documents", exact: true });
                await search.fill("Architecture");
                const toggle = canvas.getByRole("button", { name: "Refine", exact: true });
                const panel = canvas.locator(".wm-filter-panel-controls");
                const owner = canvas.getByRole("textbox", { name: "Owner", exact: true });
                assert.equal(await toggle.isVisible(), scenario.disclosure);
                assert.equal(await panel.isVisible(), !scenario.disclosure);
                if (scenario.disclosure) {
                  await toggle.focus();
                  await page.keyboard.press("Enter");
                  await owner.waitFor();
                  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
                  assert.equal(
                    await toggle.getAttribute("aria-controls"),
                    await panel.getAttribute("id"),
                  );
                }
                await owner.fill("Grace");
                await owner.evaluate((node) => {
                  node.dataset.mounted = "original";
                });
                assert.equal(await panel.getAttribute("aria-modal"), null);
                assert.equal(await canvas.locator("dialog:modal").count(), 0);
                assert.ok(
                  await panel.evaluate((node) => {
                    const bounds = node.getBoundingClientRect();
                    return bounds.left >= 0 && bounds.right <= window.innerWidth;
                  }),
                  "Filter fields must fit within the canvas",
                );
                if (scenario.disclosure) {
                  for (const dismissal of ["escape", "close", "scrim"]) {
                    await owner.focus();
                    if (dismissal === "escape") await page.keyboard.press("Escape");
                    else if (dismissal === "close")
                      await canvas
                        .getByRole("button", { name: "Close refinement", exact: true })
                        .click();
                    else
                      await canvas
                        .getByRole("button", { name: "Dismiss refinement", exact: true })
                        .click({ position: { x: 2, y: 2 } });
                    await panel.waitFor({ state: "hidden" });
                    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
                    assert.ok(
                      await toggle.evaluate((node) => node === document.activeElement),
                      "Dismissal must restore toggle focus",
                    );
                    await page.keyboard.press("Enter");
                    await owner.waitFor();
                    assert.equal(await owner.inputValue(), "Grace");
                    assert.equal(await owner.getAttribute("data-mounted"), "original");
                  }
                } else {
                  assert.equal(await canvas.locator(".wm-filter-panel-scrim").count(), 0);
                }
                assert.equal(await search.inputValue(), "Architecture");
              } else {
                await canvas
                  .getByRole("heading", {
                    name: "Shared documents and reference materials for the entire organization",
                    level: 1,
                  })
                  .waitFor();
                const action = canvas.getByRole("button", { name: "Create document", exact: true });
                await action.focus();
                assert.ok(await action.evaluate((node) => node === document.activeElement));
                assert.ok(
                  await action.evaluate((node) => {
                    const bounds = node.getBoundingClientRect();
                    return bounds.left >= 0 && bounds.right <= window.innerWidth;
                  }),
                  "Header action must remain within the canvas",
                );
              }
              assert.ok(
                await root.evaluate(
                  () => document.documentElement.scrollWidth <= window.innerWidth,
                ),
                "Responsive canvas must not scroll horizontally",
              );
              assert.deepEqual(errors, [], "Storybook runtime errors");
            } finally {
              await context.close();
            }
          });
        }
      }
    } finally {
      await browser?.close();
      if (server)
        await new Promise((resolve, reject) =>
          server.httpServer.close((error) => (error ? reject(error) : resolve())),
        );
    }
  },
);
