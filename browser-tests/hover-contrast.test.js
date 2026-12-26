import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const root = new URL("../packages/ui-theme/styles/", import.meta.url);
const css = (
  await Promise.all(
    ["tokens.css", "base.css", "components/button.css", "components/tab-bar.css"].map((file) =>
      readFile(new URL(file, root), "utf8"),
    ),
  )
).join("\n");
const axe = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

const buttonVariants = [
  "",
  "primary",
  "secondary",
  "ghost",
  "danger",
  "success",
  "warning",
  "primary-neutral",
  "secondary-neutral",
  "link",
  "pill",
  "expand",
];
const controls = [];
for (const prefix of ["btn", "wm-btn"]) {
  for (const variant of buttonVariants) {
    const className = variant ? `${prefix} ${prefix}-${variant}` : prefix;
    controls.push([
      `.${className.replaceAll(" ", ".")}`,
      `<button type="button" class="${className}">Delete draft</button>`,
    ]);
  }
}
for (const prefix of ["tab", "wm-tab"]) {
  for (const active of [false, true]) {
    const className = `${prefix}-btn${active ? ` ${prefix}-btn-active` : ""}`;
    controls.push([
      `.${className.replaceAll(" ", ".")}`,
      `<button type="button" class="${className}">Drafts <span class="${prefix}-count">12</span></button>`,
    ]);
  }
}

// WCAG 1.4.3 applies in every state a pointer user sees, so hovering a control must keep its text,
// including a tab's count, at 4.5:1 (#223).
test(
  "button and tab variants keep text contrast at rest and on hover in both themes",
  { timeout: 120000 },
  async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 900, height: 1400 } });
      const failures = [];
      for (const theme of ["light", "dark"]) {
        await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}" style="color-scheme: ${theme}">
        <head><title>Hover contrast</title><style>${css}
        *, ::before, ::after { transition: none !important; }
        </style></head><body><main>${controls.map(([, html]) => `<p>${html}</p>`).join("")}</main></body></html>`);
        await page.addScriptTag({ content: axe });
        for (const [selector] of controls) {
          for (const state of ["rest", "hover"]) {
            await page.mouse.move(890, 5);
            if (state === "hover") await page.hover(selector);
            const result = await page.evaluate(async (target) => {
              const run = await window.axe.run(
                { include: [[target]] },
                { runOnly: ["color-contrast"] },
              );
              return [...run.violations, ...run.incomplete].flatMap((rule) =>
                rule.nodes.map(
                  (node) =>
                    `${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? node.any[0]?.data?.messageKey}`,
                ),
              );
            }, selector);
            for (const failure of result)
              failures.push(`${theme} ${state} ${selector}: ${failure}`);
          }
        }
      }
      assert.deepEqual(failures, []);
    } finally {
      await browser.close();
    }
  },
);
