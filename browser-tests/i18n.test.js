import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { axeOptions } from "./helpers/axe.js";
import { expectPseudoLocalized, findPseudoLocaleProblems } from "./helpers/pseudo-locale-page.ts";
import { listenTestServer } from "../scripts/vite-test-server.mjs";

// Text-bearing boxes that must grow or wrap rather than let pseudo-localized text spill out.
// Card headers and footers clip what doesn't fit, so they must wrap their actions (#240).
const textBoxes = [
  "button",
  "summary",
  "label",
  ".wm-toast",
  ".wm-ranked-item-header",
  ".wm-checkbox-filter-label",
  ".wm-breadcrumbs li",
  ".wm-dialog-header",
  ".wm-action-disclosure-header",
  ".wm-stepper",
  ".wm-card-header",
  ".wm-card-footer",
].join(", ");

// Toggle groups wrap their buttons onto rows, so the group's clipping never cuts one off (#257).
async function togglesFit(page, label) {
  const cut = await page.locator(".wm-toggle-group-btn").evaluateAll((nodes) =>
    nodes
      .filter((node) => {
        const button = node.getBoundingClientRect();
        const group = node.parentElement.getBoundingClientRect();
        return button.left < group.left - 0.5 || button.right > group.right + 0.5;
      })
      .map((node) => node.textContent),
  );
  assert.deepEqual(cut, [], `${label} toggle buttons are cut off`);
}

async function overflow(page) {
  return page.evaluate((selector) => {
    const boxes = [...document.querySelectorAll(selector)].filter(
      (node) => node.getClientRects().length && !node.closest(".wm-table-responsive, [hidden]"),
    );
    return {
      checked: boxes.length,
      page: document.documentElement.scrollWidth - innerWidth,
      spilled: boxes
        .filter((node) => node.scrollWidth > node.clientWidth + 1)
        .map(
          (node) => `${node.className || node.tagName}: ${node.textContent.trim().slice(0, 40)}`,
        ),
    };
  }, textBoxes);
}

const box = (locator) =>
  locator.evaluate((node) => {
    const { left, right } = node.getBoundingClientRect();
    return { left, right };
  });

// A swatch's title is its hex code, which is never translated and, in an attribute, can't be marked
// translate="no". So a title that holds only a hex code, isolated or not, may stay unlocalized (#291).
const hexCode = /^\u2068?#[\da-f]{6}\u2069?$/i;

// Opens the color picker, so the page check sees its swatches and fields (#291).
async function openColorPicker(page) {
  await page.locator(".wm-color-picker-trigger").evaluate((node) => node.click());
  await page.locator(".wm-color-swatch").first().waitFor();
}

// The page check doesn't look at a field's value, which the browser draws as plain text in the field's
// direction, so this draws it the same way and returns its characters from left to right.
const drawnValue = (locator) =>
  locator.evaluate((field) => {
    const probe = document.createElement("div");
    probe.dir = getComputedStyle(field).direction;
    probe.style.cssText = `position: fixed; white-space: pre; visibility: hidden; font: ${getComputedStyle(field).font}`;
    probe.textContent = field.value;
    document.body.append(probe);
    const chars = [...field.value].map((char, at) => {
      const range = document.createRange();
      range.setStart(probe.firstChild, at);
      range.setEnd(probe.firstChild, at + 1);
      return { char, left: range.getBoundingClientRect().left };
    });
    probe.remove();
    return chars
      .sort((a, b) => a.left - b.left)
      .map(({ char }) => char)
      .join("");
  });

// Values read left to right in a right-to-left page, as they do on their own, so each one's first
// character is at its left: code (#256) and numbers (#283). Code is translate="no" and numbers have no
// letters, so the page check skips both and nothing else checks their order.
const values =
  "code, .wm-stepper-value, .wm-pagination-button, .wm-checkbox-filter-count, .wm-ranked-count";
