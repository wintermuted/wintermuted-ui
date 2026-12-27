import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
  title: "CSS-only/Tags",
  id: "css-tags",
  parameters: {
    docs: {
      description: {
        component:
          "Read-only metadata uses .wm-tag; emphasized metadata or real links use .wm-tag-accent. These are not Badge tones, selectable chips, or removable filters. CSS supplies presentation, not interaction. The shared preview loads @wintermuted/ui-theme/index.css; modular consumers need tokens.css and styles/components/tag.css. See the showcase tags.html examples.",
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Metadata: Story = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--wm-space-2)" }}>
      <span className="wm-tag">TypeScript</span>
      <span className="wm-tag">CSS</span>
      <span className="wm-tag-accent">Design system</span>
    </div>
  ),
};

export const LinkedReference: Story = {
  render: () => (
    <p>
      Project reference:{" "}
      <a className="wm-tag-accent" href="../showcase/tags.html" target="_parent">
        Tags integration guide
      </a>
    </p>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "A native link remains keyboard operable. The relative URL opens the matching sibling showcase, including in nested PR previews; local showcase development runs separately on port 4174.",
      },
    },
  },
};
