import { useState } from "react";
import { Button } from "@wintermuted/ui-react";
import { TemplateFrame } from "./TemplateFrame";

const places = [
  {
    id: "riverside",
    name: "Riverside stop",
    description: "Frequent service beside the river. Step-free boarding.",
    x: 190,
    y: 120,
  },
  {
    id: "market",
    name: "Market square",
    description: "A neighborhood market with covered seating.",
    x: 390,
    y: 220,
  },
  {
    id: "gardens",
    name: "Community gardens",
    description: "A quiet green space with a walking loop.",
    x: 300,
    y: 360,
  },
];

/** Shows a map explorer template with sample places and a map that marks the selected one. */
export function MapExplorerPage() {
  const [selected, setSelected] = useState("riverside");
  const place = places.find((item) => item.id === selected)!;
  return (
    <TemplateFrame brand="Neighborhood atlas">
      <header>
        <h1>Explore nearby</h1>
        <p className="template-muted">
          A map-and-results layout for places, transit, or local discovery.
        </p>
      </header>
      <div className="map-explorer-layout" data-selected={selected}>
        <aside className="template-stack" aria-label="Nearby results">
          <section className="template-panel">
            <h2>Places to explore</h2>
            <p>Three sample locations</p>
            <div className="map-place-list">
              {places.map((item) => (
                <Button
                  key={item.id}
                  variant="secondary"
                  aria-pressed={selected === item.id}
                  onClick={() => setSelected(item.id)}
                >
                  {item.name}
                </Button>
              ))}
            </div>
          </section>
          <section className="template-panel" aria-live="polite" aria-atomic="true">
            <h2>{place.name}</h2>
            <p>{place.description}</p>
          </section>
          <details className="template-panel">
            <summary>Location and integration</summary>
            <p>
              This illustration does not request your location or fetch map tiles. Connect your map
              provider and handle permission, loading, and error states in your app.
            </p>
          </details>
        </aside>
        <figure className="map-illustration">
          <svg
            viewBox="0 0 600 460"
            role="img"
            aria-label={`Illustrative neighborhood map. Selected: ${place.name}`}
          >
            <rect className="map-ground" width="600" height="460" />
            <path className="map-water" d="M70 0 Q210 140 110 250 T130 460 H0 V0Z" />
            <path
              className="map-street"
              d="M170 0V460M300 0V460M430 0V460M130 120H600M130 220H600M130 360H600"
            />
            <path className="map-route" d="M190 120H390V220L300 360" />
            {places.map((item) => (
              <g key={item.id}>
                <circle
                  className={`map-pin${selected === item.id ? " is-selected" : ""}`}
                  cx={item.x}
                  cy={item.y}
                  r="12"
                />
                <text x={item.x + 18} y={item.y - 18}>
                  {item.name}
                </text>
              </g>
            ))}
          </svg>
          <figcaption>
            Illustrative map, not live geography. Select a place in the results to highlight it.
          </figcaption>
        </figure>
      </div>
    </TemplateFrame>
  );
}
