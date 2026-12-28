import React, { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  LoadStatus,
  ProgressBar,
  RefreshAction,
  Skeleton,
  Spinner,
  Toast,
} from "@wintermuted/ui-react";

/** Shows the feedback components, including a failed load that can be retried and a toast. */
export default function FeedbackExample() {
  const [failed, setFailed] = useState(true);
  const [notice, setNotice] = useState(false);
  return (
    <>
      <Badge tone="info">Draft</Badge>
      <Alert tone="info">Changes in this example are local only.</Alert>
      <LoadStatus
        issues={
          failed
            ? [{ message: "The demonstration request failed.", retry: () => setFailed(false) }]
            : []
        }
        labels={{ retry: "Retry demonstration", loading: "Loading projects" }}
      />
      <RefreshAction
        loading={false}
        error={failed}
        onRefresh={() => setFailed(false)}
        labels={{
          idle: "Refresh demonstration",
          loading: "Refreshing projects",
          retry: "Retry refresh",
        }}
      />
      <Spinner label="Loading project preview" />
      <Skeleton width="100%" height="2rem" />
      <ProgressBar value={3} max={10} label="Review progress" />
      <Button onClick={() => setNotice(true)}>Show saved notice</Button>
      <Toast
        open={notice}
        message="Demonstration saved locally."
        dismissLabel="Dismiss saved notice"
        onDismiss={() => setNotice(false)}
      />
    </>
  );
}
