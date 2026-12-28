import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
  title: "Foundations/Examples",
  id: "foundations-examples",
  tags: ["!autodocs", "!dev"],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Typography: Story = {
  globals: { theme: "light" },
  render: () => (
    <article className="wm-storybook-stack">
      <h1>Theme document heading</h1>
      <h2>Theme section heading</h2>
      <h3>Theme subsection heading</h3>
      <p>
        Body copy uses the theme font stack and document line height. These are native elements
        styled by base.css, not Storybook Docs heading styles.
      </p>
      <p style={{ fontSize: "var(--wm-text-sm)" }}>
        Small text uses --wm-text-sm without scaling the document.
      </p>
      <p>
        <a href="../showcase/typography.html" target="_blank" rel="noreferrer">
          Showcase typography
        </a>{" "}
        and <code>--wm-font-sans</code> inline code.
      </p>
    </article>
  ),
};

export const DarkTypography: Story = {
  ...Typography,
  globals: { theme: "dark" },
};