// With ?dir=rtl, en-XA's 1’234.5 isn't checked: `’` splits a number in right-to-left text, but no
// right-to-left locale groups digits with it, which is why en-Arab groups with a narrow no-break space.
async function valuesReadLeftToRight(page, label, numbers = true) {
  const found = await page.locator(numbers ? values : "code").evaluateAll((nodes) =>
    nodes.flatMap((node) => {
      const code = node.matches("code");
      const tokens = [];
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        const left = (offset) => {
          const range = document.createRange();
          range.setStart(text, offset);
          range.setEnd(text, offset + 1);
          return range.getBoundingClientRect();
        };
        // A number with its group and decimal separators, such as 1’234.5, 1 234.5 or ١٬٢٣٤٫٥.
        const pattern = code ? /.+/g : /[\d٠-٩][\d٠-٩’.,\u202F٫٬]*[\d٠-٩]/g;
        for (const { 0: value, index } of text.data.matchAll(pattern)) {
          const first = left(index);
          const last = left(index + value.length - 1);
          if (first.width && last.width)
            tokens.push({ code, value, first: first.left, last: last.left });
        }
      }
      return tokens;
    }),
  );
  assert.equal(found.filter(({ code }) => code).length, 3);
  if (numbers) assert.ok(found.length >= 8, `${label} checked only ${found.length} values`);
  for (const { value, first, last } of found)
    assert.ok(first < last, `${label} ${value} reads left to right`);
}

// Lightning CSS versions are major << 16 | minor << 8. These match Vite's default build target
// (baseline-widely-available), the supported floor in docs/adr/0020-follow-dir-in-theme-css.md.
const version = (major, minor = 0) => (major << 16) | (minor << 8);
const consumerTargets = {
  chrome: version(111),
  edge: version(111),
  firefox: version(114),
  safari: version(16, 4),
  ios_saf: version(16, 4),
};

