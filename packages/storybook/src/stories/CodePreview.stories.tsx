import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Button, CodePreview } from "@wintermuted/ui-react";
import { PrismCodeBlock } from "@wintermuted/ui-react-prism";
import "@wintermuted/ui-prism/styles/prism.css";

const source = '<button class="wm-btn wm-btn-primary" type="button">Start a project</button>';

const meta = {
  title: "Components/Layout/CodePreview",
  id: "components-codepreview",
  component: CodePreview,
  args: {
    children: <Button>Start a project</Button>,
    code: (
      <div className="code-sample" data-lang="html">
        <pre className="code-block" tabIndex={0} role="region" aria-label="Button source">
          <code>{source}</code>
        </pre>
      </div>
    ),
  },
  argTypes: {
    children: { control: false },
    code: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "A padded live preview and flush source pane, with both slots kept mounted. Supply code as a rendered node; the layout does not generate source, initialize a highlighter, or perform clipboard operations. The theme's code-preview.css includes code-block styling.",
      },
    },
  },
} satisfies Meta<typeof CodePreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Narrow: Story = { args: { style: { maxWidth: "18rem" } } };
export const Highlighted: Story = {
  args: { code: <PrismCodeBlock language="html" source={source} /> },
  parameters: {
    docs: {
      description: {
        story:
          "Composes the separately installed optional Prism wrapper and syntax stylesheet; core CodePreview stays vendor-free.",
      },
    },
  },
};

export const Interactive: Story = {
  render: function InteractivePreview(args) {
    const [clicks, setClicks] = useState(0);
    return (
      <CodePreview
        {...args}
        code={
          <div className="code-sample" data-lang="html">
            <pre className="code-block" tabIndex={0} role="region" aria-label="Live button source">
              <code>{`<button class="wm-btn wm-btn-primary" type="button">Preview clicks: ${clicks}</button>`}</code>
            </pre>
          </div>
        }
      >
        <Button onClick={() => setClicks((value) => value + 1)}>Preview clicks: {clicks}</Button>
      </CodePreview>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Preview clicks: 0" });
    await userEvent.click(button);
    await expect(button).toHaveTextContent("Preview clicks: 1");
    await expect(button).toHaveFocus();
    await expect(canvas.getByRole("region", { name: "Live button source" })).toHaveTextContent(
      "Preview clicks: 1",
    );
  },
};
