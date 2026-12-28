import { useState } from "react";
import { Button, Input } from "@wintermuted/ui-react";
import { TemplateFrame } from "./TemplateFrame";

const initialCells = Array.from({ length: 36 }, (_, index) => [8, 15, 20, 21, 22].includes(index));

/** Shows a workbench template with an editable grid of cells and an inspector that resizes it. */
export function WorkbenchPage() {
  const [cells, setCells] = useState(initialCells);
  const [size, setSize] = useState(85);
  return (
    <TemplateFrame brand="Cell studio">
      <header>
        <h1>Pattern workbench</h1>
        <p className="template-muted">
          An editable workspace with a live inspector. Changes stay in this page.
        </p>
      </header>
      <div className="workbench-layout">
        <section className="template-panel template-stack" aria-labelledby="board-title">
          <div className="template-toolbar">
            <h2 id="board-title">Pattern canvas</h2>
            <Button variant="secondary" onClick={() => setCells(cells.map((cell) => !cell))}>
              Invert cells
            </Button>
            <Button variant="secondary" onClick={() => setCells(cells.map(() => false))}>
              Clear
            </Button>
          </div>
          <div className="workbench-surface">
            <div
              className="workbench-board"
              role="group"
              aria-label="Editable pattern"
              style={{ width: `${size}%` }}
            >
              {cells.map((active, index) => (
                <input
                  key={index}
                  type="checkbox"
                  checked={active}
                  aria-label={`Cell row ${Math.floor(index / 6) + 1} column ${(index % 6) + 1}`}
                  onChange={(event) =>
                    setCells(
                      cells.map((cell, position) =>
                        position === index ? event.target.checked : cell,
                      ),
                    )
                  }
                />
              ))}
            </div>
          </div>
          <p>Toggle a cell with a click, or Tab to it and press Space.</p>
        </section>
        <aside className="template-stack" aria-label="Workspace inspector">
          <section className="template-panel template-stack">
            <h2>Inspector</h2>
            <label htmlFor="board-size">Board size</label>
            <Input
              id="board-size"
              type="range"
              min="50"
              max="100"
              value={size}
              onChange={(event) => setSize(Number(event.target.value))}
            />
            <output htmlFor="board-size">{size}%</output>
            <Button
              onClick={() => {
                setCells(initialCells);
                setSize(85);
              }}
            >
              Reset workspace
            </Button>
          </section>
          <section className="template-panel">
            <h2>Diagnostics</h2>
            <p role="status">{cells.filter(Boolean).length} active cells</p>
            <p className="template-muted">6 by 6 grid. No simulation is running.</p>
          </section>
          <details className="template-panel">
            <summary>Integration notes</summary>
            <p>
              Replace this local pattern editor with your canvas, diagram, or simulation. Keep
              controls keyboard accessible.
            </p>
          </details>
        </aside>
      </div>
    </TemplateFrame>
  );
}
