import React from "react";
import { Breadcrumbs, ListGroup, ListItem, Nav, PageHeader } from "@wintermuted/ui-react";

export default function NavigationExample() {
  return <>
    <Breadcrumbs label="Reference trail" items={[
      { id: "home", label: "Documentation", href: "./index.html" },
      { id: "current", label: "Navigation example" },
    ]} />
    <PageHeader title="Project documentation" description="Application routing remains caller-owned." />
    <Nav aria-label="Example navigation">
      <a href="./cards.html">Cards</a> <a href="./forms.html">Forms</a>
    </Nav>
    <ListGroup><ListItem>Brief</ListItem><ListItem>Delivery checklist</ListItem></ListGroup>
  </>;
}
