// Called only by the CI consumer runner, after library artifacts are compiled.
import assert from "node:assert/strict";
import { cpSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { once } from "node:events";
import { chromium } from "playwright";

export async function checkStarters({
  root,
  temp,
  runNpm,
  themeTarball,
  reactTarball,
  reactVersion,
}) {
  for (const mode of ["css-only", "react", "ssr"]) {
    const directory = join(temp, `starter-${mode}`);
    cpSync(join(root, "starters", mode), directory, { recursive: true });
    const manifestPath = join(directory, "package.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    manifest.dependencies["@wintermuted/ui-theme"] = themeTarball;
    if (mode !== "css-only") {
      manifest.dependencies["@wintermuted/ui-react"] = reactTarball;
      manifest.dependencies.react = reactVersion;
      manifest.dependencies["react-dom"] = reactVersion;
    }
    writeFileSync(manifestPath, JSON.stringify(manifest));
    runNpm(["install", "--ignore-scripts", "--no-audit", "--no-fund"], directory);
    for (const peer of ["react-select", "@wintermuted/ui-react-select"]) {
      assert.equal(existsSync(join(directory, "node_modules", peer)), false);
    }
    if (mode === "css-only") {
      for (const peer of ["react", "react-dom"])
        assert.equal(existsSync(join(directory, "node_modules", peer)), false);
    }
    runNpm(["run", "build"], directory);
    if (mode !== "ssr") {
      const html = readFileSync(join(directory, "dist", "index.html"), "utf8");
      assert.match(html, /<script[^>]+src=/);
      assert.match(html, /<link[^>]+stylesheet/);
      continue;
    }
    const child = spawn(process.execPath, ["server.mjs"], {
      cwd: directory,
      env: { ...process.env, PORT: "0" },
      stdio: ["ignore", "pipe", "inherit"],
    });
    const lines = createInterface({ input: child.stdout });
    let browser;
    try {
      const url = await new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error("SSR starter did not become ready.")),
          30_000,
        );
        lines.on("line", (line) => {
          const match = line.match(/SSR starter: (http:\/\/127\.0\.0\.1:\d+)/);
          if (match) {
            clearTimeout(timer);
            resolve(match[1]);
          }
        });
        child.once("error", (error) => {
          clearTimeout(timer);
          reject(error);
        });
        child.once("exit", (code) => {
          clearTimeout(timer);
          reject(new Error(`SSR starter exited: ${code}`));
        });
      });
      browser = await chromium.launch();
      const page = await browser.newPage();
      const failures = [];
      page.on("pageerror", (error) => failures.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") failures.push(message.text());
      });
      await page.addInitScript(() => {
        localStorage.setItem("ssr-starter:theme", "dark");
        window.addEventListener("securitypolicyviolation", (event) => {
          console.error(`CSP violation: ${event.violatedDirective}`);
        });
      });
      let cssRequests = 0;
      await page.route("**/*.css", async (route) => {
        assert.equal(
          await page.locator("html").getAttribute("data-theme"),
          "dark",
          "Theme bootstrap must execute before stylesheet delivery.",
        );
        cssRequests++;
        await route.continue();
      });
      const response = await page.goto(url);
      assert.equal(response.status(), 200);
      assert.ok(response.headers()["content-security-policy"].includes("nonce-"));
      await page.getByLabel("Appearance").waitFor();
      assert.ok(cssRequests > 0, "SSR must load manifest-emitted CSS.");
      await page.unroute("**/*.css");
      assert.equal(await page.getByLabel("Appearance").inputValue(), "dark");
      assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
      await page.getByRole("button", { name: "Add one" }).click();
      assert.equal(await page.getByRole("status").textContent(), "Count: 1");
      await page.getByLabel("Appearance").selectOption("light");
      assert.equal(await page.evaluate(() => localStorage.getItem("ssr-starter:theme")), "light");
      assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
      assert.deepEqual(failures, [], "SSR hydration, browser runtime, and CSP must be error-free.");
    } finally {
      if (browser) await browser.close();
      lines.close();
      if (child.exitCode === null && child.signalCode === null) {
        const exited = once(child, "exit");
        child.kill();
        await exited;
      }
    }
  }
  console.log("Copied CSS-only, React, and SSR starters built; SSR hydration and CSP passed.");
}
