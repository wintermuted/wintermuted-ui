import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer, preview } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";

// WCAG 1.1.1: each rendered diagram names itself and describes its flow from accTitle and accDescr (#227).
async function assertDiagramsDescribed(page, file, count) {
  await page.waitForFunction(
    (count) => document.querySelectorAll(".mermaid svg").length === count,
    count,
  );
  const diagrams = await page.locator(".mermaid svg").evaluateAll((svgs) =>
    svgs.map((svg) => {
      const text = (attribute) =>
        (svg.getAttribute(attribute) || "")
          .split(/\s+/)
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent.trim() || "")
          .join(" ")
          .trim();
      return { name: text("aria-labelledby"), description: text("aria-describedby") };
    }),
  );
  for (const [index, { name, description }] of diagrams.entries()) {
    assert.ok(name, `${file} diagram ${index + 1} has a name`);
    assert.ok(
      description.split(/\s+/).length >= 8,
      `${file} diagram ${index + 1} describes its flow: "${description}"`,
    );
  }
}

test(
  "showcase uses real local runtime adapters and rerenders after appearance changes",
  { timeout: 120000 },
  async () => {
    const built = process.env.WM_RUNTIME_BUILT_SITE === "true";
    const options = {
      configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
      base: "/showcase/",
      server: { host: "127.0.0.1", port: 0 },
      preview: { host: "127.0.0.1", port: 0 },
    };
    const server = built ? await preview(options) : await createServer(options);
    let browser;
    try {
      if (!built) await listenTestServer(server);
      browser = await chromium.launch();
      const context = await browser.newContext();
      const forbidden = [];
      await context.route(
        /https:\/\/(?:unpkg\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//,
        (route) => {
          forbidden.push(route.request().url());
          return route.abort();
        },
      );
      await context.route(
        /https:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com|picsum\.photos)\//,
        (route) => route.abort(),
      );
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
      await page.goto(`${base}icons.html`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".icon-grid svg.lucide");
      assert.equal(await page.locator(".icon-grid i[data-lucide]").count(), 0);
      await page.getByRole("button", { name: "Appearance: Auto", exact: true }).click();
      await page.getByRole("menuitemradio", { name: "Dark", exact: true }).click();
      assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
      await page.goto(`${base}code-block.html`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("code.language-javascript .token.keyword");
      const token = page.locator("code .token.tag").first();
      await token.waitFor();
      for (const theme of ["light", "dark"]) {
        await page.evaluate((theme) => {
          document.documentElement.dataset.theme = theme;
        }, theme);
        assert.deepEqual(
          await token.evaluate((element) => {
            const style = getComputedStyle(element);
            const code = getComputedStyle(element.closest("code"));
            return {
              display: style.display,
              padding: style.padding,
              border: style.borderWidth,
              radius: style.borderRadius,
              fontSize: style.fontSize === code.fontSize,
              whiteSpace: style.whiteSpace === code.whiteSpace,
            };
          }),
          {
            display: "inline",
            padding: "0px",
            border: "0px",
            radius: "0px",
            fontSize: true,
            whiteSpace: true,
          },
        );
      }
      await page.goto(`${base}mermaid.html`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".mermaid svg");
      await assertDiagramsDescribed(page, "mermaid.html", 2);
      const first = await page.locator(".mermaid svg").first().getAttribute("id");
      await page.getByRole("button", { name: "Appearance: Dark", exact: true }).click();
      await page.getByRole("menuitemradio", { name: "Light", exact: true }).click();
      await page.waitForFunction(
        (previous) => document.querySelector(".mermaid svg")?.id !== previous,
        first,
      );
      assert.equal(await page.locator("[data-runtime-error]").count(), 0);
      await page.goto(`${base}architecture.html`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(
        () => document.querySelectorAll(".architecture-diagram .mermaid svg").length === 2,
      );
      const architectureId = await page.locator(".mermaid svg").first().getAttribute("id");
      await page.getByRole("button", { name: "Appearance: Light", exact: true }).click();
      await page.getByRole("menuitemradio", { name: "Dark", exact: true }).click();
      await page.waitForFunction((id) => {
        const svg = document.querySelector(".architecture-diagram .mermaid svg");
        return svg && svg.id !== id;
      }, architectureId);
      assert.equal(await page.locator("[data-runtime-error]").count(), 0);
      await assertDiagramsDescribed(page, "architecture.html", 2);
      await page.goto(`${base}gallery.html`, { waitUntil: "domcontentloaded" });
      await assertDiagramsDescribed(page, "gallery.html", 1);
      await page.goto(`${base}react-runtimes.html`, { waitUntil: "domcontentloaded" });
      await page.getByRole("img", { name: "Package pipeline", exact: true }).waitFor();
      assert.equal(await page.getByRole("img", { name: "Daylight", exact: true }).count(), 1);
      await page
        .getByRole("textbox", { name: "Code source", exact: true })
        .fill("const changed: number = 7;");
      await page.waitForFunction(
        () =>
          document.querySelector("#react-runtimes code")?.textContent ===
            "const changed: number = 7;" &&
          document.querySelector("#react-runtimes code .token.keyword"),
      );
      const diagram = page.getByRole("textbox", { name: "Diagram source", exact: true });
      await diagram.fill("");
      await page.getByRole("alert").waitFor();
      assert.equal(
        await page.getByRole("alert").textContent(),
        "This diagram can't be drawn. Check its source.",
      );
      await diagram.fill("flowchart LR\n Updated --> Ready");
      await page.getByRole("img", { name: "Package pipeline", exact: true }).waitFor();
      assert.match(
        await page.getByRole("img", { name: "Package pipeline", exact: true }).textContent(),
        /Updated/,
      );
      const diagramId = await page.locator("#react-runtimes figure svg").getAttribute("id");
      await page.evaluate(() => {
        document.documentElement.dataset.theme =
          document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      });
      await page.waitForFunction((id) => {
        const svg = document.querySelector("#react-runtimes figure svg");
        return svg && svg.id !== id && svg.closest("figure").getAttribute("aria-busy") === "false";
      }, diagramId);
      assert.equal(await page.getByRole("alert").count(), 0);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.reload({ waitUntil: "networkidle" });
      await page.getByRole("img", { name: "Package pipeline", exact: true }).waitFor();
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        "Optional React runtime documentation must fit a narrow viewport",
      );
      assert.deepEqual(forbidden, []);
      assert.deepEqual(errors, []);
      await context.close();
    } finally {
      await browser?.close();
      if (built)
        await new Promise((resolve, reject) =>
          server.httpServer.close((error) => (error ? reject(error) : resolve())),
        );
      else await server.close();
    }
  },
);
