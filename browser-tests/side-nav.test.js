import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const themeRoot = new URL("../packages/ui-theme/styles/", import.meta.url);
const tokens = await readFile(new URL("tokens.css", themeRoot), "utf8");
const css = await readFile(new URL("components/side-nav.css", themeRoot), "utf8");
const markup = `
  <nav aria-label="Sections">
    <ul class="wm-side-nav">
      <li><a href="#summary" class="active">Summary</a></li>
      <li class="wm-side-nav-group">
        <a href="#experience" aria-expanded="true" aria-controls="roles">Experience</a>
        <ul class="wm-side-nav-sublist" id="roles">
          <li class="wm-side-nav-subgroup-label">Recent roles</li>
          <li class="wm-side-nav-subitem"><a class="wm-side-nav-sublink" href="#current" aria-current="location">Current role with a very long responsibility label</a></li>
          <li class="wm-side-nav-subitem"><a class="wm-side-nav-sublink" href="#earlier">Earlier work</a></li>
        </ul>
      </li>
      <li><a href="#projects">Projects</a></li>
    </ul>
  </nav>`;

test("nested side navigation is opt-in, directional, keyboard-safe and modular", { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.setContent(`<style>${tokens}</style><style id="component">${css.split("/* Opt-in nested")[0]}</style>${markup}`);
    const readDefault = () => page.locator(".wm-side-nav a").evaluateAll(links => links.map(link => {
      const style = getComputedStyle(link);
      return Object.fromEntries(["display", "padding", "fontSize", "fontWeight", "textTransform",
        "letterSpacing", "color", "backgroundColor", "borderInlineStart", "borderInlineEnd",
        "borderRadius"].map(key => [key, style[key]]));
    }));
    const original = await readDefault();
    await page.locator("#component").evaluate((node, source) => { node.textContent = source; }, css);
    assert.deepEqual(await readDefault(), original, "Existing flat/unopted descendant styles stay unchanged");
    const root = page.locator(".wm-side-nav");
    await root.evaluate(node => node.classList.add("wm-side-nav-nested"));
    const parent = page.locator('a[aria-expanded]');
    const sublist = page.locator("#roles");
    const current = page.locator('[aria-current]');
    const state = locator => locator.evaluate(node => {
      const style = getComputedStyle(node);
      return {
        start: style.borderInlineStartWidth, end: style.borderInlineEndWidth,
        startColor: style.borderInlineStartColor, endColor: style.borderInlineEndColor,
        color: style.color, transform: getComputedStyle(node, "::after").transform,
      };
    });

    for (const theme of ["light", "dark"]) {
      await page.locator("html").evaluate((node, value) => { node.dataset.theme = value; }, theme);
      for (const direction of ["ltr", "rtl"]) {
        await root.evaluate((node, value) => { node.dir = value; }, direction);
        for (const end of [false, true]) {
          await root.evaluate((node, value) => node.classList.toggle("wm-side-nav-end", value), end);
          await page.emulateMedia({ reducedMotion: "reduce" });
          assert.equal(await sublist.isVisible(), true);
          const expanded = (await state(parent)).transform;
          const active = await state(current);
          assert.equal(active[end ? "end" : "start"], "2px");
          assert.equal(active[end ? "endColor" : "startColor"], active.color);
          assert.equal(active[end ? "start" : "end"], "0px");
          await current.hover();
          assert.equal((await state(current))[end ? "endColor" : "startColor"], active.color,
            "Hover preserves the current indicator at either edge");
          const earlier = page.locator('a[href="#earlier"]');
          await earlier.hover();
          assert.equal(await earlier.evaluate(node => getComputedStyle(node).color), active.color);
          await page.mouse.move(0, 0);
          const geometry = await sublist.evaluate(node => {
            const style = getComputedStyle(node), connector = getComputedStyle(node, "::before");
            return { start: style.paddingInlineStart, end: style.paddingInlineEnd,
              lineStart: connector.insetInlineStart, lineEnd: connector.insetInlineEnd };
          });
          assert.equal(geometry[end ? "start" : "end"], "0px");
          assert.equal(geometry[end ? "end" : "start"], "14.4px");
          assert.ok(parseFloat(geometry[end ? "lineStart" : "lineEnd"]) > 5.12);
          assert.equal(geometry[end ? "lineEnd" : "lineStart"], "5.12px");
          await parent.evaluate(node => node.setAttribute("aria-expanded", "false"));
          assert.equal(await sublist.isVisible(), false);
          assert.notEqual((await state(parent)).transform, expanded, "Chevron follows the same state as visibility");
          await parent.focus();
          await page.keyboard.press("Tab");
          assert.equal(await page.evaluate(() => document.activeElement.getAttribute("href")), "#projects");
          await parent.evaluate(node => node.setAttribute("aria-expanded", "true"));
          await parent.focus();
          await page.keyboard.press("Tab");
          assert.equal(await current.evaluate(node => node === document.activeElement), true);
          assert.equal(await current.evaluate(node => getComputedStyle(node).outlineStyle), "solid");
          assert.equal(await current.evaluate(node => getComputedStyle(node).transitionDuration), "0s");
          await sublist.evaluate(node => { node.hidden = true; });
          assert.equal(await sublist.isVisible(), false, "Explicit hidden overrides expanded state");
          await sublist.evaluate(node => { node.hidden = false; });
        }
      }
    }

    await page.emulateMedia({ forcedColors: "active" });
    const highlight = await page.evaluate(() => {
      const node = document.createElement("span");
      node.style.color = "Highlight";
      document.body.append(node);
      const color = getComputedStyle(node).color;
      node.remove();
      return color;
    });
    assert.equal((await state(current)).endColor, highlight);
    await root.evaluate(node => node.classList.remove("wm-side-nav-end"));
    assert.equal((await state(current)).startColor, highlight);
    assert.equal(await current.evaluate(node => getComputedStyle(node).textDecorationLine), "underline");
    await page.emulateMedia({ forcedColors: "none" });
    await root.evaluate(node => node.classList.remove("wm-side-nav-nested"));
    await root.evaluate(node => node.classList.add("wm-side-nav-end"));
    assert.equal((await state(page.locator("a.active"))).endColor, (await state(page.locator("a.active"))).color,
      "End alignment is independently usable with flat navigation");
  } finally {
    await browser.close();
  }
});

