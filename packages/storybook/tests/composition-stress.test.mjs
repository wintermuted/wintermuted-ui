import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";
import { accessible } from "./accessibility.mjs";

async function focused(locator) {
  assert.ok(
    await locator.evaluate((node) => node === document.activeElement),
    "Expected focus on surviving opener",
  );
}

async function fits(page, root) {
  const bounds = await root.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    const controls = [...node.querySelectorAll("h3, p, label, input, button")]
      .filter(
        (control) =>
          control.getClientRects().length &&
          !control.closest(".wm-table-responsive, dialog, .wm-popover"),
      )
      .map((control) => {
        const box = control.getBoundingClientRect();
        return {
          text: control.textContent,
          left: box.left,
          right: box.right,
          clipped:
            !(control instanceof HTMLInputElement) && control.scrollWidth > control.clientWidth + 1,
        };
      });
    return { left: rect.left, right: rect.right, width: rect.width, controls };
  });
  assert.ok(bounds.left >= -1 && bounds.right <= (await page.evaluate(() => innerWidth)) + 1);
  assert.deepEqual(
    bounds.controls.filter(
      (control) =>
        control.left < bounds.left - 1 || control.right > bounds.right + 1 || control.clipped,
    ),
    [],
    "Non-table content must fit the composition container",
  );
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    "Only the table may scroll horizontally, not the document",
  );
  return bounds.width;
}

async function overlayFits(locator, page) {
  const bounds = await locator.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
  });
  const viewport = page.viewportSize();
  assert.ok(
    bounds.left >= -1 &&
      bounds.right <= viewport.width + 1 &&
      bounds.top >= -1 &&
      bounds.bottom <= viewport.height + 1,
    JSON.stringify(bounds),
  );
}

async function review(page) {
  const opener = page.getByRole("button", { name: "Review workspace", exact: true });
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Review shared workspace", exact: true });
  await dialog.waitFor();
  assert.ok(await dialog.evaluate((node) => node.matches(":modal")));
  await overlayFits(dialog, page);
  const close = dialog.getByRole("button", { name: "Close dialog", exact: true });
  await focused(close);
  await page.keyboard.press("Shift+Tab");
  await focused(dialog.getByRole("button", { name: "Edit review note", exact: true }));
  await page.keyboard.press("Tab");
  await focused(close);
  await page
    .getByRole("textbox", { name: "Review workspace name", exact: true })
    .fill("Retained workspace draft");
  await accessible(page, "modal with edited workspace");
  const edit = dialog.getByRole("button", { name: "Edit review note", exact: true });
  await edit.focus();
  await page.keyboard.press("Enter");
  const note = page.getByRole("textbox", { name: "Review note", exact: true });
  await focused(note);
  await note.fill("Retained multiline review\nSecond line");
  const checklist = page.getByRole("button", { name: "Review checklist", exact: true });
  await checklist.focus();
  await page.keyboard.press("Enter");
  const check = page.getByRole("checkbox", {
    name: "Translated labels and invoice totals have been reviewed",
    exact: true,
  });
  await check.focus();
  await page.keyboard.press("Space");
  assert.equal(await check.isChecked(), true);
  assert.equal(await page.locator(":popover-open").count(), 2);
  for (const overlay of await page.locator(":popover-open").all()) await overlayFits(overlay, page);
  await accessible(page, "two edited popovers inside modal");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(":popover-open").count(), 1);
  await focused(checklist);
  assert.ok(await dialog.isVisible());
  await accessible(page, "note survives checklist dismissal");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(":popover-open").count(), 0);
  await focused(edit);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await focused(opener);
  await page.keyboard.press("Enter");
  await dialog.waitFor();
  assert.equal(
    await page.getByRole("textbox", { name: "Review workspace name", exact: true }).inputValue(),
    "Retained workspace draft",
  );
  await edit.click();
  assert.equal(await note.inputValue(), "Retained multiline review\nSecond line");
  await checklist.click();
  assert.equal(await check.isChecked(), true);
  const save = page.getByRole("button", { name: "Save review note", exact: true });
  await check.focus();
  await page.keyboard.press("Tab");
  await focused(save);
  assert.equal(
    await page.locator(":popover-open").count(),
    1,
    "Tab leaves the non-modal checklist without trapping focus",
  );
  await save.focus();
  await page.keyboard.press("Enter");
  assert.equal(await save.isDisabled(), true);
  await page.getByRole("status").filter({ hasText: "Review note saved locally." }).waitFor();
  await accessible(page, "saved review note");
  await note.focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await focused(opener);
  await page
    .getByRole("status")
    .filter({ hasText: "Saved review note: Retained multiline review" })
    .waitFor();
  await accessible(page, "returned to reconciled workspace");
}

