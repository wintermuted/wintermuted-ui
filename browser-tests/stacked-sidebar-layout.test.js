import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

// WCAG 1.4.10: below 769px the sidebar layout stacks, and neither column may be wider than the
// window, whatever the rail's custom widths or the main panel's content (#236, #237).
const css = await Promise.all(
  ["styles/tokens.css", "styles/components/layout.css"].map((file) =>
    readFile(new URL(`../packages/ui-theme/${file}`, import.meta.url), "utf8"),
  ),
);

test("a stacked sidebar layout keeps a wide rail, its main panel and a nowrap nav inside a 320 px window", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 700 } });
    await page.setContent(`<!doctype html><html lang="en"><head><style>${css.join("\n")}
      body { margin: 0; overflow-wrap: anywhere; }</style></head><body>
      <nav class="wm-app-nav wm-app-nav-nowrap" aria-label="Main navigation">
        <a href="#">Overview</a><a href="#">Diagnostics</a><a href="#">Patterns</a><a href="#">Snapshots</a><a href="#">Automation</a>
      </nav>
      <section class="wm-sidebar-layout wm-sidebar-layout-stretch"
        style="--wm-sidebar-aside-width: 390px; --wm-sidebar-aside-min-width: 350px">
        <main class="wm-sidebar-layout-main"><p>Summary</p><div style="inline-size: 500px">Wide content</div></main>
        <aside class="wm-sidebar-layout-aside">A rail set wider than the window, whose text still wraps to fit.</aside>
      </section>
      <section class="wm-sidebar-layout" style="--wm-sidebar-aside-width: 340px">
        <aside class="wm-sidebar-layout-aside">A rail whose minimum falls back to its width</aside>
        <main class="wm-sidebar-layout-main">Main</main>
      </section></body></html>`);
    const layout = await page.evaluate(() => ({
      columns: [...document.querySelectorAll(".wm-sidebar-layout")].flatMap((section) =>
        [...section.children].map((column) => ({
          name: column.className,
          right: column.getBoundingClientRect().right,
          container: section.getBoundingClientRect().right,
        })),
      ),
      links: [...document.querySelectorAll(".wm-app-nav a")].map((link) => {
        const text = document.createRange();
        text.selectNodeContents(link);
        return { top: link.getBoundingClientRect().top, lines: text.getClientRects().length };
      }),
      nav: (({ scrollWidth, clientWidth }) => ({ scrollWidth, clientWidth }))(
        document.querySelector(".wm-app-nav"),
      ),
    }));
    for (const column of layout.columns) {
      assert.ok(
        column.right <= column.container + 0.5,
        `${column.name} ends at ${column.right}, past its layout at ${column.container}`,
      );
    }
    assert.equal(
      new Set(layout.links.map((link) => Math.round(link.top))).size,
      1,
      "nowrap nav links share one row",
    );
    assert.deepEqual(
      layout.links.map((link) => link.lines),
      layout.links.map(() => 1),
      "each nowrap nav link is one line",
    );
    assert.ok(
      layout.nav.scrollWidth > layout.nav.clientWidth,
      "the nav scrolls instead of shrinking its links",
    );
  } finally {
    await browser.close();
  }
});

test(
  "showcase sidebar layouts fit a 320 px window with every table column reachable",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const context = await browser.newContext();
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const page = await context.newPage();
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      for (const width of [320, 360]) {
        await page.setViewportSize({ width, height: 800 });

        await page.goto(`${base}layout-utilities.html`);
        const demo = await page.locator(".layout-utils-demo-frame").evaluate((frame) => {
          const edge = frame.getBoundingClientRect().right;
          const aside = frame.querySelector(".sidebar-layout-aside");
          const links = [...frame.querySelectorAll(".wm-app-nav-nowrap a")];
          const lines = links.map((link) => {
            const text = document.createRange();
            text.selectNodeContents(link);
            return text.getClientRects().length;
          });
          return {
            asideRight: aside.getBoundingClientRect().right,
            edge,
            asideClipped: aside.scrollWidth > aside.clientWidth,
            rows: new Set(links.map((link) => Math.round(link.getBoundingClientRect().top))).size,
            lines: Math.max(...lines),
          };
        });
        assert.ok(
          demo.asideRight <= demo.edge + 0.5,
          `${width}px: the demo's rail ends at ${demo.asideRight}, past its frame at ${demo.edge}`,
        );
        assert.equal(demo.asideClipped, false, `${width}px: the demo's rail text overflows`);
        assert.equal(demo.rows, 1, `${width}px: the demo's nowrap nav links share one row`);
        assert.equal(demo.lines, 1, `${width}px: a demo nav link wraps onto ${demo.lines} lines`);

        await page.goto(`${base}layout-example-sidebar.html`);
        const mock = await page.evaluate(() => {
          const count = document.querySelector(".entry-header-meta").getBoundingClientRect();
          const main = document.querySelector(".sidebar-layout-main").getBoundingClientRect();
          const layout = document.querySelector(".sidebar-layout").getBoundingClientRect();
          return {
            scrollWidth: document.documentElement.scrollWidth,
            count: count.right,
            main: main.right,
            layout: layout.right,
          };
        });
        assert.ok(
          mock.scrollWidth <= width,
          `${width}px: the sidebar mock scrolls sideways to ${mock.scrollWidth}px`,
        );
        assert.ok(mock.count <= width, `${width}px: "29 results" ends at ${mock.count}px`);
        assert.ok(
          mock.main <= mock.layout + 0.5,
          `${width}px: the main panel ends at ${mock.main}, past its layout at ${mock.layout}`,
        );

        // The table scrolls in a named region that stays inside its card's visible box.
        const region = page.getByRole("region", { name: "Recurring candidates" });
        const fit = await region.evaluate((node) => {
          const box = node.getBoundingClientRect(),
            card = node.closest(".wm-card").getBoundingClientRect();
          return (
            box.left >= card.left - 0.5 &&
            box.right <= card.right + 0.5 &&
            node.scrollWidth > node.clientWidth
          );
        });
        assert.equal(fit, true, `${width}px: the table region fits its card and scrolls`);
        await region.focus();
        await page.keyboard.press("ArrowRight");
        await page.waitForFunction(() => document.activeElement.scrollLeft > 0);
        assert.equal(await region.evaluate((node) => node.getAttribute("tabindex")), "0");
      }
      await context.close();
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
