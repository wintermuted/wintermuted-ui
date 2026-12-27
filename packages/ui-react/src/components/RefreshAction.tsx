import { forwardRef } from "react";
import type { RefreshActionProps } from "../interfaces.js";
import { Button } from "./Button.js";

/**
 * Shows a button that reloads data and reflects the load state in its label.
 *
 * It shows the loading label and is disabled while loading, the retry label after an error, and the
 * idle label otherwise.
 */
export const RefreshAction = forwardRef<HTMLButtonElement, RefreshActionProps>(
  function RefreshAction({ loading, error, onRefresh, labels, disabled, ...buttonProps }, ref) {
    return (
      <Button
        {...buttonProps}
        ref={ref}
        type="button"
        onClick={onRefresh}
        disabled={loading || disabled}
        aria-busy={loading}
      >
        {loading ? labels.loading : error ? labels.retry : labels.idle}
      </Button>
    );
  },
);
