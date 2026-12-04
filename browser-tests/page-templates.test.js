import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";

test("page templates fit short pages and preserve natural overflow, footer variants and theme switching", { timeout: 90000 }, async () => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
    server: { host: "127.0.0.1", port: 0, open: false },
  });
  let browser;
  try {
    await server.listen();
    const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
    browser = await chromium.launch({ args: ["--disable-smooth-scrolling"] });
    const context = await browser.newContext();
    await context.route("https://**", route => route.fulfill({ body: "", contentType: "text/plain" }));
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(base).origin });
    const page = await context.newPage();
    const failures = [];
    page.on("pageerror", error => failures.push(error.message));
    const axe = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
    const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
    if (artifacts) await mkdir(artifacts, { recursive: true });

    await page.goto(`${base}template-page-shell.html`);
    for (const [kind, file] of [["html", "landing.html"], ["css", "landing.css"]]) {
      const source = (await readFile(new URL(`../packages/showcase/src/examples/page-templates/${file}`, import.meta.url), "utf8")).replace(/\r\n/g, "\n").trim();
      const code = page.locator(`#landing-${kind}-source`);
      await page.waitForFunction(id => document.getElementById(id).textContent.length > 0, `landing-${kind}-source`);
      assert.equal((await code.textContent()).replace(/\r\n/g, "\n").trim(), source);
      const copy = code.locator("xpath=ancestor::div[contains(@class, 'code-sample')]").getByRole("button");
      await copy.click();
      await copy.filter({ hasText: "Copied!" }).waitFor();
      assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n"), source);
    }
    const frame = page.frameLocator("[data-template-preview]");
    await frame.locator(".landing-page").waitFor();
    for (const theme of ["dark", "light"]) {
      await page.locator("html").evaluate((root, theme) => root.dataset.theme = theme, theme);
      await frame.locator(`html[data-theme="${theme}"]`).waitFor();
    }
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `guide/${width}`);
    }

    for (const theme of ["light", "dark"]) {
      for (const sticky of [false, true]) {
        await page.goto(`${base}template-preview-landing.html?theme=${theme}${sticky ? "&footer=sticky" : ""}`);
        const footer = page.locator("footer");
        await footer.waitFor();
        assert.equal(await footer.evaluate(node => getComputedStyle(node).position), sticky ? "sticky" : "static");
        for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
          await page.setViewportSize(size);
          const label = `${theme}/${sticky}/${size.width}`;
          assert.equal(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), true, `${label} unnecessary vertical scroll`);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${label} horizontal scroll`);
          assert.ok(Math.abs(await footer.evaluate(node => node.getBoundingClientRect().bottom - innerHeight)) <= 1, `${label} footer bottom`);
          if (artifacts && size.width !== 320) {
            await page.screenshot({ path: join(artifacts, `page-template-${theme}-${sticky ? "sticky" : "flow"}-${size.width}.png`), animations: "disabled" });
          }
        }

        await page.setViewportSize({ width: 390, height: 844 });
        await page.keyboard.press("Tab");
        assert.equal(await page.getByRole("link", { name: "Skip to content" }).evaluate(node => node === document.activeElement), true);
        await page.keyboard.press("Enter");
        assert.equal(await page.locator("main").evaluate(node => node === document.activeElement), true);
        await page.locator("summary").click();
        assert.equal(await page.locator("details").getAttribute("open"), "");
        assert.equal(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight), true, "long content scrolls");
        await page.evaluate(() => scrollTo(0, 0));
        if (sticky) {
          assert.ok(Math.abs(await footer.evaluate(node => node.getBoundingClientRect().bottom - innerHeight)) <= 1);
        } else {
          assert.ok(await footer.evaluate(node => node.getBoundingClientRect().top >= innerHeight), "normal footer follows long content");
        }
        await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
        if (sticky) assert.ok(Math.abs(await footer.evaluate(node => node.getBoundingClientRect().bottom - innerHeight)) <= 1);
        await page.getByRole("link", { name: "Template guide", exact: true }).focus();
        assert.ok(await footer.evaluate(node => node.getBoundingClientRect().top >= 0 && node.getBoundingClientRect().bottom <= innerHeight + 1), "footer remains reachable");

        await page.addScriptTag({ content: axe });
        const violations = await page.evaluate(async () => (await window.axe.run({
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        })).violations.map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) })));
        assert.deepEqual(violations, [], `${theme}/${sticky} accessibility`);

        await page.locator("details").evaluate(node => node.open = false);
        await page.setViewportSize({ width: 390, height: 240 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight), true, "short viewport scrolls rather than clipping");
      }
    }
    await page.goto(`${base}template-preview-landing.html?header=off`);
    await page.locator(".landing-page").waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.locator("header").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), true);
    await page.locator("html").evaluate(root => root.style.fontSize = "200%");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "enlarged text reflows");
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight), true, "enlarged text grows naturally");
    assert.deepEqual(failures, []);
    await context.close();

    // The copied composition must not rely on showcase CSS or JavaScript.
    const plainContext = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const plain = await plainContext.newPage();
    const html = await readFile(new URL("../packages/showcase/src/examples/page-templates/landing.html", import.meta.url), "utf8");
    const styles = await Promise.all([
      "../packages/ui-theme/styles/tokens.css",
      "../packages/ui-theme/styles/base.css",
      "../packages/ui-theme/styles/components/layout.css",
      "../packages/ui-theme/styles/components/button.css",
      "../packages/showcase/src/examples/page-templates/landing.css",
    ].map(path => readFile(new URL(path, import.meta.url), "utf8")));
    await plain.setContent(`<!doctype html><html lang="en"><title>Copied landing page</title><style>${styles.join("\n")}</style><body>${html}</body></html>`);
    assert.equal(await plain.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), true);
    await plain.locator("summary").click();
    assert.equal(await plain.evaluate(() => document.documentElement.scrollHeight > innerHeight), true);
    await plain.goto(`${base}template-page-shell.html`);
    assert.equal(await plain.locator("noscript").isVisible(), true);
    const markdown = await plainContext.request.get(`${base}agent-docs/page-templates.md`);
    assert.equal(markdown.status(), 200);
    assert.ok((await markdown.text()).includes(html.replace(/\r\n/g, "\n").trim()));
    await plainContext.close();
  } finally {
    await browser?.close();
    await server.close();
  }
});
