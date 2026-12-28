import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";
import { accessible } from "./accessibility.mjs";

const output = new URL("../../../dist/packages/storybook/", import.meta.url);
// Pages scanned at once; other Storybook suites share the CI runner.
const concurrency = 3;

test(
  "every built story passes the WCAG 2.2 AA axe policy in light and dark themes",
  { timeout: 900000, concurrency },
  async (t) => {
    let server, browser;
    let base = process.env.STORYBOOK_TEST_URL;
    try {
      if (!base) {
        // Serve CI's existing output; this command never builds packages or Storybook.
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
      const request = await browser.newContext();
      let stories;
      try {
        const response = await request.request.get(new URL("index.json", base).href);
        assert.ok(response.ok(), "Local Storybook index must exist");
        stories = Object.values((await response.json()).entries)
          .filter((entry) => entry.type === "story")
          .map((entry) => entry.id);
      } finally {
        await request.close();
      }
      assert.ok(
        stories.length > 100,
        `Expected the full story index, found ${stories.length} stories`,
      );
      t.diagnostic(`Scanning ${stories.length} stories in light and dark themes`);
      const scans = [];
      for (const id of stories) {
        for (const theme of ["light", "dark"]) {
          scans.push(
            t.test(`${id} (${theme})`, { timeout: 60000 }, async () => {
              const context = await browser.newContext();
              try {
                const page = await context.newPage();
                page.setDefaultTimeout(20000);
                const url = new URL("iframe.html", base);
                url.search = new URLSearchParams({
                  id,
                  viewMode: "story",
                  globals: `theme:${theme}`,
                }).toString();
                await page.goto(url.href);
                // Scan after the render, play function and addon checks have settled.
                const phase = await page
                  .waitForFunction(() => {
                    const current = window.__STORYBOOK_PREVIEW__?.currentRender?.phase;
                    return ["finished", "errored", "aborted"].includes(current) && current;
                  })
                  .then((handle) => handle.jsonValue());
                assert.equal(phase, "finished", `${id} did not render`);
                // A story can pin its own theme global, which overrides the requested one.
                const rendered = await page.locator("html").getAttribute("data-theme");
                assert.ok(["light", "dark"].includes(rendered), `${id} has no document theme`);
                await accessible(
                  page,
                  rendered === theme ? theme : `${rendered} (pinned by the story)`,
                );
              } finally {
                await context.close();
              }
            }),
          );
        }
      }
      await Promise.all(scans);
    } finally {
      await browser?.close();
      if (server)
        await new Promise((resolve, reject) =>
          server.httpServer.close((error) => (error ? reject(error) : resolve())),
        );
    }
  },
);
