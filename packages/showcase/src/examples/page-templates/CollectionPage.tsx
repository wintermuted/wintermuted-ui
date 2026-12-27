import { useState, type FormEvent } from "react";
import { Button, Input, Select } from "@wintermuted/ui-react";
import { TemplateFrame } from "./TemplateFrame";

/** The category of a kitchen collection item. */
type Category = "Ingredients" | "Leftovers" | "Tools";
/** An item in the kitchen collection. */
type Item = {
  /** The item's identifier, unique in the collection. */
  id: number;
  /** The item's name, which the search matches. */
  name: string;
  /** The category the item is filtered and sorted by. */
  category: Category;
  /** Where the item is stored and other details, shown under the name and matched by the search. */
  note: string;
  /** Whether the item is available. The user can toggle it. */
  available: boolean;
};
const initialItems: Item[] = [
  { id: 1, name: "Arborio rice", category: "Ingredients", note: "Pantry · 500 g", available: true },
  {
    id: 2,
    name: "Roasted tomato soup",
    category: "Leftovers",
    note: "Fridge · 2 portions",
    available: true,
  },
  {
    id: 3,
    name: "Cast iron skillet",
    category: "Tools",
    note: "Hanging rail · 26 cm",
    available: true,
  },
  { id: 4, name: "Baby spinach", category: "Ingredients", note: "Fridge · 1 bag", available: true },
  {
    id: 5,
    name: "Lemon lentils",
    category: "Leftovers",
    note: "Freezer · 3 portions",
    available: true,
  },
  {
    id: 6,
    name: "Digital kitchen scale",
    category: "Tools",
    note: "Pantry · Battery needed",
    available: false,
  },
];

/**
 * Shows a kitchen collection template where the user can search, filter, sort and add items and
 * mark them available. Changes last until the page reloads.
 */
export function CollectionPage() {
  const [items, setItems] = useState(initialItems);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("name");
  const [view, setView] = useState("grid");
  const [message, setMessage] = useState("");
  const results = items
    .filter(
      (item) =>
        (category === "all" || item.category === category) &&
        `${item.name} ${item.note}`.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "category"
        ? a.category.localeCompare(b.category, "en") || a.name.localeCompare(b.name, "en")
        : a.name.localeCompare(b.name, "en"),
    );

  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const nameInput = form.elements.namedItem("itemName") as HTMLInputElement;
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.setCustomValidity("Enter an item name, not only spaces.");
      nameInput.reportValidity();
      return;
    }
    const data = new FormData(form);
    setItems((current) => [
      ...current,
      {
        id: Math.max(...current.map((item) => item.id)) + 1,
        name,
        category: data.get("itemCategory") as Category,
        note: "Unassigned · Added in this demo",
        available: true,
      },
    ]);
    setQuery("");
    setCategory("all");
    setMessage(`Added ${name}. Search and category filters were cleared.`);
    form.reset();
    nameInput.focus();
  }

  return (
    <TemplateFrame brand="Cedar kitchen">
      <div className="collection-page">
        <header className="collection-page__header">
          <h1>Kitchen collection</h1>
          <p className="template-muted">A little order for everything you cook with.</p>
          <p className="template-muted">
            Local demo. Changes last only until you reload this page.
          </p>
        </header>
        <div className="collection-page__workspace">
          <aside className="collection-page__filters" aria-labelledby="collection-filter-title">
            <h2 id="collection-filter-title">Find an item</h2>
            <label className="collection-page__field" htmlFor="collection-search">
              Search collection
              <Input
                id="collection-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Name or location"
              />
            </label>
            <label className="collection-page__field" htmlFor="collection-category">
              Category
              <Select
                id="collection-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="all">All categories</option>
                <option>Ingredients</option>
                <option>Leftovers</option>
                <option>Tools</option>
              </Select>
            </label>
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCategory("all");
              }}
            >
              Clear filters
            </Button>
            <p className="template-muted">Search by item name, storage location, or note.</p>
          </aside>
          <section className="collection-page__results" aria-labelledby="collection-results-title">
            <div className="collection-page__toolbar">
              <div>
                <h2 id="collection-results-title">Your items</h2>
                <p role="status">
                  {results.length} of {items.length} items
                </p>
              </div>
              <label className="collection-page__field" htmlFor="collection-sort">
                Sort by
                <Select
                  id="collection-sort"
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                >
                  <option value="name">Name A–Z</option>
                  <option value="category">Category, then name</option>
                </Select>
              </label>
              <label className="collection-page__field" htmlFor="collection-view">
                View
                <Select
                  id="collection-view"
                  value={view}
                  onChange={(event) => setView(event.target.value)}
                >
                  <option value="grid">Grid</option>
                  <option value="list">List</option>
                </Select>
              </label>
            </div>
            <ul className="collection-page__items" data-view={view} aria-label="Collection items">
              {results.map((item) => (
                <li key={item.id}>
                  <article className="collection-page__card">
                    <p className="collection-page__category">{item.category}</p>
                    <h3>{item.name}</h3>
                    <p className="template-muted">{item.note}</p>
                    <p className="collection-page__status">
                      {item.available ? "Available" : "Unavailable"}
                    </p>
                    <Button
                      variant="secondary"
                      aria-label={`${item.available ? "Mark unavailable" : "Mark available"}: ${item.name}`}
                      onClick={() => {
                        setItems((current) =>
                          current.map((value) =>
                            value.id === item.id
                              ? { ...value, available: !value.available }
                              : value,
                          ),
                        );
                        setMessage(
                          `${item.name} is now ${item.available ? "unavailable" : "available"}.`,
                        );
                      }}
                    >
                      {item.available ? "Mark unavailable" : "Mark available"}
                    </Button>
                  </article>
                </li>
              ))}
            </ul>
            {results.length === 0 && (
              <div className="collection-page__empty">
                <h3>No matching items</h3>
                <p>Try another name or location, or clear the filters.</p>
              </div>
            )}
            <details className="collection-page__add">
              <summary>Add an item</summary>
              <form className="collection-page__form" onSubmit={addItem}>
                <label className="collection-page__field" htmlFor="collection-new-name">
                  Item name
                  <Input
                    id="collection-new-name"
                    name="itemName"
                    required
                    maxLength={80}
                    onInput={(event) => event.currentTarget.setCustomValidity("")}
                  />
                </label>
                <label className="collection-page__field" htmlFor="collection-new-category">
                  Item category
                  <Select id="collection-new-category" name="itemCategory">
                    <option>Ingredients</option>
                    <option>Leftovers</option>
                    <option>Tools</option>
                  </Select>
                </label>
                <Button type="submit">Add to collection</Button>
              </form>
            </details>
            <p className="template-muted" role="status">
              {message}
            </p>
          </section>
        </div>
      </div>
    </TemplateFrame>
  );
}
