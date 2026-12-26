import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Button, Tooltip } from "@wintermuted/ui-react";
import "@wintermuted/ui-theme/index.css";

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
  </StrictMode>,
);
