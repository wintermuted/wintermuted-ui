import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";
import { SET_CURRENT_STORY } from "storybook/internal/core-events";
import { accessible as scanAccessibility } from "./accessibility.mjs";

const output = new URL("../../../dist/packages/storybook/", import.meta.url);
const longCopy = "recipes-content-stress--long-copy";
const enlarged = "recipes-content-stress--enlarged-rem-text";
const large = "recipes-content-stress--large-library";
const empty = "recipes-composition--empty-list";
const nameLabel = "Ausfuehrlicher Name der gemeinsam genutzten Dokumentensammlung";
const saveLabel = "Aenderungen an der Dokumentensammlung lokal speichern";

async function accessible(page) {
  await scanAccessibility(page, "content stress observable state");
}

async function fits(page) {
  const overflow = await page.locator("#storybook-root").evaluate((root) => {
    const width = window.innerWidth;
    const offenders = [
      ...root.querySelectorAll("h1, p, label, .wm-field-hint, input, textarea, button, li"),
    ]
      .filter((node) => node.getClientRects().length)
      .filter((node) => {
        const rect = node.getBoundingClientRect();
        return (
          rect.left < -1 ||
          rect.right > width + 1 ||
          (!(node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) &&
            node.scrollWidth > node.clientWidth + 1)
        );
      })
      .map((node) => ({
        tag: node.tagName,
        text: node.textContent,
        width: node.clientWidth,
        scrollWidth: node.scrollWidth,
      }));
    return { viewport: width, document: document.documentElement.scrollWidth, offenders };
  });
  assert.ok(
    overflow.document <= overflow.viewport + 1,
    `Document overflow: ${JSON.stringify(overflow)}`,
  );
  assert.deepEqual(
    overflow.offenders,
    [],
    "Content and controls must fit without clipping or horizontal overflow",
  );
}

async function fontSizes(page) {
  return page
    .locator("#storybook-root")
    .evaluate((root) =>
      Object.fromEntries(
        ["h1", "label", "input", ".wm-field-hint", "button[type=submit]"].map((selector) => [
          selector,
          parseFloat(getComputedStyle(root.querySelector(selector)).fontSize),
        ]),
      ),
    );
}

async function editLongCopy(page) {
  const input = page.getByRole("textbox", { name: nameLabel, exact: true });
  await input.fill("Beibehaltene Beispielaenderung");
  const hint = await input.getAttribute("aria-describedby");
  assert.ok(hint, "Long hint must remain associated with the input");
  assert.match(await page.locator(`[id="${hint}"]`).textContent(), /keine Daten an einen Server/);
  assert.equal(
    await page.locator(`label[for="${await input.getAttribute("id")}"]`).textContent(),
    nameLabel,
  );
  await input.focus();
  await page.keyboard.press("Tab");
  const notes = page.getByRole("textbox", {
    name: "Zusaetzliche Hinweise fuer die beteiligten Arbeitsgruppen",
    exact: true,
  });
  assert.ok(await notes.evaluate((node) => node === document.activeElement));
  await notes.fill("Mehrzeilige Notiz\nBleibt erhalten");
  await page.keyboard.press("Tab");
  const checkbox = page.getByRole("checkbox");
  assert.ok(await checkbox.evaluate((node) => node === document.activeElement));
  await page.keyboard.press("Space");
  assert.equal(await checkbox.isChecked(), false);
  await page.keyboard.press("Tab");
  const save = page.getByRole("button", { name: saveLabel, exact: true });
  assert.ok(await save.evaluate((node) => node === document.activeElement));
  await page.keyboard.press("Enter");
  await page.getByRole("status").filter({ hasText: "wurden lokal gespeichert" }).waitFor();
  assert.equal(await input.inputValue(), "Beibehaltene Beispielaenderung");
  assert.equal(await notes.inputValue(), "Mehrzeilige Notiz\nBleibt erhalten");
  assert.equal(await checkbox.isChecked(), false);
  const saveBounds = await save.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, viewport: window.innerHeight };
  });
  // Native scrolling rounds scroll offsets while layout rectangles retain subpixel edges.
  assert.ok(
    saveBounds.top >= -1 && saveBounds.bottom <= saveBounds.viewport + 1,
    `Keyboard must scroll the save action into view: ${JSON.stringify(saveBounds)}`,
  );
  await fits(page);
  await accessible(page);
}

