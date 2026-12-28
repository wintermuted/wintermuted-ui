import React from "react";
import { Breadcrumbs, ListGroup, ListItem, Nav, PageHeader } from "@wintermuted/ui-react";

/**
 * Shows the navigation components: breadcrumbs, a page header, a navigation landmark and a list
 * group. The page header's title takes `headingLevel`, so it fits under the heading it's shown in.
 */
export default function NavigationExample({
  headingLevel = 2,
}: {
  /** The page header title's heading level, one below the heading the example sits under. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}) {
  return (
    <>
      <Breadcrumbs
        label="Reference trail"
        items={[
          { id: "home", label: "Documentation", href: "./index.html" },
          { id: "current", label: "Navigation example" },
        ]}
      />
      <PageHeader
        headingLevel={headingLevel}
        title="Project documentation"
        description="Application routing remains caller-owned."
      />
      <Nav aria-label="Example navigation">
        <a href="./cards.html">Cards</a> <a href="./forms.html">Forms</a>
      </Nav>
      <ListGroup>
        <ListItem>Brief</ListItem>
        <ListItem>Delivery checklist</ListItem>
      </ListGroup>
    </>
  );
}
