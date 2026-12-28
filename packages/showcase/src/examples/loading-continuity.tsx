import { useState } from "react";
import { Button, Input, LoadStatus, RefreshAction, Skeleton, Table } from "@wintermuted/ui-react";

/**
 * Shows records that stay visible while they refresh and after a refresh fails, with buttons that
 * settle the simulated request.
 *
 * Demo controls settle requests explicitly; real requests and snapshot policy belong to the host.
 * The optional `initialSnapshot` is the snapshot shown at first. When it is `null`, the default,
 * the records start loading with a placeholder.
 */
export function LoadingContinuityRecipe({
  initialSnapshot = null,
}: {
  initialSnapshot?: number | null;
}) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [loading, setLoading] = useState(initialSnapshot === null);
  const [error, setError] = useState(false);
  function refresh() {
    setError(false);
    setLoading(true);
  }
  function complete() {
    setSnapshot((previous) => (previous ?? 0) + 1);
    setLoading(false);
  }
  return (
    <section aria-label="Loading continuity example">
      <h3>Records</h3>
      <RefreshAction
        variant="secondary"
        loading={loading}
        error={error}
        onRefresh={refresh}
        labels={{ idle: "Refresh records", loading: "Loading records", retry: "Retry records" }}
      />
      <div>
        <LoadStatus
          loading={loading}
          issues={
            error
              ? [
                  {
                    message:
                      snapshot === null
                        ? "Records could not be loaded. Retry to try again."
                        : "Refresh failed. Showing the last successful snapshot. Retry to try again.",
                  },
                ]
              : []
          }
          labels={{
            loading:
              snapshot === null
                ? "Loading initial records"
                : "Refreshing records; previous content remains available",
            retry: "Retry records",
          }}
        />
      </div>
      {snapshot === null ? (
        loading && (
          <div data-initial-placeholder="">
            <Skeleton width="100%" height="8rem" />
          </div>
        )
      ) : (
        <div data-retained-content="">
          <p>Showing snapshot {snapshot}. Sample data, not a live service.</p>
          <Table responsive>
            <caption>Last successful records</caption>
            <thead>
              <tr>
                <th scope="col">Record</th>
                <th scope="col">State</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Quarterly report</td>
                <td>Ready</td>
              </tr>
            </tbody>
          </Table>
          <label>
            Record note <Input defaultValue="" placeholder="Your note stays during refresh" />
          </label>
        </div>
      )}
      <fieldset style={{ minWidth: 0 }}>
        <legend>Simulated request outcome</legend>
        <p>
          Start with Refresh or Retry, then choose an outcome. No network request or timer runs.
        </p>
        <Button variant="secondary" disabled={!loading} onClick={complete}>
          Complete request
        </Button>{" "}
        <Button
          variant="secondary"
          disabled={!loading}
          onClick={() => {
            setError(true);
            setLoading(false);
          }}
        >
          Fail request
        </Button>
      </fieldset>
    </section>
  );
}
