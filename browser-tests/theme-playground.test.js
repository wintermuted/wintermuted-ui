import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { contrastRatio } from "../packages/showcase/src/examples/theme-playground-model.js";

test("playground edits, resets, exports and contrast remain isolated and keyboard usable", { timeout: 90000 }, async () => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
    server: { host: "127.0.0.1", port: 0 },
  });
  let browser;
  try {
    await listenTestServer(server);
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage(), failures = [];
    page.on("pageerror", error => failures.push(error.message));
    await page.route("https://api.github.com/**", route => route.fulfill({ json: [] }));
    await context.addInitScript(() => {
      if (window === window.top) {
        localStorage.setItem("wm-showcase-theme", "dark");
        localStorage.setItem("wintermuted:theme", "consumer-sentinel");
      }
    });
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
    await page.goto(`${origin}/showcase/theme-playground.html`);
    const appearance = page.getByLabel("Preview appearance");
    await page.getByLabel("Accent text and focus", { exact: true }).waitFor();
    const frame = page.frameLocator("#theme-preview");
    const accent = page.getByLabel("Accent text and focus", { exact: true });
    const output = page.getByLabel("Copyable CSS");
    const originalLight = await accent.inputValue();
    const hostBefore = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      accent: getComputedStyle(document.documentElement).getPropertyValue("--wm-color-accent").trim(),
      storage: { ...localStorage },
    }));
    assert.equal(hostBefore.theme, "dark");
    assert.equal(await frame.locator("html").getAttribute("data-theme"), "light");

    await accent.focus();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("#123");
    await frame.getByRole("button", { name: "Save changes" }).evaluate(node => getComputedStyle(node).color);
    await page.waitForFunction(() => getComputedStyle(document.querySelector("iframe").contentDocument.querySelector(".wm-btn-primary")).color === "rgb(17, 34, 51)");
    assert.match(await output.inputValue(), /--wm-color-accent: #112233;/);
    await accent.fill("#fff; } body { display: none");
    assert.equal(await accent.inputValue(), "#fff; } body { display: none");
    assert.equal(await accent.getAttribute("aria-invalid"), "true");
    assert.equal(await page.getByRole("button", { name: "Copy CSS", exact: true }).isDisabled(), true);
    assert.equal(await output.inputValue(), "");
    assert.equal(await frame.getByRole("button", { name: "Save changes" }).evaluate(node => getComputedStyle(node).color), "rgb(17, 34, 51)");
    assert.match(await page.locator("#token-color-accent-error").textContent(), /opaque hex/);

    await appearance.focus();
    await page.keyboard.press("ArrowDown");
    assert.equal(await appearance.inputValue(), "dark");
    const originalDark = await accent.inputValue();
    assert.notEqual(originalDark, originalLight);
    await accent.fill("#ffffff");
    await appearance.selectOption("light");
    assert.equal(await accent.getAttribute("aria-invalid"), "true");
    await page.getByRole("button", { name: "Reset selected appearance" }).focus();
    await page.keyboard.press("Enter");
    assert.equal(await accent.inputValue(), originalLight);
    assert.equal(await accent.getAttribute("aria-invalid"), "false");
    await appearance.selectOption("dark");
    assert.equal(await accent.inputValue(), "#ffffff");

    await page.getByLabel("Scope class (without a dot)").fill("product-theme");
    assert.match(await output.inputValue(), /^\.product-theme\[data-theme="dark"\]/);
    const exported = await output.inputValue();
    assert.deepEqual(await page.evaluate(css => {
      const sheet = document.createElement("style");
      sheet.textContent = css;
      const scope = document.createElement("section");
      scope.className = "product-theme";
      scope.dataset.theme = "dark";
      const other = document.createElement("section");
      other.className = "different-theme";
      other.dataset.theme = "dark";
      document.head.append(sheet);
      document.body.append(scope, other);
      const result = {
        scoped: getComputedStyle(scope).getPropertyValue("--wm-color-accent").trim(),
        outside: getComputedStyle(other).getPropertyValue("--wm-color-accent").trim(),
      };
      sheet.remove();
      scope.remove();
      other.remove();
      return result;
    }, exported), { scoped: "#ffffff", outside: originalDark });
    await page.getByRole("button", { name: "Copy CSS", exact: true }).click();
    await page.getByText("CSS copied.", { exact: true }).waitFor();
    assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n"), await output.inputValue());
    await page.getByLabel("Scope class (without a dot)").fill("x } body");
    assert.equal(await page.getByRole("button", { name: "Copy CSS", exact: true }).isDisabled(), true);
    await page.getByLabel("Export target").selectOption("document");
    assert.match(await output.inputValue(), /^:root\[data-theme="dark"\]/);
    assert.equal(await page.getByLabel("Scope class (without a dot)").isDisabled(), true);
    await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error("Clipboard denied"); }; });
    await page.getByRole("button", { name: "Copy CSS", exact: true }).click();
    await page.getByText(/Copy failed: Clipboard denied/).waitFor();
    assert.equal(await output.evaluate(node => node === document.activeElement), true);

    await appearance.selectOption("light");
    await page.getByLabel("Secondary text", { exact: true }).fill("#777777");
    await page.getByLabel("Solid card surface", { exact: true }).fill("#ffffff");
    const pair = page.locator("#contrast-results article").filter({ has: page.getByRole("heading", { name: "Card body / solid card" }) });
    assert.match(await pair.textContent(), new RegExp(`${contrastRatio("#777", "#fff").toFixed(2)}:1 - Warning: below 4.5:1`));
    await page.waitForFunction(() => getComputedStyle(document.querySelector("iframe").contentDocument.querySelector(".wm-card-text")).color === "rgb(119, 119, 119)");
    assert.equal(await frame.locator(".wm-card").evaluate(node => getComputedStyle(node).backgroundColor), "rgb(255, 255, 255)");
    assert.equal(await frame.locator(".wm-card-title").evaluate(node => getComputedStyle(node).fontSize), "24px");
    const length = page.getByLabel("Content padding", { exact: true });
    await length.fill("65px");
    assert.equal(await length.getAttribute("aria-invalid"), "true");
    await length.fill("2rem");
    await page.waitForFunction(() => getComputedStyle(document.querySelector("iframe").contentDocument.querySelector(".wm-card-body")).paddingTop === "32px");

    const downloadEvent = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download preset", exact: true }).click();
    const download = await downloadEvent;
    assert.equal(download.suggestedFilename(), "wintermuted-theme-preset.json");
    const preset = await readFile(await download.path(), "utf8");
    assert.equal(preset, await page.getByLabel("Preset JSON", { exact: true }).inputValue());
    const data = JSON.parse(preset);
    assert.equal(data.themes.light["--wm-space-4"], "2rem");
    assert.equal(data.themes.dark["--wm-color-accent"], "#ffffff");
    await page.getByRole("button", { name: "Copy share link", exact: true }).click();
    await page.getByText(/Select and copy the share link manually/).waitFor();
    const shareLink = page.getByLabel("Copyable share link", { exact: true });
    assert.equal(await shareLink.evaluate(node => node === document.activeElement), true);
    const shared = await context.newPage();
    await shared.goto(await shareLink.inputValue());
    await shared.getByText(/Preset imported for light and dark/).waitFor();
    assert.equal(await shared.getByLabel("Content padding", { exact: true }).inputValue(), "2rem");
    await shared.getByLabel("Preview appearance").selectOption("dark");
    assert.equal(await shared.getByLabel("Accent text and focus", { exact: true }).inputValue(), "#ffffff");
    await shared.close();

    await page.getByRole("button", { name: "Reset selected appearance" }).click();
    const localPadding = await length.inputValue();
    const json = page.getByLabel("Preset JSON", { exact: true });
    await json.fill('{"schemaVersion":2}');
    await page.getByRole("button", { name: "Import preset JSON", exact: true }).click();
    await page.getByText(/Preset not imported:.*Existing drafts are unchanged/).waitFor();
    assert.equal(await length.inputValue(), localPadding);
    assert.equal(await json.getAttribute("aria-invalid"), "true");
    await json.fill(preset);
    await page.getByRole("button", { name: "Import preset JSON", exact: true }).focus();
    await page.keyboard.press("Enter");
    await page.getByText(/Preset imported for light and dark/).waitFor();
    assert.equal(await length.inputValue(), "2rem");
    assert.equal(await json.getAttribute("aria-invalid"), "false");
    await page.getByRole("button", { name: "Reset selected appearance" }).click();
    await page.getByLabel("Choose a preset JSON file").setInputFiles({
      name: "theme.json", mimeType: "application/json", buffer: Buffer.from(preset),
    });
    await page.waitForFunction(() => document.getElementById("token-space-4").value === "2rem");
    assert.equal(await page.getByLabel("Choose a preset JSON file").inputValue(), "");
    await page.getByLabel("Choose a preset JSON file").setInputFiles({
      name: "oversized.json", mimeType: "application/json", buffer: Buffer.alloc(16385, " "),
    });
    await page.getByText(/no larger than 16 KB/).waitFor();
    assert.equal(await length.inputValue(), "2rem");

    const artifacts = process.env.WM_BROWSER_ARTIFACT_DIR;
    if (artifacts) await mkdir(artifacts, { recursive: true });
    const starter = page.getByRole("combobox", { name: "Starter preset", exact: true });
    assert.deepEqual(await starter.locator("option").allTextContents(), ["Wintermuted defaults", "Herb", "Citrus", "Tomato", "Oat"]);
    for (const id of ["herb", "citrus", "tomato", "oat"]) {
      const before = await accent.inputValue();
      await starter.selectOption(id);
      assert.equal(await accent.inputValue(), before, "Selection alone must not replace drafts");
      await page.getByRole("button", { name: "Apply starter preset", exact: true }).focus();
      await page.keyboard.press("Enter");
      await page.locator("#starter-status").getByText(/applied to light and dark/).waitFor();
      const palette = JSON.parse(await json.inputValue());
      assert.equal(await length.inputValue(), localPadding, "Starter palettes must not carry previous spacing edits");
      for (const theme of ["light", "dark"]) {
        await appearance.selectOption(theme);
        assert.equal(await accent.inputValue(), palette.themes[theme]["--wm-color-accent"]);
        await page.waitForFunction(({ theme, color }) => {
          const root = document.querySelector("iframe").contentDocument.documentElement;
          return root.dataset.theme === theme && getComputedStyle(root).getPropertyValue("--wm-color-bg").trim() === color;
        }, { theme, color: palette.themes[theme]["--wm-color-bg"] });
        assert.doesNotMatch(await page.locator("#contrast-results").textContent(), /Warning: below/);
        if (artifacts) {
          await page.setViewportSize({ width: 1440, height: 1000 });
          await page.locator("#theme-preview").screenshot({ animations: "disabled", path: join(artifacts, `starter-${id}-${theme}.png`) });
        }
      }
    }
    await accent.fill("#123456");
    const starterDownloadEvent = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download preset", exact: true }).click();
    const starterDownload = JSON.parse(await readFile(await (await starterDownloadEvent).path(), "utf8"));
    assert.equal(starterDownload.themes.dark["--wm-color-accent"], "#123456", "Starter palettes stay editable and export current values");
    await page.getByRole("button", { name: "Copy share link", exact: true }).click();
    const starterShared = await context.newPage();
    await starterShared.goto(await shareLink.inputValue());
    await starterShared.getByText(/Preset imported for light and dark/).waitFor();
    await starterShared.getByLabel("Preview appearance").selectOption("dark");
    assert.equal(await starterShared.getByLabel("Accent text and focus", { exact: true }).inputValue(), "#123456");
    await starterShared.close();
    await page.getByRole("button", { name: "Reset selected appearance" }).click();
    assert.equal(await accent.inputValue(), originalDark);
    await appearance.selectOption("light");
    assert.equal(await accent.inputValue(), starterDownload.themes.light["--wm-color-accent"], "Reset must leave the other preset appearance intact");
    await starter.selectOption("original");
    await page.getByRole("button", { name: "Apply starter preset", exact: true }).click();
    assert.equal(await accent.inputValue(), originalLight);
    await appearance.selectOption("dark");
    assert.equal(await accent.inputValue(), originalDark);
    for (const value of ["0.0000001px", "0.0000001rem"]) {
      for (const theme of ["light", "dark"]) {
        await appearance.selectOption(theme);
        await length.fill(value);
      }
      const event = page.waitForEvent("download");
      await page.getByRole("button", { name: "Download preset", exact: true }).click();
      const file = await readFile(await (await event).path());
      assert.equal(JSON.parse(file).themes.dark["--wm-space-4"], value);
      await page.getByRole("button", { name: "Reset selected appearance" }).click();
      await page.getByLabel("Choose a preset JSON file").setInputFiles({
        name: "fractional-theme.json", mimeType: "application/json", buffer: file,
      });
      await page.waitForFunction(value => document.getElementById("token-space-4").value === value, value);
      await page.getByRole("button", { name: "Copy share link", exact: true }).click();
      const fractionalShared = await context.newPage();
      await fractionalShared.goto(await shareLink.inputValue());
      await fractionalShared.getByText(/Preset imported for light and dark/).waitFor();
      assert.equal(await fractionalShared.getByLabel("Content padding", { exact: true }).inputValue(), value);
      await fractionalShared.getByLabel("Preview appearance").selectOption("dark");
      assert.equal(await fractionalShared.getByLabel("Content padding", { exact: true }).inputValue(), value);
      await fractionalShared.close();
    }
    await starter.selectOption("oat");
    await page.getByRole("button", { name: "Apply starter preset", exact: true }).click();
    for (const theme of ["light", "dark"]) {
      await appearance.selectOption(theme);
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        if (width <= 1000) {
          await page.waitForFunction(() => document.querySelector(".docs-sidebar").getBoundingClientRect().right <= 0);
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
        assert.equal(await frame.locator("html").evaluate(node => node.scrollWidth <= window.innerWidth), true);
        await frame.getByLabel("Project name").focus();
        await page.keyboard.press("Tab");
        assert.equal(await frame.getByLabel("Project status").evaluate(node => node === document.activeElement), true);
        if (artifacts) {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({ animations: "disabled", path: join(artifacts, `theme-playground-${theme}-${width}.png`) });
          await page.locator('section[aria-labelledby="preset-heading"]').screenshot({ path: join(artifacts, `theme-presets-${theme}-${width}.png`) });
        }
      }
    }
    assert.deepEqual(await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      accent: getComputedStyle(document.documentElement).getPropertyValue("--wm-color-accent").trim(),
      storage: { ...localStorage },
    })), hostBefore);
    await page.reload();
    await accent.waitFor();
    assert.equal(await accent.inputValue(), originalLight, "Drafts must not persist across reloads");
    assert.match(await output.inputValue(), /No token overrides/);
    assert.deepEqual(failures, []);
    await context.close();
  } finally {
    await browser?.close();
    await server.close();
  }
});
