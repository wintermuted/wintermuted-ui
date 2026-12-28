import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";

const root = new URL("../packages/ui-theme/styles/", import.meta.url);
const tokens = await readFile(new URL("tokens.css", root), "utf8");
const css = await readFile(new URL("components/heading-anchor.css", root), "utf8");
const base = await readFile(new URL("base.css", root), "utf8");
const markup = `
  <h3 id="plain">Unchanged heading <a href="#plain">Ordinary link</a></h3>
  <section id="section-target">
    <h3 class="wm-heading" id="heading">
      <a class="wm-heading-anchor" href="#section-target" aria-label="Link to Details">#</a>
      Details with a very long heading and SupercalifragilisticexpialidociousWithoutAnyBreaks
    </h3>
  </section>
  <h4 class="wm-heading"><a class="wm-heading-anchor" href="#heading" hidden>Hidden marker</a>Hidden example</h4>
  <a id="after" href="#plain">Next link</a>`;

test(
  "heading permalinks are opt-in, visible and natively keyboard operable without base CSS",
  { timeout: 30000 },
  async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>${tokens}</style>${markup}`);
      const plainStyles = () =>
        page.locator("#plain, #plain a").evaluateAll((nodes) =>
          nodes.map((node) => {
            const style = getComputedStyle(node);
            return [
              "position",
              "paddingInlineStart",
              "fontSize",
              "lineHeight",
              "color",
              "textDecorationLine",
            ].map((key) => style[key]);
          }),
        );
      const before = await plainStyles();
      await page.addStyleTag({ content: css });
      assert.deepEqual(
        await plainStyles(),
        before,
        "Unopted headings and links keep their defaults",
      );
      const anchor = page.getByRole("link", { name: "Link to Details" });
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((node, value) => {
          node.dataset.theme = value;
        }, theme);
        await page.mouse.move(0, 0);
        await page.locator("#after").focus();
        assert.equal(await anchor.evaluate((node) => getComputedStyle(node).opacity), "1");
        assert.equal(
          await anchor.evaluate((node) => getComputedStyle(node).color),
          await page.evaluate(() =>
            getComputedStyle(document.documentElement)
              .getPropertyValue("--wm-color-text-secondary")
              .trim()
              .replace(
                /^#(.{2})(.{2})(.{2})$/,
                (_, r, g, b) => `rgb(${parseInt(r, 16)}, ${parseInt(g, 16)}, ${parseInt(b, 16)})`,
              ),
          ),
        );
        await page.locator("#heading").hover();
        assert.equal(
          await anchor.evaluate((node) => getComputedStyle(node).textDecorationLine),
          "underline",
        );
        await page.mouse.move(0, 0);
        await page.locator("#plain a").focus();
        await page.keyboard.press("Tab");
        assert.equal(await anchor.evaluate((node) => node === document.activeElement), true);
        assert.equal(await anchor.evaluate((node) => node.matches(":focus-visible")), true);
        assert.deepEqual(
          await anchor.evaluate((node) => {
            const style = getComputedStyle(node);
            return [
              style.outlineStyle,
              style.outlineWidth,
              style.outlineOffset,
              style.textDecorationLine,
            ];
          }),
          ["solid", "2px", "2px", "underline"],
        );
        await page.keyboard.press("Tab");
        assert.equal(
          await page.locator("#after").evaluate((node) => node === document.activeElement),
          true,
        );
        assert.equal(await page.locator("[hidden]").isVisible(), false);
        await anchor.focus();
        await page.keyboard.press("Enter");
        assert.equal(
          await page.evaluate(() => location.hash),
          "#section-target",
          "Real links may target an application-owned containing section",
        );
      }
    } finally {
      await browser.close();
    }
  },
);

test(
  "permalink gutters contain wrapped text in RTL, zoom-sized text and forced colors",
  { timeout: 30000 },
  async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 320, height: 800 } });
      for (const withBase of [false, true]) {
        await page.setContent(`<style>${tokens}${withBase ? base : ""}${css}</style>${markup}`);
        for (const direction of ["ltr", "rtl"]) {
          await page.locator("html").evaluate((node, value) => {
            node.dir = value;
          }, direction);
          for (const size of ["16px", "32px"]) {
            await page.locator("html").evaluate((node, value) => {
              node.style.fontSize = value;
            }, size);
            const geometry = await page.locator("#heading").evaluate((node) => {
              const heading = node.getBoundingClientRect();
              const marker = node.querySelector("a").getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(node.lastChild);
              return {
                contained: marker.left >= heading.left && marker.right <= heading.right,
                gutter: [...range.getClientRects()]
                  .filter((rect) => rect.width > 0)
                  .every((rect) =>
                    getComputedStyle(node).direction === "rtl"
                      ? rect.right <= marker.left
                      : rect.left >= marker.right,
                  ),
                wrapped: heading.height > marker.height,
                overflow: document.documentElement.scrollWidth > window.innerWidth,
              };
            });
            assert.deepEqual(
              geometry,
              { contained: true, gutter: true, wrapped: true, overflow: false },
              `${withBase ? "aggregate defaults" : "modular"}/${direction}/${size}`,
            );
          }
        }
      }
      const anchor = page.getByRole("link", { name: "Link to Details" });
      await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
      await anchor.focus();
      assert.equal(
        await anchor.evaluate((node) => getComputedStyle(node).transitionDuration),
        "0s",
      );
      assert.equal(await anchor.evaluate((node) => getComputedStyle(node).animationName), "none");
      const systemColors = await page.evaluate(() => {
        const sample = document.createElement("span");
        document.body.append(sample);
        sample.style.color = "Highlight";
        const highlight = getComputedStyle(sample).color;
        sample.style.color = "LinkText";
        const link = getComputedStyle(sample).color;
        sample.remove();
        return { highlight, link };
      });
      assert.equal(
        await anchor.evaluate((node) => getComputedStyle(node).outlineColor),
        systemColors.highlight,
      );
      assert.equal(
        await anchor.evaluate((node) => getComputedStyle(node).color),
        systemColors.link,
      );
    } finally {
      await browser.close();
    }
  },
);

test(
  "typography showcase ships the real permalink CSS in both themes and narrow layouts",
  { timeout: 60000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0 },
    });
    let browser;
    try {
      await listenTestServer(server);
      browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();
      await page.route("https://api.github.com/**", (route) => route.fulfill({ json: [] }));
      await page.goto(
        `http://127.0.0.1:${server.httpServer.address().port}/showcase/typography.html`,
      );
      const outlineLink = page
        .getByRole("navigation", { name: "On this page" })
        .getByRole("link", { name: "Heading permalinks", exact: true });
      assert.equal(
        await outlineLink.count(),
        1,
        "The permalink example is discoverable in the page outline",
      );
      assert.equal(await outlineLink.getAttribute("href"), "#heading-permalinks");
      await outlineLink.click();
      assert.equal(await page.evaluate(() => location.hash), "#heading-permalinks");
      assert.equal(
        await page.locator("#heading-permalinks").evaluate((node) => node.tagName),
        "H2",
        "The documented fragment identifies the section title",
      );
      const demo = page.locator("[data-heading-permalink-demo]");
      assert.equal(await demo.locator(".wm-heading-anchor").count(), 3);
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((node, value) => {
          node.dataset.theme = value;
        }, theme);
        for (const width of [320, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          await demo.scrollIntoViewIfNeeded();
          await demo.getByRole("link", { name: "Link to Implementation details" }).focus();
          assert.equal(await demo.evaluate((node) => node.scrollWidth <= node.clientWidth), true);
          assert.ok(
            await demo.evaluate((node) => node.getBoundingClientRect().width <= window.innerWidth),
            "The demonstration itself is narrow, even when other typography samples are wider",
          );
          assert.equal(
            await demo
              .locator(".wm-heading-anchor")
              .first()
              .evaluate((node) => getComputedStyle(node).position),
            "absolute",
          );
          if (artifacts)
            await demo.screenshot({
              path: join(artifacts, `heading-permalinks-${theme}-${width}.png`),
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