test("showcase nested navigation demonstrates activation, themes and narrow layouts", { timeout: 90000 }, async () => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
    server: { host: "127.0.0.1", port: 0 },
  });
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.route("https://api.github.com/**", route => route.fulfill({ json: [] }));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/showcase/navigation.html`);
    const nav = page.getByRole("navigation", { name: "Nested inline-start example" });
    const parent = nav.getByRole("link", { name: /^experience$/i });
    await parent.focus();
    await page.keyboard.press("Enter");
    assert.equal(await parent.getAttribute("aria-expanded"), "false");
    assert.equal(await nav.locator(".wm-side-nav-sublist").isVisible(), false);
    await parent.focus();
    await page.keyboard.press("Enter");
    assert.equal(await parent.getAttribute("aria-expanded"), "true");
    assert.equal(await nav.locator(".wm-side-nav-sublist").isVisible(), true);
    const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
    if (artifacts) await mkdir(artifacts, { recursive: true });
    for (const theme of ["light", "dark"]) {
      await page.locator("html").evaluate((node, value) => { node.dataset.theme = value; }, theme);
      for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        if (width <= 1000) {
          await page.waitForFunction(() => document.querySelector(".docs-sidebar").getBoundingClientRect().right <= 0);
        }
        await nav.scrollIntoViewIfNeeded();
        for (const example of await page.locator("[data-nested-nav-demo]").all()) {
          assert.equal(await example.evaluate(node => node.scrollWidth <= node.clientWidth), true,
            `${theme}/${width}: long links wrap within each navigation`);
        }
        if (artifacts) await nav.locator("..").screenshot({
          path: join(artifacts, `nested-navigation-${theme}-${width}.png`), animations: "disabled",
        });
      }
    }
  } finally {
    await browser?.close();
    await server.close();
  }
});
