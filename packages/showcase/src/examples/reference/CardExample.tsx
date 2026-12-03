import React from "react";
import { Card, CardHeader, CardTitle, CardBody, CardText, CardFooter, Badge } from "@wintermuted/ui-react";

export default function CardExample() {
  return <Card>
    <CardHeader><CardTitle as="h3">Project brief</CardTitle></CardHeader>
    <CardBody><CardText>A semantic content group with independently composed slots.</CardText></CardBody>
    <CardFooter><Badge tone="info">Draft</Badge></CardFooter>
  </Card>;
}
