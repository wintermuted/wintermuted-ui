import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";
import { accessible as scanAccessibility } from "./accessibility.mjs";

const output = new URL("../../../dist/packages/storybook/", import.meta.url);

async function accessible(page, state = "completed CSS-only example") {
  await scanAccessibility(page, state);
}

async function canonicalColor(locator, property, token) {
  const colors = await locator.evaluate(
    (node, { property, token }) => {
      const reference = document.createElement("span");
      reference.style.color = `var(${token})`;
      node.append(reference);
      const expected = getComputedStyle(reference).color;
      reference.remove();
      return { actual: getComputedStyle(node)[property], expected };
    },
    { property, token },
  );
  assert.equal(colors.actual, colors.expected, `${property} must resolve ${token}`);
}

const checks = [
  {
    id: "css-tags--metadata",
    async run(page) {
      const tag = page.getByText("TypeScript", { exact: true });
      await canonicalColor(tag, "borderTopColor", "--wm-color-border");
      await canonicalColor(tag, "backgroundColor", "--wm-color-surface-muted");
      await canonicalColor(
        page.getByText("Design system", { exact: true }),
        "color",
        "--wm-color-accent",
      );
    },
  },
  {
    id: "css-tags--linked-reference",
    async run(page) {
      const link = page.getByRole("link", { name: "Tags integration guide" });
      await page.keyboard.press("Tab");
      assert.ok(await link.evaluate((node) => node === document.activeElement));
      assert.equal(await link.getAttribute("href"), "../showcase/tags.html");
      assert.equal(await link.getAttribute("target"), "_parent");
      await canonicalColor(link, "backgroundColor", "--wm-color-accent-soft");
    },
  },
  {
    id: "css-empty-state--first-use",
    async run(page) {
      const section = page.getByRole("region", { name: "No subscriptions yet" });
      assert.equal(await section.evaluate((node) => getComputedStyle(node).display), "flex");
      assert.equal(await section.evaluate((node) => getComputedStyle(node).textAlign), "center");
      await canonicalColor(section.getByRole("heading"), "color", "--wm-color-text-secondary");
    },
  },
  {
    id: "css-empty-state--no-results",
    async run(page) {
      const input = page.getByRole("searchbox", { name: "Document search" });
      const reset = page.getByRole("button", { name: "Clear search" });
      await page.getByRole("region", { name: "No matching documents" }).waitFor();
      await accessible(page, "no-results empty state");
      await page.keyboard.press("Tab");
      assert.ok(await input.evaluate((node) => node === document.activeElement));
      await page.keyboard.press("Tab");
      assert.ok(await reset.evaluate((node) => node === document.activeElement));
      await page.keyboard.press("Enter");
      assert.equal(await input.inputValue(), "", "Application reset clears the controlled query");
      await page.getByRole("list", { name: "Documents" }).waitFor();
      assert.equal(await page.getByRole("status").textContent(), "1 document found");
      assert.ok(await reset.evaluate((node) => node === document.activeElement));
      await accessible(page, "recovered document list");
      await input.fill("Unmatched");
      await page.getByRole("region", { name: "No matching documents" }).waitFor();
      assert.equal(await page.getByRole("status").textContent(), "0 documents found");
    },
  },
  ...["playground", "multiline"].map((name) => ({
    id: `css-code-block--${name}`,
    async run(page) {
      const pre = page.locator("pre.code-block");
      const source = await pre.textContent();
      const language = name === "multiline" ? "css" : "html";
      assert.equal(
        await page
          .locator(".code-sample")
          .evaluate((node) => getComputedStyle(node, "::before").content),
        `"${language}"`,
      );
      await canonicalColor(pre, "backgroundColor", "--wm-color-bg");
      assert.equal(await pre.evaluate((node) => getComputedStyle(node).overflowX), "auto");
      await page.evaluate(() => {
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: (text) => {
              window.wmCopyCalls = (window.wmCopyCalls ?? 0) + 1;
              return new Promise((resolve) => {
                window.wmFinishCopy = () => {
                  window.wmCopiedCode = text;
                  resolve();
                };
              });
            },
          },
        });
      });
      await page.getByRole("button", { name: "Copy code", exact: true }).waitFor();
      const copy = page.locator("button.code-copy-btn");
      await page.keyboard.press("Tab");
      assert.ok(await copy.evaluate((node) => node === document.activeElement));
      await page.keyboard.press("Enter");
      await page.locator('.code-copy-btn[aria-disabled="true"]').waitFor();
      await page.getByRole("button", { name: "Copying code", exact: true }).waitFor();
      assert.ok(
        await copy.evaluate((node) => node === document.activeElement),
        "Pending copy retains keyboard focus",
      );
      await accessible(page, "pending copy with retained focus");
      await page.keyboard.press("Enter");
      assert.equal(
        await page.evaluate(() => window.wmCopyCalls),
        1,
        "Pending copy rejects duplicate activation",
      );
      await page.evaluate(() => window.wmFinishCopy());
      await page.getByRole("status").filter({ hasText: "Code copied." }).waitFor();
      await accessible(page, "copied code feedback");
      assert.equal(await page.evaluate(() => window.wmCopiedCode), source);
      await page.evaluate(() => {
        navigator.clipboard.writeText = async () => {
          throw new Error("Permission denied");
        };
      });
      await page.keyboard.press("Enter");
      await page.getByRole("status").filter({ hasText: "Copy failed." }).waitFor();
      assert.ok(await copy.isEnabled(), "Failed copies must permit retry");
      await accessible(page, "failed copy with retry available");
      await page.evaluate(() => {
        navigator.clipboard.writeText = async (text) => {
          window.wmCopiedCode = text;
        };
      });
      await page.keyboard.press("Enter");
      await page.getByRole("status").filter({ hasText: "Code copied." }).waitFor();
      await accessible(page, "successful copy retry");
      await page.evaluate(() => {
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
      });
      await page.keyboard.press("Enter");
      await page.getByRole("status").filter({ hasText: "Clipboard unavailable." }).waitFor();
      await accessible(page, "clipboard unavailable with manual-copy guidance");
    },
  })),
];

test(
  "CSS-only stories use real theme CSS and accessible native behavior in both themes",
  { timeout: 120000 },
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
      assert.ok(base.endsWith("/"), "STORYBOOK_TEST_URL requires a trailing slash");
      browser = await chromium.launch();
      for (const theme of ["light", "dark"]) {
        for (const check of checks) {
          await t.test(`${check.id} (${theme})`, { timeout: 45000 }, async () => {
            const context = await browser.newContext();
            try {
              const page = await context.newPage();
              page.setDefaultTimeout(5000);
              page.setDefaultNavigationTimeout(30000);
              const errors = [];
              page.on("pageerror", (error) => errors.push(error.message));
              const url = new URL("iframe.html", base);
              url.search = new URLSearchParams({
                id: check.id,
                viewMode: "story",
                globals: `theme:${theme}`,
              }).toString();
              await page.goto(url.href);
              await page.locator(`html[data-theme="${theme}"]`).waitFor({ state: "attached" });
              await page.locator("#storybook-root > .wm-storybook-preview").waitFor();
              await check.run(page);
              await accessible(page);
              assert.deepEqual(errors, [], "CSS story runtime errors");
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
