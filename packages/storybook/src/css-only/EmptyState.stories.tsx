import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
  title: "CSS-only/Empty state",
  id: "css-empty-state",
  parameters: {
    docs: {
      description: {
        component:
          "Use .wm-empty-state on semantic HTML with a heading, explanation, and useful next action. CSS only centers and styles the content; it does not detect empty data, fetch results, or announce changes. The preview loads the public theme CSS. Modular consumers need tokens.css and styles/components/empty-state.css, plus button.css for the recovery button. See showcase feedback.html.",
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstUse: Story = {
  render: () => (
    <section className="wm-empty-state" aria-labelledby="empty-first-use-title">
      <h2 id="empty-first-use-title">No subscriptions yet</h2>
      <p>Import transactions first, then run detection to find recurring charges.</p>
      <a href="../showcase/feedback.html" target="_parent">
        Read the empty-state integration guide
      </a>
    </section>
  ),
};

export const NoResults: Story = {
  render: function FilterRecovery() {
    const [query, setQuery] = useState("Archived");
    const filtered = query.length > 0;
    return (
      <form onReset={() => setQuery("")}>
        <label htmlFor="empty-state-query">Document search</label>
        <input
          id="empty-state-query"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
        <button className="wm-btn wm-btn-secondary" type="reset">
          Clear search
        </button>
        <p role="status">{filtered ? "0 documents found" : "1 document found"}</p>
        {filtered ? (
          <section className="wm-empty-state" aria-labelledby="empty-no-results-title">
            <h2 id="empty-no-results-title">No matching documents</h2>
            <p>Clear the search to show all documents.</p>
          </section>
        ) : (
          <ul aria-label="Documents">
            <li>Integration notes</li>
          </ul>
        )}
      </form>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          "A local demo treats every nonempty query as unmatched. The native reset action requests an application-owned reset of the controlled field, switches to the result list, and announces the count. No network, saved preferences, or theme behavior is implemented here.",
      },
    },
  },
};
