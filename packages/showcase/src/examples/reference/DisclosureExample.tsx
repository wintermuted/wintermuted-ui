import React, { useState } from "react";
import {
  Accordion,
  ActionDisclosure,
  Button,
  FieldGroup,
  Input,
  Menu,
  Popover,
  Tabs,
  Tooltip,
} from "@wintermuted/ui-react";

/**
 * Shows the disclosure components, with actions that count recorded reviews. The count is a polite
 * live region outside the collapsible panel, so it's announced even when the panel is closed.
 */
export default function DisclosureExample() {
  const [actions, setActions] = useState(0);
  return (
    <>
      <Accordion title="Project details">
        <p>Native disclosure keeps its contents mounted.</p>
      </Accordion>
      <ActionDisclosure
        title="Review checklist"
        action={{ label: "Record review", onClick: () => setActions((value) => value + 1) }}
      >
        <p>Record a review with this action, the Project actions menu or the button below.</p>
      </ActionDisclosure>
      <Tabs
        label="Project views"
        items={[
          { id: "overview", label: "Overview", content: <p>Project summary</p> },
          { id: "activity", label: "Activity", content: <p>No recent activity</p> },
        ]}
      />
      <Menu
        label="Project actions"
        items={[
          {
            id: "record",
            label: "Record review",
            onSelect: () => setActions((value) => value + 1),
          },
        ]}
      />
      <Tooltip text="Records one local review">
        <Button onClick={() => setActions((value) => value + 1)}>Record review</Button>
      </Tooltip>
      <Popover label="Edit project note">
        <FieldGroup label="Note">
          <Input defaultValue="Ready for review" />
        </FieldGroup>
      </Popover>
      <p>
        <output aria-live="polite">Recorded reviews: {actions}</output>
      </p>
    </>
  );
}
