import React, { useState } from "react";
import { Button, CodePreview } from "@wintermuted/ui-react";

/** Shows a code preview whose counter button and source update together. */
export default function CodePreviewExample() {
  const [count, setCount] = useState(0);
  return (
    <CodePreview
      code={
        <pre className="code-block" tabIndex={0} role="region" aria-label="Button source">
          <code>{`<button class="wm-btn wm-btn-primary" type="button">Count: ${count}</button>`}</code>
        </pre>
      }
    >
      <Button onClick={() => setCount((value) => value + 1)}>Count: {count}</Button>
    </CodePreview>
  );
}
