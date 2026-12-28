import React, { useState } from "react";
import {
  PreviewImage,
  RankedBarList,
  SortableTableHeader,
  StatCard,
  Table,
} from "@wintermuted/ui-react";

/**
 * Shows the data components: a stat card, a sortable table, a ranked bar list and an image
 * fallback.
 */
export default function DataExample() {
  const [direction, setDirection] = useState<"asc" | "desc">("asc");
  const rows = direction === "asc" ? ["Atlas", "Beacon"] : ["Beacon", "Atlas"];
  return (
    <>
      <StatCard label="Projects" value={2} />
      <Table responsive>
        <caption>Project names</caption>
        <thead>
          <tr>
            <SortableTableHeader
              column="name"
              label="Name"
              active
              direction={direction}
              onSort={() => setDirection("asc")}
              onDirection={() => setDirection((value) => (value === "asc" ? "desc" : "asc"))}
              directionLabel="Reverse name order"
              directionIcon={
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    d="M4 13V3m-3 3 3-3 3 3m5-3v10m-3-3 3 3 3-3"
                    fill="none"
                    stroke="currentColor"
                  />
                </svg>
              }
            />
          </tr>
        </thead>
        <tbody>
          {rows.map((name) => (
            <tr key={name}>
              <td>{name}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <RankedBarList
        label="Open reviews"
        maximum={10}
        empty="No open reviews"
        items={[
          { id: "atlas", label: "Atlas", value: 8, valueLabel: "8 reviews" },
          { id: "beacon", label: "Beacon", value: 3, valueLabel: "3 reviews" },
        ]}
      />
      <PreviewImage
        src={null}
        alt="Project cover"
        fallbackLabel="Project cover unavailable"
        fallback={<span>No cover uploaded</span>}
      />
    </>
  );
}
