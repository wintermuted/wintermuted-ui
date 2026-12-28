import type { LoadStatusProps } from "../interfaces.js";
import { cx } from "../utils.js";
import { Button } from "./Button.js";

/** Returns the error messages and then the warnings, joined with spaces. */
const joinMessages = (errors: readonly string[], warnings: readonly string[]) =>
  [...errors, ...warnings].join(" ");

/**
 * Shows the load state of a piece of data: errors with a retry button, warnings, or a loading
 * indicator.
 *
 * Renders nothing when there are no issues or warnings and nothing is loading. Errors are announced
 * as alerts and warnings as status messages. Retry calls every issue's `retry`. Clicks and key
 * presses don't propagate past it, so it can sit inside a clickable element.
 */
export function LoadStatus({
  issues,
  warnings = [],
  loading = false,
  labels,
  formatMessage = joinMessages,
  renderHelp,
  retryIcon,
  loadingIcon,
  className,
}: LoadStatusProps) {
  if (!issues.length && !loading && !warnings.length) return null;
  const message =
    issues.length || warnings.length
      ? formatMessage(
          issues.map((issue) => issue.message),
          warnings,
        )
      : "";
  const tone = issues.length ? "error" : "warning";

  return (
    <span
      className={cx("wm-load-status", tone === "warning" && "wm-load-status-warning", className)}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {message && (
        <>
          <span
            role={tone === "error" ? "alert" : "status"}
            className={renderHelp ? "wm-sr-only" : undefined}
          >
            {message}
          </span>
          {renderHelp?.({ message, tone })}
          {issues.some((issue) => issue.retry) && (
            <Button
              size="sm"
              variant="ghost"
              className="wm-load-status-retry"
              aria-label={labels.retry}
              disabled={loading}
              onClick={(event) => {
                event.preventDefault();
                issues.forEach((issue) => issue.retry?.());
              }}
            >
              {retryIcon ?? labels.retry}
            </Button>
          )}
        </>
      )}
      {loading && !issues.length && (
        <span role="status" aria-label={labels.loading} className="wm-load-status-loading">
          {loadingIcon ?? labels.loading}
        </span>
      )}
    </span>
  );
}
