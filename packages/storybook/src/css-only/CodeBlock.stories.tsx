import { useId, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
  title: "CSS-only/Code block",
  id: "css-code-block",
  args: {
    language: "html",
    source: '<span class="wm-tag">TypeScript</span>',
  },
  argTypes: {
    language: { control: "text" },
    source: { control: "text" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The public code-block.css supplies .code-sample, .code-block, and .code-copy-btn; the language header comes from data-lang. Load tokens.css before modular code-block.css. Plain pre/code markup is shown without a syntax-highlighting dependency. Clipboard operations and status/error feedback are application-owned, not supplied by CSS or the showcase runtime. See showcase code-block.html for the separate showcase.js/Prism integration.",
      },
    },
  },
  render: function CodeExample({ language, source }) {
    const [message, setMessage] = useState("");
    const [copying, setCopying] = useState(false);
    const statusId = useId();
    async function copy() {
      if (copying) return;
      setCopying(true);
      setMessage("");
      try {
        if (!navigator.clipboard?.writeText) {
          setMessage("Clipboard unavailable. Select the code and copy it manually.");
          return;
        }
        await navigator.clipboard.writeText(source);
        setMessage("Code copied.");
      } catch {
        setMessage("Copy failed. Select the code and copy it manually, or try again.");
      } finally {
        setCopying(false);
      }
    }
    return (
      <>
        <div className="code-sample" data-lang={language}>
          <button
            className="code-copy-btn"
            type="button"
            aria-label={copying ? "Copying code" : "Copy code"}
            aria-describedby={statusId}
            aria-disabled={copying}
            aria-busy={copying}
            onClick={copy}
          >
            {copying ? "Copying" : "Copy"}
          </button>
          <pre
            className="code-block"
            tabIndex={0}
            role="region"
            aria-label={`${language} code sample`}
          >
            <code>{source}</code>
          </pre>
        </div>
        <p id={statusId} role="status">
          {message}
        </p>
      </>
    );
  },
} satisfies Meta<{ language: string; source: string }>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Multiline: Story = {
  args: {
    language: "css",
    source: ".project-tags {\n  display: flex;\n  flex-wrap: wrap;\n  gap: var(--wm-space-2);\n}",
  },
};
