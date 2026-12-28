import type { StorybookConfig } from "@storybook/react-vite";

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
  refs: {
    "game-of-life": {
      title: "Game of Life",
      url: "https://wintermuted.github.io/game-of-life/storybook/",
    },
    "icon-builder": {
      title: "Icon Builder",
      url: "https://wintermuted.github.io/icon-builder/storybook/",
    },
    overworld: {
      title: "Overworld",
      url: "https://wintermuted.github.io/overworld/storybook/",
    },
  },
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
