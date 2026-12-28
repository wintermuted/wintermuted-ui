import { readFileSync } from "node:fs";
import type { StorybookConfig } from "@storybook/react-vite";

/** An app that the showcase links to, with its Storybook directory when it publishes one. */
type App = { title: string; url: string; storybook?: string };

// Each app's URL is set once in the showcase's apps.json, which also feeds the showcase's links.
const apps: Record<string, App> = JSON.parse(
  readFileSync(new URL("../../showcase/src/apps.json", import.meta.url), "utf8"),
);
const refs = Object.fromEntries(
  Object.entries(apps).flatMap(([id, app]) =>
    app.storybook
      ? [[id, { title: app.title, url: new URL(app.storybook, app.url).href }] as const]
      : [],
  ),
);

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: [
    "../src/stories/**/*.stories.tsx",
    "../src/recipes/**/*.stories.tsx",
    "../src/foundations/**/*.stories.tsx",
    "../src/foundations/**/*.mdx",
    "../src/css-only/**/*.stories.tsx",
    "../src/integrations/**/*.stories.tsx",
  ],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  refs,
  typescript: { reactDocgen: "react-docgen" },
  core: { disableTelemetry: true },
  viteFinal(config) {
    config.base = "./";
    // Raised to keep native :dir(), which the theme no longer uses (ADR 0020); kept so visual baselines don't move.
    config.build = { ...config.build, cssTarget: ["chrome120", "firefox120", "safari17.4"] };
    return config;
  },
};

export default config;
