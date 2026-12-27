import { useRef, useState } from "react";
import {
  Button,
  Checkbox,
  Dialog,
  FieldGroup,
  Input,
  Popover,
  Textarea,
} from "@wintermuted/ui-react";
import { InvoiceTable } from "./InvoiceTable";
import { locale } from "./sample-data";
import "./StressWorkspace.css";

const records = Array.from({ length: 12 }, (_, index) => ({
  id: `stress-invoice-${String(index + 1).padStart(2, "0")}`,
  customer: `Record ${String(index + 1).padStart(2, "0")} - Gemeinsame Dokumentation und Referenzmaterialien fuer internationale Arbeitsgruppen`,
  total: [240, 85.5, 120][index % 3],
}));

/**
 * Shows a long-content review workspace that combines a searchable invoice table with a dialog,
 * nested popovers and local drafts, to stress layout, density and layered focus handling.
 */
export function StressWorkspace({
  narrow = false,
  compact = false,
}: {
  /** Whether to constrain the workspace to 320 px to simulate a narrow container. */
  narrow?: boolean;
  /** Whether to mark the workspace with compact density. */
  compact?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("Shared documentation workspace");
  const [note, setNote] = useState("Review the translated labels before approving this workspace.");
  const [saved, setSaved] = useState(note);
  const [reviewed, setReviewed] = useState(false);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const rows = records.filter((record) =>
    record.customer.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <section
      aria-label="Composition stress workspace"
      className="wm-stress-workspace"
      data-density={compact ? "compact" : "default"}
      style={{
        inlineSize: narrow ? "320px" : "100%",
        maxInlineSize: "100%",
        minInlineSize: 0,
        display: "grid",
        gap: "var(--wm-space-4)",
      }}
    >
      <h3>Shared workspace review and invoice reconciliation</h3>
      <p>
        Long record names, editable filters, sorting and a review dialog share one container. Only
        the table scrolls horizontally; popovers use the native top layer, not the table scroller.
      </p>
      <div
        style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: "var(--wm-space-3)" }}
      >
        <div style={{ flex: "1 1 14rem", minInlineSize: 0 }}>
          <FieldGroup
            label="Search reconciliation records"
            hint="Try Record 12 to isolate the final invoice."
          >
            <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </FieldGroup>
        </div>
        <Button variant="secondary" disabled={!query} onClick={() => setQuery("")}>
          Clear record search
        </Button>
        <Button onClick={() => setOpen(true)}>Review workspace</Button>
      </div>
      <p role="status">
        {rows.length} {rows.length === 1 ? "invoice" : "invoices"} available
      </p>
      <InvoiceTable invoices={rows} locale={locale} label="Workspace invoices" />
      <p role="status">Saved review note: {saved}</p>
      <Dialog
        open={open}
        title="Review shared workspace"
        onClose={() => {
          setEditing(false);
          setOpen(false);
        }}
      >
        <div style={{ display: "grid", gap: "var(--wm-space-4)" }}>
          <FieldGroup
            label="Review workspace name"
            hint="Closing the dialog retains this local draft."
          >
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </FieldGroup>
          <Popover
            label="Edit review note"
            open={editing}
            onOpenChange={setEditing}
            initialFocusRef={noteRef}
          >
            <div style={{ display: "grid", gap: "var(--wm-space-3)" }}>
              <FieldGroup
                label="Review note"
                hint="Save commits the note locally; Escape keeps the draft for reopening."
              >
                <Textarea
                  ref={noteRef}
                  rows={4}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </FieldGroup>
              <Popover label="Review checklist">
                <FieldGroup label="Translated labels and invoice totals have been reviewed">
                  <Checkbox
                    checked={reviewed}
                    onChange={(event) => setReviewed(event.target.checked)}
                  />
                </FieldGroup>
                <p>
                  Escape dismisses this checklist first, leaving the note and modal workspace open.
                </p>
              </Popover>
              <Button onClick={() => setSaved(note)} disabled={note === saved}>
                Save review note
              </Button>
              <p role="status">
                {note === saved ? "Review note saved locally." : "Unsaved review note."}
              </p>
            </div>
          </Popover>
          <p>
            Escape closes the innermost open layer and returns focus to its surviving opener.
            Reopening preserves drafts and checklist state. No server or storage is used.
          </p>
        </div>
      </Dialog>
    </section>
  );
}
