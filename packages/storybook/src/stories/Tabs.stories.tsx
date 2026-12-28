import type { Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { expect, fn, waitFor } from "storybook/test";
import { Tabs, type TabsProps } from "@wintermuted/ui-react";

function TabsExample(args: TabsProps) {
  const [, updateArgs] = useArgs<TabsProps>();
  return (
    <Tabs
      {...args}
      onValueChange={(value) => {
        if (value !== args.value) updateArgs({ value });
        args.onValueChange?.(value);
      }}
    />
  );
}

const meta = {
  title: "Components/Navigation/Tabs",
  id: "components-tabs",
  component: Tabs,
  render: TabsExample,
  args: {
    label: "Project details",
    value: "overview",
    onValueChange: fn(),
    items: [
      { id: "overview", label: "Overview", content: <p>Project summary and recent activity.</p> },
      { id: "settings", label: "Settings", content: <p>Project settings and preferences.</p> },
      { id: "billing", label: "Billing", content: <p>Billing details.</p>, disabled: true },
    ],
  },
  argTypes: {
    label: { control: "text" },
    value: { control: "select", options: ["overview", "settings"] },
    items: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Controlled tabs with a disabled item. Use Left/Right, Home, and End to navigate; selection stays synchronized with Controls.",
      },
    },
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const SettingsSelected: Story = { args: { value: "settings" } };

export const TwoColumnGrid: Story = {
  argTypes: {
    value: { control: "select", options: ["overview", "settings", "activity", "members"] },
  },
  args: {
    className: "wm-tabs-grid",
    items: [
      { id: "overview", label: "Overview", content: <p>Project summary and recent activity.</p> },
      { id: "settings", label: "Settings", content: <p>Project settings and preferences.</p> },
      { id: "billing", label: "Billing", content: <p>Billing details.</p>, disabled: true },
      { id: "activity", label: "Activity", content: <p>Recent project updates.</p> },
      { id: "members", label: "Members", content: <p>Workspace contributors.</p> },
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          "The theme's opt-in wm-tabs-grid class arranges the existing tab bar into two columns, including at narrow widths. Left/Right, Home/End, disabled-item skipping and controlled state are unchanged; no React-specific grid implementation is needed.",
      },
    },
  },
};

const interactionValueChange = fn<(value: string) => void>();

export const ControlledInteraction: Story = {
  args: { onValueChange: interactionValueChange },
  parameters: {
    test: { restoreMocks: false },
    docs: {
      description: {
        story:
          "Replay the Interactions panel to select Settings, skip disabled Billing with ArrowRight, and restore Overview. The same useArgs render keeps Controls synchronized.",
      },
    },
  },
  play: async ({ args, canvas, userEvent, step }) => {
    interactionValueChange.mockClear();
    const overview = canvas.getByRole("tab", { name: "Overview" });
    const settings = canvas.getByRole("tab", { name: "Settings" });
    await step("Select Settings through the controlled callback", async () => {
      await userEvent.click(overview);
      await expect(args.onValueChange).toHaveBeenLastCalledWith("overview");
      await userEvent.click(settings);
      await waitFor(async () => {
        await expect(settings).toHaveAttribute("aria-selected", "true");
        await expect(canvas.getByRole("tabpanel", { name: "Settings" })).toBeVisible();
      });
      await expect(args.onValueChange).toHaveBeenLastCalledWith("settings");
    });
    await step("Skip disabled Billing and return to Overview", async () => {
      await expect(canvas.getByRole("tab", { name: "Billing" })).toBeDisabled();
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(async () => {
        await expect(overview).toHaveAttribute("aria-selected", "true");
        await expect(canvas.getByRole("tabpanel", { name: "Overview" })).toBeVisible();
      });
      await expect(overview).toHaveFocus();
      await expect(args.onValueChange).toHaveBeenLastCalledWith("overview");
    });
  },
};

export const RightToLeft: Story = {
  args: { dir: "rtl" },
  parameters: {
    docs: {
      description: {
        story:
          "Inherited RTL: Left moves forward in source order, Right moves backward. Home/End are unchanged. Enable a Windows contrast theme to inspect selected underline and keyboard focus.",
      },
    },
  },
};

export const NestedDirection: Story = {
  decorators: [
    (Story) => (
      <div dir="rtl">
        <p>RTL parent with an independent LTR tablist.</p>
        <Story />
      </div>
    ),
  ],
  args: { dir: "ltr" },
  parameters: {
    docs: {
      description: {
        story:
          "A nested native dir override wins over the parent's RTL layout. Selection and retained panels keep their ordinary controlled contract.",
      },
    },
  },
};
