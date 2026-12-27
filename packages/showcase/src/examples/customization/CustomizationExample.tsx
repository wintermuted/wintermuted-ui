import { useState } from "react";
import { Button } from "@wintermuted/ui-react";
import "./customization.css";

/**
 * Shows a review workspace whose buttons are customized with native props, an inline style and
 * application CSS.
 */
export function CustomizationExample() {
  const [reviewed, setReviewed] = useState(false);
  return (
    <section
      className="review-workspace"
      data-density="comfortable"
      aria-label="React review workspace"
    >
      <h3>Review workspace</h3>
      <p>Native props and application state; the same CSS as the HTML example.</p>
      <div className="review-actions">
        <Button
          variant="primary"
          className="review-action"
          style={{ borderRadius: "var(--wm-radius-pill)" }}
          aria-pressed={reviewed}
          onClick={() => setReviewed((value) => !value)}
        >
          Mark reviewed
        </Button>
        <Button className="review-action" disabled>
          Review unavailable
        </Button>
      </div>
      <p role="status">{reviewed ? "Marked reviewed for this visit." : "Not yet reviewed."}</p>
    </section>
  );
}
