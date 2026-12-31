import { createElement } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { defineAppSwitcher } from "@wintermuted/ui-app-switcher";

defineAppSwitcher();

const meta = {
  title: "Integrations/App switcher",
  id: "integrations-app-switcher",
  render: () =>
    createElement("wm-app-switcher", {
      label: "Apps",
      "close-label": "Close apps",
      "built-in-only": "",
    }),
  parameters: {
    docs: {
      story: { inline: false, height: "480px" },
      description: {
        component:
          "The framework-neutral app switcher uses the built-in list in this example. In an app it refreshes the list on first use.",
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const OpenDrawer: Story = {
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector("wm-app-switcher")?.shadowRoot;
    const trigger = root?.querySelector("button");
    const drawer = root?.querySelector("nav");
    if (!trigger || !drawer) throw new Error("The app switcher did not render.");
    trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(drawer).toBeVisible();
  },
};