test(
  "components keep pseudo-localized long text inside their boxes, mirror right to left and format for the locale",
  { timeout: 120000 },
  async () => {
    const server = await createServer({
      configFile: false,
      root: fileURLToPath(new URL("../", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
      // Serve the theme as a consumer build compiles it, so a lowered :dir() can't hide behind native support.
      css: { transformer: "lightningcss", lightningcss: { targets: consumerTargets } },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch();
      const page = await browser.newPage();
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const base = `http://127.0.0.1:${server.httpServer.address().port}/browser-tests/fixtures/i18n.html`;
      const axe = await readFile(
        createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
        "utf8",
      );

      // English labels can be too long for 320px as well (#257).
      await page.setViewportSize({ width: 320, height: 900 });
      await page.goto(base);
      await page.locator(".wm-toast").waitFor();
      const english = await overflow(page);
      assert.ok(english.page <= 0, `en 320px page scrolls sideways by ${english.page}px`);
      await togglesFit(page, "en 320px");
      // Counts over 1,000 are grouped for the locale, not shown as 1234 (#285).
      const facetCount = () => page.locator(".wm-checkbox-filter-count").first().textContent();
      assert.equal(await facetCount(), "1,234");

      for (const [query, direction] of [
        ["lng=en-XA", "ltr"],
        ["lng=en-Arab", "rtl"],
        ["lng=en-XA&dir=rtl", "rtl"],
      ]) {
        const rtl = direction === "rtl";
        await page.goto(`${base}?${query}`);
        assert.equal(await page.locator("html").getAttribute("dir"), direction);
        await page.locator(".wm-toast").waitFor();
        // en-Arab groups with a narrow no-break space, which keeps a number together in right-to-left text.
        const thousands = query === "lng=en-Arab" ? "1\u202F234" : "1’234";
        assert.equal(
          await page.locator(".wm-stepper-value").textContent(),
          `${thousands}.5`,
          `${query} stepper formats for the pseudo-locale`,
        );
        assert.equal(
          await facetCount(),
          thousands,
          `${query} facet count formats for the pseudo-locale`,
        );
        for (const width of [1280, 320]) {
          await page.setViewportSize({ width, height: 900 });
          const result = await overflow(page);
          assert.ok(result.checked >= 20, `Only ${result.checked} text boxes were checked`);
          assert.ok(
            result.page <= 0,
            `${query} ${width}px page scrolls sideways by ${result.page}px`,
          );
          assert.deepEqual(result.spilled, [], `${query} ${width}px text spills out of its box`);
          await togglesFit(page, `${query} ${width}px`);
        }
        // WCAG 1.4.12 text spacing widens every word, and a card clips what doesn't fit, so its header
        // and footer must still wrap their actions at 320px (#240).
        const spacing = await page.addStyleTag({
          content: `* { line-height: 1.5 !important;
        letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-block-end: 2em !important; }`,
        });
        assert.deepEqual(
          await page
            .locator(".wm-card-header, .wm-card-footer")
            .evaluateAll((nodes) =>
              nodes
                .filter((node) => node.scrollWidth > node.clientWidth + 1)
                .map((node) => `${node.className}: ${node.scrollWidth - node.clientWidth}px`),
            ),
          [],
          `${query} 320px card content is cut off with text spacing`,
        );
        await spacing.evaluate((node) => node.remove());
        await page.setViewportSize({ width: 1280, height: 900 });

        const toast = await box(page.locator(".wm-toast"));
        assert.ok(
          Math.abs(toast.left - (1280 - toast.right)) <= 1,
          `${query} toast is centered: ${JSON.stringify(toast)}`,
        );
        const message = await box(page.locator(".wm-toast > span"));
        const dismiss = await box(page.locator(".wm-toast-dismiss"));
        assert.ok(
          rtl ? dismiss.right <= message.left : dismiss.left >= message.right,
          `${query} toast dismiss is at the inline end`,
        );

        const pagination = page.locator(".wm-pagination");
        const previous = await box(pagination.locator(".wm-pagination-button").first());
        const next = await box(pagination.locator(".wm-pagination-button").last());
        assert.equal(
          previous.left > next.left,
          rtl,
          `${query} previous page is at the inline start`,
        );
        const chevron = await pagination
          .locator(".wm-pagination-icon")
          .first()
          .evaluate((node) => getComputedStyle(node).transform);
        assert.equal(chevron, rtl ? "matrix(-1, 0, 0, -1, 0, 0)" : "none");

        const mirrored = rtl ? "-1 1" : "none";
        assert.equal(
          await page
            .locator(".wm-action-disclosure-indicator")
            .evaluate((node) => getComputedStyle(node).scale),
          mirrored,
        );
        assert.equal(
          await page
            .locator(".wm-gallery-lightbox-nav-icon")
            .evaluate((node) => getComputedStyle(node).scale),
          mirrored,
        );

        const sample = page.locator(".code-sample");
        const copy = await box(sample.locator(".code-copy-btn"));
        const frame = await box(sample);
        assert.ok(
          Math.abs(rtl ? copy.left - frame.left : frame.right - copy.right) <= 1,
          `${query} copy button is at the inline end`,
        );
        await valuesReadLeftToRight(page, query, query !== "lng=en-XA&dir=rtl");
        const count = await box(page.locator(".wm-checkbox-filter-count").first());
        const name = await box(page.locator(".wm-checkbox-filter-name").first());
        assert.ok(
          rtl ? count.right <= name.left : count.left >= name.right,
          `${query} facet count is at the inline end`,
        );

        const topbar = await box(page.locator(".wm-docs-topbar-inner"));
        const brand = await box(page.locator(".wm-docs-topbar-brand"));
        const actions = await box(page.locator(".wm-docs-topbar-actions"));
        const startGap = rtl ? topbar.right - brand.right : brand.left - topbar.left;
        const endGap = rtl ? actions.left - topbar.left : topbar.right - actions.right;
        assert.ok(
          startGap > 0 && Math.abs(startGap - endGap) <= 1,
          `${query} top bar brand is at the inline start and actions at the inline end: ${startGap} ${endGap}`,
        );
        const version = await page.locator(".wm-docs-topbar-version").evaluate((node) => {
          const style = getComputedStyle(node);
          return {
            chevron: style.backgroundPositionX,
            left: parseFloat(style.paddingLeft),
            right: parseFloat(style.paddingRight),
          };
        });
        assert.equal(
          version.chevron.startsWith("calc(100% -"),
          !rtl,
          `${query} version chevron is at the inline end: ${version.chevron}`,
        );
        assert.ok(
          rtl ? version.left > version.right : version.right > version.left,
          `${query} version padding leaves room for the chevron`,
        );

        const language = page.locator(".wm-language-trigger");
        assert.equal(await language.getAttribute("aria-label"), null);
        const [nameId, valueId] = (await language.getAttribute("aria-labelledby")).split(" ");
        assert.match(
          await page.evaluate((id) => document.getElementById(id).textContent, nameId),
          /Ŀȧƞɠŭȧɠḗ|Language/,
        );
        const endonym = page.locator(`[id="${valueId}"]`);
        assert.equal(await endonym.textContent(), "Español");
        assert.equal(await endonym.getAttribute("lang"), "es");
        assert.equal(await endonym.getAttribute("translate"), "no");
        await language.click();
        assert.equal(
          await page.getByRole("option", { name: "العربية" }).getAttribute("lang"),
          "ar",
        );
        await page.keyboard.press("Escape");

        await page.locator("[data-open-dialog]").click();
        const dialog = page.locator("dialog.wm-dialog");
        const close = dialog.locator(".wm-dialog-header button");
        assert.equal(await close.getAttribute("aria-label"), null);
        const title = await box(dialog.locator("h3"));
        const closeBox = await box(close);
        assert.ok(
          rtl ? closeBox.right <= title.left : closeBox.left >= title.right,
          `${query} dialog close is at the inline end`,
        );
        for (const width of [1280, 320]) {
          await page.setViewportSize({ width, height: 900 });
          assert.deepEqual(
            (await overflow(page)).spilled,
            [],
            `${query} ${width}px dialog text spills out of its box`,
          );
        }
        await close.click();
        await dialog.waitFor({ state: "hidden" });

        await page.addScriptTag({ content: axe });
        const violations = await page.evaluate(
          async (options) =>
            (await window.axe.run(document, options)).violations.map(
              ({ id, nodes }) => `${id}: ${nodes.length}`,
            ),
          axeOptions,
        );
        assert.deepEqual(violations, [], `${query} axe violations`);
      }

      // The wintermuted i18n standard's page check: no unlocalized text, the right lang and dir, and
      // no sideways scrolling. LanguageSelector marks its endonyms translate="no", which the check skips.
      // The color picker is open, so the check covers its panel too.
      for (const locale of ["en-XA", "en-Arab"]) {
        for (const width of [1280, 320]) {
          await page.setViewportSize({ width, height: 900 });
          await expectPseudoLocalized(page, base, {
            locale,
            allow: [hexCode],
            ready: async (ready) => {
              await ready.locator(".wm-toast").waitFor();
              await openColorPicker(ready);
            },
          });
        }
      }

      // In en-Arab the page check also fails a value drawn in a different order from how it reads on its
      // own, and a main-content container that scrolls sideways or cuts content off. The toast, the
      // dialog title and the color picker's swatch titles hold values, so check with the dialog and the
      // picker open. With ?bare the fixture's values aren't isolated, and the check must report both, or
      // it isn't comparing the values the components draw (#289). The picker isolates its own (#291).
      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 900 });
        for (const bare of [false, true]) {
          await page.goto(`${base}?lng=en-Arab${bare ? "&bare" : ""}`);
          await page.locator(".wm-toast").waitFor();
          await openColorPicker(page);
          await page.locator("[data-open-dialog]").evaluate((node) => node.click());
          await page.locator("dialog.wm-dialog").waitFor();
          const problems = await findPseudoLocaleProblems(page, {
            locale: "en-Arab",
            allow: [hexCode],
          });
          const moved = bare ? ["#design-team", "~/plans/q3.md"] : [];
          assert.deepEqual(
            problems.map((problem) => /moves "([^"]+)"/.exec(problem)?.[1] ?? problem).sort(),
            moved,
            `en-Arab ${width}px${bare ? " without isolation" : ""} page check`,
          );
          assert.equal(
            await drawnValue(page.locator(".wm-color-hex-input")),
            "#f97316",
            `en-Arab ${width}px hex field reads left to right`,
          );
        }
      }

      await page.goto(`${base}?lng=ar-EG&dir=rtl`);
      await page.locator(".wm-toast").waitFor();
      assert.equal(await page.locator('.wm-pagination [aria-current="page"]').textContent(), "٥");
      assert.equal(await page.locator(".wm-stepper-value").textContent(), "١٬٢٣٤٫٥");
      assert.equal(await facetCount(), "١٬٢٣٤");
      await valuesReadLeftToRight(page, "ar-EG");
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
