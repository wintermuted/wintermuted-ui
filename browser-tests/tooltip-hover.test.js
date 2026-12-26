import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { externalRequests } from "./helpers/network.js";

// WCAG 1.4.13: someone who moves the pointer from the trigger onto its tooltip, to read or magnify
// it, must find it still open. The right placement leaves a gap between the two (#217).
async function moveOntoTooltips(page, label) {
  for (const name of ["Save draft", "More"]) {
    const trigger = page.getByRole("button", { name, exact: true });
    const anchor = trigger.locator("xpath=..");
    const tooltip = anchor.getByRole("tooltip");
    await page.mouse.move(5, 5);
    await tooltip.waitFor({ state: "hidden" });
    const from = await trigger.boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await tooltip.waitFor({ state: "visible" });
    const to = await tooltip.boundingBox();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 24 });
    assert.equal(
      await tooltip.isVisible(),
      true,
      `${label}: the ${name} tooltip stays open with the pointer on it`,
    );
    assert.equal(
      await page.evaluate(
        ([x, y]) => document.elementFromPoint(x, y)?.getAttribute("role"),
        [to.x + to.width / 2, to.y + to.height / 2],
      ),
      "tooltip",
      `${label}: the pointer is on the ${name} tooltip`,
    );
  }
}