test(
  "content stress retains reflow, enlarged text and bounded dataset usability",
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
        "STORYBOOK_TEST_URL must include its base path and trailing slash",
      );
      browser = await chromium.launch();
      for (const theme of ["light", "dark"]) {
        await t.test(theme, async () => {
          const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
          try {
            const page = await context.newPage();
            page.setDefaultTimeout(10000);
            const errors = [];
            page.on("pageerror", (error) => errors.push(error.message));
            const indexResponse = await context.request.get(new URL("index.json", base).href);
            assert.ok(indexResponse.ok(), "Storybook index must exist");
            const index = await indexResponse.json();
            async function open(id) {
              assert.equal(index.entries[id]?.type, "story", `Missing story ${id}`);
              const url = new URL("iframe.html", base);
              url.search = new URLSearchParams({
                id,
                viewMode: "story",
                globals: `theme:${theme}`,
              }).toString();
              await page.goto(url.href);
              await page.locator(`html[data-theme="${theme}"]`).waitFor({ state: "attached" });
              await page.locator("#storybook-root > *").waitFor();
            }

            await open(longCopy);
            await page.getByRole("textbox", { name: nameLabel, exact: true }).waitFor();
            const original = await fontSizes(page);
            assert.equal(
              await page.locator("html").evaluate((node) => getComputedStyle(node).fontSize),
              "16px",
            );
            await fits(page);
            await page.setViewportSize({ width: 320, height: 900 });
            assert.equal(
              await page.evaluate(() => innerWidth),
              320,
              "Actual CSS viewport, not a constrained wrapper",
            );
            await editLongCopy(page);

            await page.setViewportSize({ width: 1280, height: 900 });
            await open(enlarged);
            await page.waitForFunction(
              () => getComputedStyle(document.documentElement).fontSize === "32px",
            );
            const scaled = await fontSizes(page);
            for (const selector of Object.keys(original)) {
              assert.ok(
                Math.abs(scaled[selector] / original[selector] - 2) < 0.01,
                `${selector} must actually double: ${original[selector]}px -> ${scaled[selector]}px`,
              );
            }
            await editLongCopy(page);
            await open(enlarged);
            // Exercise a fractional edge independently of host font metrics.
            await page.addStyleTag({
              content: `
            :root { --wm-font-sans: Arial, sans-serif; }
            .wm-storybook-preview { padding-block-start: calc(var(--wm-space-4) + 0.4px); }
          `,
            });
            await editLongCopy(page);
            // Switch within the same document: navigation/reload would hide a leaked root-font override.
            await page.evaluate(
              ({ event, storyId }) =>
                window.__STORYBOOK_ADDONS_CHANNEL__.emit(event, { storyId, viewMode: "story" }),
              { event: SET_CURRENT_STORY, storyId: longCopy },
            );
            await page.waitForFunction(
              () => getComputedStyle(document.documentElement).fontSize === "16px",
            );
            assert.equal(
              await page.getByRole("textbox", { name: nameLabel, exact: true }).inputValue(),
              "Gemeinsame Dokumentation",
            );

            await page.setViewportSize({ width: 320, height: 900 });
            await open(large);
            const library = page.getByRole("region", { name: "Document library" });
            const search = page.getByRole("searchbox", { name: "Search documents", exact: true });
            const status = page.getByRole("status");
            await status.filter({ hasText: "200 documents found" }).waitFor();
            assert.equal(await library.getByRole("listitem").count(), 200);
            await fits(page);
            await page.getByRole("button", { name: "Show filters", exact: true }).focus();
            await page.keyboard.press("Enter");
            const guides = page.getByRole("checkbox", { name: "Guides 100", exact: true });
            await guides.focus();
            await page.keyboard.press("Space");
            assert.equal(await guides.isChecked(), true);
            await status.filter({ hasText: "100 documents found" }).waitFor();
            await fits(page);
            await accessible(page);
            await guides.locator("..").hover();
            await accessible(page);
            await page.keyboard.press("Escape");
            assert.ok(
              await page
                .getByRole("button", { name: "Show filters", exact: true })
                .evaluate((node) => node === document.activeElement),
            );
            await search.fill("Document 200");
            await status.filter({ hasText: "0 documents found" }).waitFor();
            await page.getByText("No matching documents.", { exact: true }).waitFor();
            const clear = page.getByRole("button", {
              name: "Clear search and filters",
              exact: true,
            });
            await clear.focus();
            await page.keyboard.press("Enter");
            await status.filter({ hasText: "200 documents found" }).waitFor();
            await search.fill("Document 200");
            await status.filter({ hasText: "1 document found" }).waitFor();
            assert.equal(await library.getByRole("listitem").count(), 1);
            assert.match(await library.getByRole("listitem").textContent(), /^Document 200/);
            await fits(page);
            await accessible(page);
            await page.getByRole("button", { name: "Show filters", exact: true }).click();
            const unavailable = page.getByRole("checkbox", { name: "Guides 0", exact: true });
            assert.equal(await unavailable.isDisabled(), true);
            const references = page.getByRole("checkbox", { name: "References 1", exact: true });
            assert.equal(await references.isDisabled(), false);
            await references.focus();
            await page.keyboard.press("Space");
            assert.equal(await references.isChecked(), true);
            await accessible(page);

            await open(empty);
            await page.getByText("No matching documents.", { exact: true }).waitFor();
            assert.equal(
              await page.locator("html").evaluate((node) => getComputedStyle(node).fontSize),
              "16px",
            );
            assert.equal(await page.getByRole("listitem").count(), 0);
            assert.equal(
              await page
                .getByRole("button", { name: "Clear search and filters", exact: true })
                .isDisabled(),
              true,
            );
            await search.fill("Nothing");
            await page
              .getByRole("button", { name: "Clear search and filters", exact: true })
              .focus();
            await page.keyboard.press("Enter");
            assert.equal(await search.inputValue(), "");
            await fits(page);
            await accessible(page);
            await page.getByRole("button", { name: "Show filters", exact: true }).click();
            await page.getByText("No categories available.", { exact: true }).waitFor();
            assert.equal(
              await page
                .getByRole("group", { name: "Category", exact: true })
                .getByRole("checkbox")
                .count(),
              0,
            );
            await accessible(page);
            assert.deepEqual(errors, [], "Storybook runtime errors");
          } finally {
            await context.close();
          }
        });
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
