import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { pageTemplates } from "../packages/showcase/src/examples/page-templates/catalog.mjs";

const base = new URL(process.env.WM_TEMPLATE_PREVIEW_URL ?? "http://127.0.0.1:4174/showcase/");
if (!base.pathname.endsWith("/")) throw new Error("WM_TEMPLATE_PREVIEW_URL must end in /.");
const output = new URL("../packages/showcase/public/templates/", import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  for (const template of pageTemplates) {
    for (const theme of ["light", "dark"]) {
      const url = new URL("template-preview.html", base);
      url.search = new URLSearchParams({ template: template.id, theme }).toString();
      await page.goto(url.href);
      await page.locator("[data-template-ready] main").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.mouse.move(0, 0);
      await page.screenshot({ path: fileURLToPath(new URL(`${template.id}-${theme}.png`, output)), animations: "disabled" });
      console.log(`${template.id}: ${theme}`);
    }
  }
  await context.close();
} finally {
  await browser.close();
}