test(
  "composition stress keeps narrow, dense and nested workflows usable",
  { timeout: 180000 },
  async (t) => {
    let server, browser;
    let base = process.env.STORYBOOK_TEST_URL;
    try {
      if (!base) {
        const output = new URL("../../../dist/packages/storybook/", import.meta.url);
        await access(new URL("iframe.html", output));
        await access(new URL("index.json", output));
        server = await preview({
          configFile: false,
          build: { outDir: fileURLToPath(output) },
          preview: { host: "127.0.0.1", port: 0, open: false },
        });
        base = `http://127.0.0.1:${server.httpServer.address().port}/`;
      }
      assert.ok(base.endsWith("/"), "STORYBOOK_TEST_URL must have a trailing slash");
      browser = await chromium.launch();
      for (const theme of ["light", "dark"]) {
        let defaultMetrics;
        for (const [story, width] of [
          ["narrow-container", 1280],
          ["dense-layout", 1280],
          ["nested-overlays", 320],
        ]) {
          await t.test(`${theme} ${story} at ${width}px`, async () => {
            const context = await browser.newContext({ viewport: { width, height: 900 } });
            try {
              const page = await context.newPage();
              page.setDefaultTimeout(10000);
              const errors = [];
              page.on("pageerror", (error) => errors.push(error.message));
              const id = `recipes-content-stress--${story}`;
              const response = await context.request.get(new URL("index.json", base).href);
              assert.ok(response.ok(), "Storybook index must exist");
              assert.equal((await response.json()).entries[id]?.type, "story", `Missing ${id}`);
              const url = new URL("iframe.html", base);
              url.search = new URLSearchParams({
                id,
                viewMode: "story",
                globals: `theme:${theme}`,
              }).toString();
              await page.goto(url.href);
              await page.locator(`html[data-theme="${theme}"]`).waitFor({ state: "attached" });
              const workspace = page.getByRole("region", {
                name: "Composition stress workspace",
                exact: true,
              });
              await workspace.waitFor();
              const containerWidth = await fits(page, workspace);
              if (story === "narrow-container")
                assert.ok(
                  Math.abs(containerWidth - 320) <= 1,
                  "Measure a 320px container in a real 1280px viewport",
                );
              assert.equal(
                await workspace.getAttribute("data-density"),
                story === "narrow-container" ? "default" : "compact",
              );
              const metrics = await workspace.evaluate((root) => ({
                cellPadding: parseFloat(
                  getComputedStyle(root.querySelector("td")).paddingBlockStart,
                ),
                inputFont: getComputedStyle(root.querySelector("input")).fontSize,
                buttonFont: getComputedStyle(root.querySelector("button")).fontSize,
              }));
              if (story === "narrow-container") defaultMetrics = metrics;
              else {
                assert.ok(
                  metrics.cellPadding < defaultMetrics.cellPadding,
                  "Canonical compact density actually reduces cell spacing",
                );
                assert.equal(
                  metrics.inputFont,
                  defaultMetrics.inputFont,
                  "Density must not shrink input text",
                );
                assert.equal(
                  metrics.buttonFont,
                  defaultMetrics.buttonFont,
                  "Density must not shrink button text",
                );
              }
              assert.equal(await workspace.locator("tbody tr").count(), 12);
              const search = page.getByRole("searchbox", {
                name: "Search reconciliation records",
                exact: true,
              });
              await search.fill("Record 12");
              await workspace
                .getByRole("status")
                .filter({ hasText: "1 invoice available" })
                .waitFor();
              assert.equal(await workspace.locator("tbody tr").count(), 1);
              await accessible(page, "filtered reconciliation");
              await search.fill("Missing record");
              await workspace
                .getByRole("status")
                .filter({ hasText: "0 invoices available" })
                .waitFor();
              await workspace.getByText("No invoices available.", { exact: true }).waitFor();
              await accessible(page, "empty reconciliation");
              await workspace
                .getByRole("button", { name: "Clear record search", exact: true })
                .focus();
              await page.keyboard.press("Enter");
              await workspace
                .getByRole("status")
                .filter({ hasText: "12 invoices available" })
                .waitFor();
              const table = workspace.getByRole("region", {
                name: "Workspace invoices",
                exact: true,
              });
              if (story !== "dense-layout") {
                assert.ok(await table.evaluate((node) => node.scrollWidth > node.clientWidth));
                await table.focus();
                await page.keyboard.press("ArrowRight");
                await page.waitForFunction(
                  () => document.querySelector(".wm-table-responsive").scrollLeft > 0,
                );
              }
              await workspace.getByRole("button", { name: "Total", exact: true }).focus();
              await page.keyboard.press("Enter");
              assert.equal(await workspace.locator("tbody td").first().textContent(), "$85.50");
              await workspace
                .getByRole("button", { name: "Sort total descending", exact: true })
                .focus();
              await page.keyboard.press("Enter");
              assert.equal(await workspace.locator("tbody td").first().textContent(), "$240.00");
              await fits(page, workspace);
              await accessible(page, "sorted dense table");
              await review(page);
              assert.deepEqual(errors, [], "No Storybook runtime errors");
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
