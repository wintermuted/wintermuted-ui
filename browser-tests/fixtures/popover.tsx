import { StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Popover } from "@wintermuted/ui-react";

function Fixture() {
  const [open, setOpen] = useState(true);
  const [mounted, setMounted] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const [placement, setPlacement] = useState<"above" | "below">("below");
  const [align, setAlign] = useState<"start" | "end">("start");
  const [deny, setDeny] = useState(false);
  const [reason, setReason] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <div id="scroll-scope">
        <div id="anchor-scope" style={{ marginTop: 450, marginInlineStart: 160 }}>
          {mounted && (
            <Popover
              label="Fixture editor"
              open={open}
              placement={placement}
              align={align}
              initialFocusRef={input}
              triggerProps={{ disabled }}
              onOpenChange={(next, why) => {
                setReason(why);
                if (!deny) setOpen(next);
              }}
            >
              <label>
                Draft <input ref={input} defaultValue="Retained" />
              </label>
              <Button onClick={() => setDeny(!deny)}>Toggle close veto</Button>
              <Button onClick={() => setOpen(false)}>Close programmatically</Button>
              <Button
                onClick={() => {
                  setDisabled(true);
                  setOpen(false);
                }}
              >
                Disable and close
              </Button>
              <Button onClick={() => setMounted(false)}>Unmount editor</Button>
              <Button onClick={() => setPlacement(placement === "below" ? "above" : "below")}>
                Change placement
              </Button>
              <Button onClick={() => setAlign(align === "start" ? "end" : "start")}>
                Change alignment
              </Button>
              <Popover label="Nested fixture">
                <Button onClick={() => setOpen(false)}>Close parent</Button>
              </Popover>
              <input
                aria-label="Handled Escape"
                onKeyDown={(event) => {
                  if (event.key === "Escape") event.preventDefault();
                }}
              />
            </Popover>
          )}
        </div>
      </div>
      <Button>Outside fixture</Button>
      <output aria-label="Dismissal reason">{reason}</output>
    </>
  );
}
createRoot(document.getElementById("fixture")!).render(
  <StrictMode>
    <Fixture />
  </StrictMode>,
);
