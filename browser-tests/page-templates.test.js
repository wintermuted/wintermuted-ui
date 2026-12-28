import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { settleAnimations } from "./helpers/animations.js";
import { axeOptions } from "./helpers/axe.js";
import { externalRequests } from "./helpers/network.js";

test(
  "HTML and React templates share a gallery, copyable sources, layout and native behavior",
  { timeout: 90000 },
  async () => {
    const server = await createServer({
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      server: { host: "127.0.0.1", port: 0, open: false },
    });
    let browser;
    try {
      await listenTestServer(server);
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      browser = await chromium.launch({ args: ["--disable-smooth-scrolling"] });
      const context = await browser.newContext();
      await context.route(externalRequests, (route) =>
        route.fulfill({ body: "", contentType: "text/plain" }),
      );
      await context.grantPermissions(["clipboard-read", "clipboard-write"], {
        origin: new URL(base).origin,
      });
      const page = await context.newPage();
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      const axe = await readFile(
        createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
        "utf8",
      );
      const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
      if (artifacts) await mkdir(artifacts, { recursive: true });

      await page.goto(`${base}template-page-shell.html`);
      const formats = [
        ["HTML", "template-preview-landing.html"],
        ["React", "template-preview-landing-react.html"],
      ];
      for (const [format, file] of formats) {
        const [standalone] = await Promise.all([
          context.waitForEvent("page"),
          page
            .getByRole("link", { name: `Open ${format} template (new window)`, exact: true })
            .click(),
        ]);
        await standalone.waitForURL(`${base}${file}`);
        await standalone.locator(".landing-page").waitFor();
        assert.equal(
          await standalone.locator(".docs-sidebar, .docs-topbar-global, iframe").count(),
          0,
        );
        assert.equal(
          await standalone.locator("main h1").textContent(),
          "Make room for your next idea.",
        );
        assert.equal(await standalone.evaluate(() => window.opener), null);
        assert.equal(page.url(), `${base}template-page-shell.html`, "guide stays open");
        await standalone.close();
      }
      for (const [kind, file] of [
        ["html", "landing.html"],
        ["css", "landing.css"],
        ["react", "LandingPage.tsx"],
      ]) {
        const source = (
          await readFile(
            new URL(`../packages/showcase/src/examples/page-templates/${file}`, import.meta.url),
            "utf8",
          )
        )
          .replace(/\r\n/g, "\n")
          .trim();
        const code = page.locator(`#landing-${kind}-source`);
        await page.waitForFunction(
          (id) => document.getElementById(id).textContent.length > 0,
          `landing-${kind}-source`,
        );
        assert.equal((await code.textContent()).replace(/\r\n/g, "\n").trim(), source);
        const copy = code
          .locator("xpath=ancestor::div[contains(@class, 'code-sample')]")
          .getByRole("button");
        await copy.click();
        await copy.filter({ hasText: "Copied!" }).waitFor();
        assert.equal(
          (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n"),
          source,
        );
      }
      const frame = page.frameLocator("[data-template-preview]");
      await frame.locator(".landing-page").waitFor();
      for (const theme of ["dark", "light"]) {
        await page.locator("html").evaluate((root, theme) => (root.dataset.theme = theme), theme);
        await frame.locator(`html[data-theme="${theme}"]`).waitFor();
      }
      for (const width of [1440, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          `guide/${width}`,
        );
      }

      await page.goto(`${base}templates.html`);
      const headings = page.locator(".page-template-entry h2");
      assert.equal(await headings.count(), 8);
      await page.locator(".docs-outline-label").press("Enter");
      for (const heading of await headings.all()) {
        const name = (await heading.textContent()).replace(/^#/, "").trim();
        const outlineLink = page
          .getByRole("navigation", { name: "On this page" })
          .getByRole("link", { name, exact: true });
        await outlineLink.waitFor();
        assert.equal(
          await outlineLink.getAttribute("href"),
          `#${await heading.getAttribute("id")}`,
        );
        assert.equal(
          await heading.locator("a:not(.wm-heading-anchor)").count(),
          0,
          "template names are normal headings, not guide links",
        );
      }
      await page.locator(".docs-outline-label").press("Enter");
      const card = page
        .getByRole("article")
        .filter({ has: page.getByRole("heading", { name: "Landing page", exact: true }) });
      assert.match(
        await card.textContent(),
        /personal sites, product introductions, and small app homepages/,
      );
      for (const theme of ["light", "dark"]) {
        await page.locator("html").evaluate((root, theme) => (root.dataset.theme = theme), theme);
        await settleAnimations(page);
        const image = card.locator(`.page-template-image-${theme}`);
        assert.equal(await image.isVisible(), true);
        assert.equal(
          await card
            .locator(`.page-template-image-${theme === "light" ? "dark" : "light"}`)
            .isVisible(),
          false,
        );
        await image.evaluate((node) => node.decode());
        assert.deepEqual(
          await image.evaluate((node) => [node.naturalWidth, node.naturalHeight]),
          [1280, 800],
        );
        for (const width of [1440, 390, 320]) {
          await page.setViewportSize({ width, height: 900 });
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            true,
            `overview/${theme}/${width}`,
          );
          const layout = await page.locator(".page-template-gallery").evaluate((gallery) => {
            const bounds = gallery.getBoundingClientRect();
            return [...gallery.querySelectorAll(".page-template-entry")].map((entry) => {
              const header = entry.querySelector(":scope > header");
              const card = entry.querySelector(":scope > .page-template-card");
              const box = card.getBoundingClientRect();
              const image = [...card.querySelectorAll("img")].find(
                (node) => getComputedStyle(node).display !== "none",
              );
              const preview = image.getBoundingClientRect();
              const headingGap = box.top - header.getBoundingClientRect().bottom;
              const previousCard =
                entry.previousElementSibling?.querySelector(".page-template-card");
              return {
                fullWidth:
                  Math.abs(box.left - bounds.left) <= 1 && Math.abs(box.width - bounds.width) <= 1,
                headerAbove: header.getBoundingClientRect().bottom <= box.top,
                headingOutside: !card.contains(entry.querySelector("h2")),
                informationInside:
                  !!card.querySelector(".page-template-card-content p") &&
                  !!card.querySelector(".page-template-card-content .page-template-formats"),
                edgeToEdge:
                  Math.abs(preview.left - box.left - card.clientLeft) <= 1 &&
                  Math.abs(preview.width - card.clientWidth) <= 1 &&
                  Math.abs(preview.top - box.top - card.clientTop) <= 1,
                spacing:
                  headingGap >= 16 &&
                  (!previousCard ||
                    header.getBoundingClientRect().top -
                      previousCard.getBoundingClientRect().bottom >=
                      headingGap * 2 - 1),
              };
            });
          });
          assert.equal(layout.length, 8);
          assert.ok(
            layout.every(
              (entry) =>
                entry.fullWidth &&
                entry.headerAbove &&
                entry.headingOutside &&
                entry.informationInside &&
                entry.edgeToEdge &&
                entry.spacing,
            ),
            `overview/${theme}/${width} spaced full-width previews with external headings and information inside`,
          );
          if (artifacts && width !== 320) {
            await page.locator(".docs-version-details").evaluate((node) => (node.open = false));
            await page.screenshot({
              path: join(artifacts, `templates-overview-${theme}-${width}.png`),
              animations: "disabled",
            });
          }
        }
        await page.addScriptTag({ content: axe });
        assert.deepEqual(
          await page.evaluate(
            async (options) =>
              (await window.axe.run(".docs-main", options)).violations.map((item) => ({
                id: item.id,
                targets: item.nodes.map((node) => node.target),
              })),
            axeOptions,
          ),
          [],
          `overview/${theme} accessibility`,
        );
      }
      for (const [format, file] of formats) {
        const row = card
          .locator(".page-template-formats li")
          .filter({ has: page.getByText(format, { exact: true }) });
        const [overviewPreview] = await Promise.all([
          context.waitForEvent("page"),
          row
            .getByRole("link", {
              name: `Live preview: ${format} landing page (new window)`,
              exact: true,
            })
            .click(),
        ]);
        await overviewPreview.waitForURL(`${base}${file}`);
        await overviewPreview.locator(".landing-page").waitFor();
        assert.equal(
          await overviewPreview.locator(".docs-sidebar, .docs-topbar-global, iframe").count(),
          0,
        );
        assert.equal(page.url(), `${base}templates.html`, "overview stays open");
        await overviewPreview.close();
        const source = row.getByRole("link", { name: `${format} source` });
        await source.click();
        await page.locator(format === "HTML" ? "#html-template" : "#react-template").waitFor();
        assert.equal(
          new URL(page.url()).hash,
          format === "HTML" ? "#html-template" : "#react-template",
        );
        await page.goBack();
      }

      let htmlStructure;
      for (const [format, file] of formats) {
        await page.goto(`${base}${file}`);
        await page.locator(".landing-page").waitFor();
        const structure = await page.locator(".landing-page").evaluate((root) =>
          [...root.querySelectorAll("*")].map((node) => ({
            tag: node.tagName,
            attributes: [...node.attributes].map((attr) => [attr.name, attr.value]).sort(),
            text: node.children.length ? null : node.textContent.replace(/\s+/g, " ").trim(),
          })),
        );
        if (format === "HTML") htmlStructure = structure;
        else
          assert.deepEqual(
            structure,
            htmlStructure,
            "React preserves the HTML template's semantics and content",
          );
        for (const theme of ["light", "dark"]) {
          for (const sticky of [false, true]) {
            await page.goto(`${base}${file}?theme=${theme}${sticky ? "&footer=sticky" : ""}`);
            const footer = page.locator("footer");
            await footer.waitFor();
            assert.equal(
              await footer.evaluate((node) => getComputedStyle(node).position),
              sticky ? "sticky" : "static",
            );
            for (const size of [
              { width: 1440, height: 900 },
              { width: 390, height: 844 },
              { width: 320, height: 740 },
            ]) {
              await page.setViewportSize(size);
              const label = `${format}/${theme}/${sticky}/${size.width}`;
              assert.equal(
                await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
                true,
                `${label} unnecessary vertical scroll`,
              );
              assert.equal(
                await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
                true,
                `${label} horizontal scroll`,
              );
              assert.ok(
                Math.abs(
                  await footer.evaluate(
                    (node) => node.getBoundingClientRect().bottom - innerHeight,
                  ),
                ) <= 1,
                `${label} footer bottom`,
              );
              if (artifacts && size.width !== 320) {
                await page.screenshot({
                  path: join(
                    artifacts,
                    `page-template-${format.toLowerCase()}-${theme}-${sticky ? "sticky" : "flow"}-${size.width}.png`,
                  ),
                  animations: "disabled",
                });
              }
            }

            await page.setViewportSize({ width: 390, height: 844 });
            await page.keyboard.press("Tab");
            assert.equal(
              await page
                .getByRole("link", { name: "Skip to content" })
                .evaluate((node) => node === document.activeElement),
              true,
            );
            await page.keyboard.press("Enter");
            assert.equal(
              await page.locator("main").evaluate((node) => node === document.activeElement),
              true,
            );
            await page.locator("summary").click();
            assert.equal(await page.locator("details").getAttribute("open"), "");
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollHeight > innerHeight),
              true,
              "long content scrolls",
            );
            await page.evaluate(() => scrollTo(0, 0));
            if (sticky) {
              assert.ok(
                Math.abs(
                  await footer.evaluate(
                    (node) => node.getBoundingClientRect().bottom - innerHeight,
                  ),
                ) <= 1,
              );
            } else {
              assert.ok(
                await footer.evaluate((node) => node.getBoundingClientRect().top >= innerHeight),
                "normal footer follows long content",
              );
            }
            await page.evaluate(() =>
              scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2),
            );
            if (sticky)
              assert.ok(
                Math.abs(
                  await footer.evaluate(
                    (node) => node.getBoundingClientRect().bottom - innerHeight,
                  ),
                ) <= 1,
              );
            await page.getByRole("link", { name: "Template guide", exact: true }).focus();
            assert.ok(
              await footer.evaluate(
                (node) =>
                  node.getBoundingClientRect().top >= 0 &&
                  node.getBoundingClientRect().bottom <= innerHeight + 1,
              ),
              "footer remains reachable",
            );

            await page.addScriptTag({ content: axe });
            const violations = await page.evaluate(
              async (options) =>
                (await window.axe.run(options)).violations.map((item) => ({
                  id: item.id,
                  targets: item.nodes.map((node) => node.target),
                })),
              axeOptions,
            );
            assert.deepEqual(violations, [], `${format}/${theme}/${sticky} accessibility`);

            await page.locator("details").evaluate((node) => (node.open = false));
            await page.setViewportSize({ width: 390, height: 240 });
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollHeight > innerHeight),
              true,
              "short viewport scrolls rather than clipping",
            );
          }
        }
        await page.goto(`${base}${file}?header=off`);
        await page.locator(".landing-page").waitFor();
        await page.setViewportSize({ width: 390, height: 844 });
        assert.equal(await page.locator("header").count(), 0);
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
          true,
        );
        await page.locator("html").evaluate((root) => (root.style.fontSize = "200%"));
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          "enlarged text reflows",
        );
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollHeight > innerHeight),
          true,
          "enlarged text grows naturally",
        );
        await page.goto(`${base}${file}?content=long&footer=sticky`);
        await page.locator(".landing-page").waitFor();
        assert.equal(await page.locator("details").getAttribute("open"), "");
        assert.equal(
          await page.locator("footer").evaluate((node) => getComputedStyle(node).position),
          "sticky",
        );
      }
      assert.deepEqual(failures, []);
      await context.close();

      // The copied composition must not rely on showcase CSS or JavaScript.
      const plainContext = await browser.newContext({
        javaScriptEnabled: false,
        viewport: { width: 390, height: 844 },
      });
      const plain = await plainContext.newPage();
      const html = await readFile(
        new URL("../packages/showcase/src/examples/page-templates/landing.html", import.meta.url),
        "utf8",
      );
      const styles = await Promise.all(
        [
          "../packages/ui-theme/styles/tokens.css",
          "../packages/ui-theme/styles/base.css",
          "../packages/ui-theme/styles/components/layout.css",
          "../packages/ui-theme/styles/components/button.css",
          "../packages/showcase/src/examples/page-templates/landing.css",
        ].map((path) => readFile(new URL(path, import.meta.url), "utf8")),
      );
      await plain.setContent(
        `<!doctype html><html lang="en"><title>Copied landing page</title><style>${styles.join("\n")}</style><body>${html}</body></html>`,
      );
      assert.equal(
        await plain.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
        true,
      );
      await plain.locator("summary").click();
      assert.equal(
        await plain.evaluate(() => document.documentElement.scrollHeight > innerHeight),
        true,
      );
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
  },
);
