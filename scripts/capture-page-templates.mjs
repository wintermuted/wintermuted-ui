import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { pageTemplates } from "../packages/showcase/src/examples/page-templates/catalog.mjs";

// --thumbnails-only regenerates the 640x400 thumbnails from the checked-in captures without a server.
const thumbnailsOnly = process.argv.includes("--thumbnails-only");
const base = new URL(process.env.WM_TEMPLATE_PREVIEW_URL ?? "http://127.0.0.1:4174/showcase/");
if (!base.pathname.endsWith("/")) throw new Error("WM_TEMPLATE_PREVIEW_URL must end in /.");
const output = new URL("../packages/showcase/public/templates/", import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const thumbnails = await browser.newContext({
    viewport: { width: 640, height: 400 },
    deviceScaleFactor: 1,
  });
  const thumbnail = await thumbnails.newPage();
  for (const template of pageTemplates) {
    for (const theme of ["light", "dark"]) {
      const capture = new URL(`${template.id}-${theme}.png`, output);
      if (!thumbnailsOnly) {
        const url = new URL("template-preview.html", base);
        url.search = new URLSearchParams({ template: template.id, theme }).toString();
        await page.goto(url.href);
        await page.locator("[data-template-ready] main").waitFor();
        await page.evaluate(() => document.fonts.ready);
        await page.mouse.move(0, 0);
        await page.screenshot({ path: fileURLToPath(capture), animations: "disabled" });
      }
      const source = (await readFile(capture)).toString("base64");
      await thumbnail.setContent(
        `<style>body{margin:0}img{display:block;width:640px;height:400px}</style><img alt="" src="data:image/png;base64,${source}">`,
      );
      await thumbnail.locator("img").evaluate((image) => image.decode());
      await thumbnail.screenshot({
        path: fileURLToPath(new URL(`${template.id}-${theme}-thumb.png`, output)),
      });
      console.log(`${template.id}: ${theme}`);
    }
  }
  await thumbnails.close();
  await context.close();
} finally {
  await browser.close();
}