test(
  "the pointer can move from a trigger onto its tooltip in every placement and direction",
  { timeout: 180000 },
  async () => {
    const showcase = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    const fixtures = await createServer({
      configFile: false,
      root: fileURLToPath(new URL("../", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
      logLevel: "warn",
    });
    let browser;
    try {
      await listenTestServer(showcase);
      await listenTestServer(fixtures);
      browser = await chromium.launch({ headless: true });
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      const pages = [
        [
          "CSS demo",
          `http://127.0.0.1:${showcase.httpServer.address().port}/showcase/tooltip.html`,
        ],
        [
          "React Tooltip",
          `http://127.0.0.1:${fixtures.httpServer.address().port}/browser-tests/fixtures/tooltip.html`,
        ],
      ];
      for (const [name, url] of pages) {
        for (const dir of ["ltr", "rtl"]) {
          await page.goto(url);
          await page.getByRole("button", { name: "More", exact: true }).waitFor();
          await page.evaluate((value) => {
            document.documentElement.dir = value;
          }, dir);
          await moveOntoTooltips(page, `${name}, ${dir}`);
        }
      }
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await fixtures.close();
      await showcase.close();
    }
  },
);

// WCAG 1.4.13: a tooltip on a control at the end edge of a column that scrolls must be shown whole,
// not cut off by the column (#241), and stay inside the viewport when its side has no room.
async function assertWholeTooltip(page, name, label) {
  const trigger = page.getByRole("button", { name, exact: true });
  const tooltip = trigger.locator("xpath=..").getByRole("tooltip");
  await page.mouse.move(2, 2);
  await tooltip.waitFor({ state: "hidden" });
  const from = await trigger.boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await tooltip.waitFor({ state: "visible" });
  const box = await tooltip.boundingBox();
  const viewport = page.viewportSize();
  assert.ok(
    box.x >= 0 &&
      box.y >= 0 &&
      box.x + box.width <= viewport.width &&
      box.y + box.height <= viewport.height,
    `${label}: the ${name} tooltip ${JSON.stringify(box)} is inside the viewport`,
  );
  const points = [
    [box.x + 3, box.y + 3],
    [box.x + box.width - 3, box.y + 3],
    [box.x + box.width / 2, box.y + box.height / 2],
    [box.x + 3, box.y + box.height - 3],
    [box.x + box.width - 3, box.y + box.height - 3],
  ];
  const covered = await page.evaluate(
    (list) =>
      list.filter(([x, y]) => !document.elementFromPoint(x, y)?.closest('[role="tooltip"]')),
    points,
  );
  assert.deepEqual(covered, [], `${label}: every part of the ${name} tooltip is shown on top`);
  const overlap =
    box.x < from.x + from.width &&
    from.x < box.x + box.width &&
    box.y < from.y + from.height &&
    from.y < box.y + box.height;
  assert.equal(overlap, false, `${label}: the ${name} tooltip doesn't cover its trigger`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 24 });
  assert.equal(
    await tooltip.isVisible(),
    true,
    `${label}: the ${name} tooltip stays open with the pointer on it`,
  );
}

test(
  "a tooltip at the edge of a scrolling column is shown whole in either direction and width",
  { timeout: 120000 },
  async () => {
    const fixtures = await createServer({
      configFile: false,
      root: fileURLToPath(new URL("../", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
      logLevel: "warn",
    });
    let browser;
    try {
      await listenTestServer(fixtures);
      browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const url = `http://127.0.0.1:${fixtures.httpServer.address().port}/browser-tests/fixtures/tooltip.html`;
      for (const width of [1280, 360]) {
        await page.setViewportSize({ width, height: 800 });
        for (const dir of ["ltr", "rtl"]) {
          await page.goto(url);
          await page.getByRole("button", { name: "Bookmark", exact: true }).waitFor();
          await page.evaluate((value) => {
            document.documentElement.dir = value;
          }, dir);
          for (const name of ["Bookmark", "Map"])
            await assertWholeTooltip(page, name, `${width}px, ${dir}`);
        }
      }
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await fixtures.close();
    }
  },
);

test(
  "a right-placed tooltip follows its trigger when the trigger changes width",
  { timeout: 60000 },
  async () => {
    const fixtures = await createServer({
      configFile: false,
      root: fileURLToPath(new URL("../", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
      logLevel: "warn",
    });
    let browser;
    try {
      await listenTestServer(fixtures);
      browser = await chromium.launch({ headless: true });
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const url = `http://127.0.0.1:${fixtures.httpServer.address().port}/browser-tests/fixtures/tooltip.html`;
      for (const dir of ["ltr", "rtl"]) {
        await page.goto(url);
        const trigger = page.getByRole("button", { name: "Sync", exact: true });
        await trigger.waitFor();
        await page.evaluate((value) => {
          document.documentElement.dir = value;
        }, dir);
        const anchor = page.locator(".wm-tooltip-anchor", {
          has: page.getByRole("button", { name: /^Sync/ }),
        });
        await trigger.focus();
        await anchor.getByRole("tooltip").waitFor();
        // The gap from the trigger's end edge to the tooltip, and the trigger's width.
        const measure = () =>
          anchor.evaluate((node, rtl) => {
            const button = node.querySelector("button").getBoundingClientRect();
            const tip = node.querySelector("[role=tooltip]").getBoundingClientRect();
            return {
              gap: rtl ? button.left - tip.right : tip.left - button.right,
              width: button.width,
            };
          }, dir === "rtl");
        const before = await measure();
        await page.keyboard.press("Enter");
        await page.getByRole("button", { name: "Syncing all saved routes", exact: true }).waitFor();
        await page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        );
        const after = await measure();
        assert.ok(
          after.width > before.width + 50,
          `${dir}: the trigger grows from ${before.width} to ${after.width} px`,
        );
        assert.equal(
          await anchor.getByRole("tooltip").isVisible(),
          true,
          `${dir}: the tooltip stays open`,
        );
        assert.ok(
          Math.abs(after.gap - before.gap) < 0.5,
          `${dir}: the tooltip keeps its ${before.gap} px gap from the grown trigger, not ${after.gap} px`,
        );
      }
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await fixtures.close();
    }
  },
);

// The tooltip is in the top layer and takes the pointer, so one that covers its trigger blocks it.
test(
  "a tooltip never covers its trigger when the sides it prefers have no room",
  { timeout: 120000 },
  async () => {
    const fixtures = await createServer({
      configFile: false,
      root: fileURLToPath(new URL("../", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
      logLevel: "warn",
    });
    let browser;
    try {
      await listenTestServer(fixtures);
      browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const url = `http://127.0.0.1:${fixtures.httpServer.address().port}/browser-tests/fixtures/tooltip.html`;
      const failures = [];
      // A phone, where neither side of the trigger fits the tooltip, and 1280 x 1024 at 400% zoom,
      // where the long tooltips don't fit above or below a trigger in the middle either.
      for (const viewport of [
        { width: 360, height: 800 },
        { width: 320, height: 256 },
      ]) {
        await page.setViewportSize(viewport);
        for (const dir of ["ltr", "rtl"]) {
          await page.goto(url);
          await page.getByRole("button", { name: "Tolls", exact: true }).waitFor();
          await page.evaluate((value) => {
            document.documentElement.dir = value;
          }, dir);
          for (const name of ["Bikes", "Ferries", "Tolls"]) {
            for (const block of ["start", "center", "end"]) {
              const label = `${viewport.width} x ${viewport.height}, ${dir}, ${name} at the ${block}`;
              const trigger = page.getByRole("button", { name, exact: true });
              const tooltip = trigger.locator("xpath=..").getByRole("tooltip");
              // The click below leaves the trigger focused, which keeps its tooltip open.
              await page.keyboard.press("Escape");
              await page.evaluate(() => document.activeElement?.blur());
              await page.mouse.move(1, 1);
              await tooltip.waitFor({ state: "hidden" });
              await trigger.evaluate((node, value) => {
                node.scrollIntoView({ block: value, inline: "nearest" });
                node.addEventListener("click", () => (node.dataset.clicked = "true"), {
                  once: true,
                });
                delete node.dataset.clicked;
              }, block);
              // The anchor is the trigger's box without the 1 px a button lifts on hover.
              const from = await trigger.locator("xpath=..").boundingBox();
              await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
              await tooltip.waitFor({ state: "visible" });
              const box = await tooltip.boundingBox();
              const overlapX =
                Math.min(box.x + box.width, from.x + from.width) - Math.max(box.x, from.x);
              const overlapY =
                Math.min(box.y + box.height, from.y + from.height) - Math.max(box.y, from.y);
              if (overlapX > 0.1 && overlapY > 0.1)
                failures.push(
                  `${label}: covers ${overlapX.toFixed(1)} x ${overlapY.toFixed(1)} px of its trigger`,
                );
              if (box.x < 0 || box.x + box.width > viewport.width)
                failures.push(`${label}: runs past the side of the viewport`);
              const roomAbove = from.y - 8;
              const roomBelow = viewport.height - 8 - (from.y + from.height);
              if (
                Math.max(roomAbove, roomBelow) >= box.height &&
                (box.y < 0 || box.y + box.height > viewport.height)
              )
                failures.push(`${label}: runs off the viewport though a side has room`);
              await page.mouse.down();
              await page.mouse.up();
              if ((await trigger.getAttribute("data-clicked")) !== "true")
                failures.push(`${label}: a click on the trigger doesn't reach it`);
            }
          }
        }
      }
      assert.deepEqual(failures, []);
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await fixtures.close();
    }
  },
);
