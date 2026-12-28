const initialized = new WeakSet();

export function initialize(root = document) {
  const page = root.matches?.("[data-collection]") ? root : root.querySelector("[data-collection]");
  if (!page || initialized.has(page)) return;
  initialized.add(page);
  const search = page.querySelector("[data-search]");
  const category = page.querySelector("select[data-category]");
  const sort = page.querySelector("[data-sort]");
  const view = page.querySelector("[data-view-control]");
  const list = page.querySelector("[data-items]");
  const message = page.querySelector("[data-message]");
  const form = page.querySelector("[data-add-form]");
  const nameInput = form.elements.namedItem("itemName");

  function filterItems() {
    const query = search.value.trim().toLowerCase();
    const items = [...list.querySelectorAll("[data-item]")];
    items.sort((a, b) => {
      const byName = a
        .querySelector("h3")
        .textContent.localeCompare(b.querySelector("h3").textContent, "en");
      return sort.value === "category"
        ? a.dataset.category.localeCompare(b.dataset.category, "en") || byName
        : byName;
    });
    let visible = 0;
    for (const item of items) {
      item.hidden = !(
        (category.value === "all" || item.dataset.category === category.value) &&
        `${item.querySelector("h3").textContent} ${item.querySelector("[data-note]").textContent}`
          .toLowerCase()
          .includes(query)
      );
      if (!item.hidden) visible++;
      list.append(item);
    }
    page.querySelector("[data-count]").textContent = `${visible} of ${items.length} items`;
    page.querySelector("[data-empty]").hidden = visible !== 0;
    list.dataset.view = view.value;
  }

  search.addEventListener("input", filterItems);
  category.addEventListener("change", filterItems);
  sort.addEventListener("change", filterItems);
  view.addEventListener("change", () => {
    list.dataset.view = view.value;
  });
  page.querySelector("[data-clear]").addEventListener("click", () => {
    search.value = "";
    category.value = "all";
    filterItems();
  });
  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-toggle]");
    if (!button) return;
    const item = button.closest("[data-item]");
    const status = item.querySelector("[data-status]");
    const available = status.textContent === "Unavailable";
    const name = item.querySelector("h3").textContent;
    status.textContent = available ? "Available" : "Unavailable";
    button.textContent = available ? "Mark unavailable" : "Mark available";
    button.setAttribute("aria-label", `${button.textContent}: ${name}`);
    message.textContent = `${name} is now ${available ? "available" : "unavailable"}.`;
  });
  nameInput.addEventListener("input", () => nameInput.setCustomValidity(""));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.setCustomValidity("Enter an item name, not only spaces.");
      nameInput.reportValidity();
      return;
    }
    const item = list.querySelector("[data-item]").cloneNode(true);
    const itemCategory = form.elements.namedItem("itemCategory").value;
    item.hidden = false;
    item.dataset.category = itemCategory;
    item.querySelector(".collection-page__category").textContent = itemCategory;
    item.querySelector("h3").textContent = name;
    item.querySelector("[data-note]").textContent = "Unassigned · Added in this demo";
    item.querySelector("[data-status]").textContent = "Available";
    const button = item.querySelector("[data-toggle]");
    button.textContent = "Mark unavailable";
    button.setAttribute("aria-label", `Mark unavailable: ${name}`);
    list.append(item);
    search.value = "";
    category.value = "all";
    filterItems();
    message.textContent = `Added ${name}. Search and category filters were cleared.`;
    form.reset();
    nameInput.focus();
  });
}
