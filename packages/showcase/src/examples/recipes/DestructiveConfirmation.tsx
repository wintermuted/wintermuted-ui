import { useEffect, useId, useRef, useState } from "react";
import { Alert, Button, Dialog } from "@wintermuted/ui-react";

/**
 * Lets the user delete a demo reading list after confirming in a dialog, and shows an error
 * in the dialog if deletion fails.
 *
 * `onDelete` is called with the list id and defaults to resolving immediately.
 */
export function DestructiveConfirmation({
  onDelete = async () => {},
}: {
  onDelete?: (id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState(false);
  const descriptionId = useId();
  const resultRef = useRef<HTMLParagraphElement>(null);
  const pending = useRef(false);

  useEffect(() => {
    // The trigger is removed on success; focus a surviving result after Dialog restores focus.
    if (deleted) queueMicrotask(() => resultRef.current?.focus());
  }, [deleted]);

  function close() {
    if (!pending.current) {
      setOpen(false);
      setError(false);
    }
  }
  async function confirm() {
    if (pending.current) return;
    pending.current = true;
    setDeleting(true);
    setError(false);
    try {
      await onDelete("draft-reading-list");
      setOpen(false);
      setDeleted(true);
    } catch {
      setError(true);
    } finally {
      pending.current = false;
      setDeleting(false);
    }
  }

  return (
    <section aria-label="Delete a saved list">
      <p>
        Draft reading list contains 3 saved document references. Deleting this list does not delete
        the documents.
      </p>
      {deleted ? (
        <>
          <p role="status" tabIndex={-1} ref={resultRef}>
            Draft reading list deleted for this demo session.
          </p>
          <Button variant="secondary" onClick={() => setDeleted(false)}>
            Reset demo
          </Button>
        </>
      ) : (
        <Button
          variant="danger"
          onClick={() => {
            setError(false);
            setOpen(true);
          }}
        >
          Delete draft reading list
        </Button>
      )}
      <Dialog
        open={open}
        onClose={close}
        title="Delete draft reading list?"
        aria-describedby={descriptionId}
        aria-busy={deleting}
        closeAction={
          <Button variant="secondary" autoFocus disabled={deleting} onClick={close}>
            Keep list
          </Button>
        }
      >
        <p id={descriptionId}>
          This removes the saved list and its 3 references. This action cannot be undone.
        </p>
        {error ? (
          <Alert tone="danger" role="alert">
            The list could not be deleted. Try again or keep the list.
          </Alert>
        ) : null}
        <Button variant="danger" disabled={deleting} onClick={confirm}>
          {deleting ? "Deleting list..." : "Confirm delete"}
        </Button>
      </Dialog>
      <p>Demo data only. The application owns authorization, deletion, retry, and persistence.</p>
    </section>
  );
}
