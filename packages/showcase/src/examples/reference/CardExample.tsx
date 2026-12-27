import React from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardBody,
  CardText,
  CardFooter,
  Badge,
} from "@wintermuted/ui-react";

/** Shows a card composed from its header, title, body, text and footer slots. */
export default function CardExample() {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h3">Project brief</CardTitle>
      </CardHeader>
      <CardBody>
        <CardText>A semantic content group with independently composed slots.</CardText>
      </CardBody>
      <CardFooter>
        <Badge tone="info">Draft</Badge>
      </CardFooter>
    </Card>
  );
}
