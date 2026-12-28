import { useState } from "react";
import { Button } from "@wintermuted/ui-react";
import { TemplateFrame } from "./TemplateFrame";

const inventory = [
  {
    id: "leftovers",
    title: "Leftovers",
    items: ["Roasted tomato soup", "Lemon lentils", "Roasted vegetables"],
  },
  {
    id: "ingredients",
    title: "Ingredients",
    items: ["Baby spinach", "Arborio rice", "Oats", "Olive oil"],
  },
  { id: "tools", title: "Tools", items: ["Cast iron skillet", "Vegetable peeler"] },
  { id: "locations", title: "Locations", items: ["Fridge", "Pantry", "Hanging rail"] },
];
const groups = [
  {
    id: "soon",
    title: "Use soon",
    description: "Plan these into your next meal. Check an item once planned.",
    empty: "Everything is planned. Uncheck an item to put it back on your list.",
    tasks: [
      { id: "soup", name: "Roasted tomato soup", note: "Fridge · 2 portions · Plan for today" },
      { id: "spinach", name: "Baby spinach", note: "Fridge · 1 bag · Plan for tomorrow" },
      {
        id: "vegetables",
        name: "Roasted vegetables",
        note: "Fridge · 1 portion · Plan for tomorrow",
      },
    ],
  },
  {
    id: "attention",
    title: "Needs attention",
    description: "A short maintenance list. Check a task when it is resolved.",
    empty: "Nothing needs attention. Uncheck a task to reopen it.",
    tasks: [
      { id: "oats", name: "Restock oats", note: "Pantry · Running low" },
      { id: "peeler", name: "Check vegetable peeler", note: "Hanging rail · Handle is loose" },
    ],
  },
];

/**
 * Shows a kitchen dashboard template with inventory counts and checklists of food to use soon and
 * tasks that need attention. Checked items aren't saved.
 */
export function DashboardPage() {
  const [completed, setCompleted] = useState<string[]>([]);
  const [activity, setActivity] = useState(
    "No changes yet. Start by planning a meal or resolving a task.",
  );
  return (
    <TemplateFrame brand="Cedar kitchen">
      <div className="dashboard-page">
        <header className="dashboard-page__header">
          <h1>Your kitchen, at a glance</h1>
          <p className="template-muted">Know what you have. Make a plan for what comes next.</p>
          <p className="template-muted">
            Local demo with sample inventory. Changes are not saved and do not remove stock.
          </p>
        </header>
        <nav className="dashboard-page__stats" aria-label="Inventory summary">
          {inventory.map((group) => (
            <a className="dashboard-page__stat" key={group.id} href={`#dashboard-${group.id}`}>
              <strong>{group.items.length}</strong>
              <span>{group.title}</span>
            </a>
          ))}
        </nav>
        <div className="dashboard-page__columns">
          {groups.map((group) => {
            const remaining = group.tasks.filter((task) => !completed.includes(task.id)).length;
            return (
              <section
                className="dashboard-page__section"
                key={group.id}
                aria-labelledby={`dashboard-${group.id}-title`}
              >
                <header className="dashboard-page__section-header">
                  <h2 id={`dashboard-${group.id}-title`}>{group.title}</h2>
                  <p className="template-muted">{group.description}</p>
                  <p role="status">{remaining} remaining</p>
                </header>
                <ul className="dashboard-page__tasks">
                  {group.tasks.map((task) => (
                    <li key={task.id}>
                      {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- Dynamic task text exceeds static inference depth; browser-tests/template-collection.test.js checks accessible names, label clicks and keyboard toggling. */}
                      <label className="dashboard-page__task">
                        <input
                          type="checkbox"
                          checked={completed.includes(task.id)}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setCompleted((current) =>
                              checked
                                ? [...current, task.id]
                                : current.filter((id) => id !== task.id),
                            );
                            setActivity(
                              `${task.name}: ${checked ? (group.id === "soon" ? "planned" : "resolved") : "reopened"} in this demo.`,
                            );
                          }}
                        />
                        <span>
                          <strong>{task.name}</strong>
                          <small>{task.note}</small>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                {remaining === 0 && <p className="dashboard-page__empty">{group.empty}</p>}
              </section>
            );
          })}
        </div>
        <section className="dashboard-page__context" aria-labelledby="dashboard-activity-title">
          <h2 id="dashboard-activity-title">This session</h2>
          <p role="status">{activity}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setCompleted([]);
              setActivity("Demo reset. All planning and maintenance tasks are open again.");
            }}
          >
            Reset demo tasks
          </Button>
        </section>
        <section className="dashboard-page__context" aria-labelledby="dashboard-inventory-title">
          <h2 id="dashboard-inventory-title">Inventory reference</h2>
          <p className="template-muted">
            Nine tracked items across three locations. Planning a meal marks a task, not an item as
            used.
          </p>
          <div className="dashboard-page__inventory">
            {inventory.map((group) => (
              <section
                id={`dashboard-${group.id}`}
                tabIndex={-1}
                key={group.id}
                aria-labelledby={`dashboard-${group.id}-heading`}
              >
                <h3 id={`dashboard-${group.id}-heading`}>{group.title}</h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
      </div>
    </TemplateFrame>
  );
}
