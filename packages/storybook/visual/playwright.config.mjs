import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";

if (process.platform !== "linux" || process.env.WM_VISUAL_ENV !== "playwright-1.65.1-noble") {
  throw new Error(
    "Visual comparisons and baseline updates require the mcr.microsoft.com/playwright:v1.65.1-noble container. See packages/storybook/README.md.",
  );
}
const baseURL = process.env.STORYBOOK_TEST_URL || "http://127.0.0.1:6007/";
if (!baseURL.endsWith("/") || !["http:", "https:"].includes(new URL(baseURL).protocol)) {
  throw new Error("STORYBOOK_TEST_URL must be an HTTP(S) Storybook base URL with a trailing slash");
}
const root = fileURLToPath(new URL("../../../", import.meta.url));

export default defineConfig({
  testDir: fileURLToPath(new URL(".", import.meta.url)),
  testMatch: "stories.spec.mjs",
  snapshotPathTemplate: "{testDir}/baselines/{projectName}/{arg}{ext}",
  outputDir: `${root}test-results/visual`,
  reporter: [
    ["list"],
    ["html", { outputFolder: `${root}playwright-report/visual`, open: "never" }],
  ],
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 30000,
  updateSnapshots: "none",
  expect: {
    timeout: 5000,
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      scale: "css",
      threshold: 0.2,
      maxDiffPixels: 0,
    },
  },
  use: {
    browserName: "chromium",
    headless: true,
    baseURL,
    deviceScaleFactor: 1,
    locale: "en-US",
    timezoneId: "UTC",
    reducedMotion: "reduce",
    serviceWorkers: "block",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: ["light", "dark"].flatMap((theme) => [
    { name: `${theme}-narrow`, use: { colorScheme: theme, viewport: { width: 390, height: 844 } } },
    { name: `${theme}-wide`, use: { colorScheme: theme, viewport: { width: 1280, height: 900 } } },
  ]),
  webServer: process.env.STORYBOOK_TEST_URL
    ? undefined
    : {
        command: "node packages/storybook/visual/server.mjs",
        cwd: root,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 15000,
      },
});
