import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Tooltip } from "@wintermuted/ui-react";
import "@wintermuted/ui-theme/index.css";

/** Shows a right-placed tooltip on a button whose label grows when it's activated, like a button that shows its progress. */
function SyncButton() {
  const [busy, setBusy] = useState(false);
  return (
    <Tooltip text="Sync saved routes now" placement="right">
      <Button onClick={() => setBusy(true)}>{busy ? "Syncing all saved routes" : "Sync"}</Button>
    </Tooltip>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <div style={{ display: "flex", gap: 160, padding: 120 }}>
      <Tooltip text="Save without publishing">
        <Button>Save draft</Button>
      </Tooltip>
      <Tooltip text="Additional actions" placement="right">
        <Button>More</Button>
      </Tooltip>
    </div>
    {/* A results column that scrolls, so it clips its content sideways too (#241). */}
    <div
      data-scroller
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 16,
        inlineSize: 200,
        marginInlineStart: 120,
        padding: 8,
        overflowY: "auto",
        border: "1px solid",
      }}
    >
      <Tooltip text="Bookmark this route for later">
        <Button>Bookmark</Button>
      </Tooltip>
      <Tooltip text="Show this route on the map" placement="right">
        <Button>Map</Button>
      </Tooltip>
    </div>
    <div style={{ padding: 120 }}>
      <SyncButton />
    </div>
  </StrictMode>,
);
