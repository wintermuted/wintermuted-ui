const words = (text) =>
  text
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .match(/[a-z0-9]+/g) ?? [];
const normalize = (text) => words(text).join(" ");

export function searchComponents(components, query) {
  const terms = [...new Set(words(query))];
  if (!terms.length) return [];
  const phrase = normalize(query);
  return components
    .map((entry) => {
      const name = normalize(entry.name);
      const compactName = entry.name.toLowerCase();
      const names = `${name} ${compactName}`;
      const purpose = normalize(entry.purpose);
      const guidance = normalize(entry.accessibility);
      const matches = (text) => terms.filter((term) => text.includes(term)).length;
      if (!terms.every((term) => `${names} ${purpose} ${guidance}`.includes(term))) return null;
      const score =
        (name === phrase || compactName === terms.join("") ? 100 : 0) +
        (purpose.includes(phrase) ? 20 : 0) +
        matches(names) * 10 +
        matches(purpose) * 3 +
        matches(guidance);
      return { entry, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
    .map((result) => result.entry);
}

export async function initializeComponentDiscovery(window, fetcher = window.fetch.bind(window)) {
  const document = window.document;
  const form = document.getElementById("component-search");
  const input = document.getElementById("component-query");
  const status = document.getElementById("component-search-status");
  const results = document.getElementById("component-search-results");
  const retry = document.getElementById("component-search-retry");
  const catalogUrl = new URL("./agent-docs/component-catalog.json", window.location.href);
  let catalog;
  let cards;

  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const link = (name, path, base = catalogUrl) => {
    const url = new URL(path, base);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Unsupported catalog link.");
    const node = element("a", name);
    node.href = url.href;
    return node;
  };
  const result = (entry) => {
    const item = element("li");
    const article = element("article", undefined, "component-card");
    article.append(element("h3", entry.name), element("p", entry.purpose));
    const imports = element("pre");
    imports.append(
      element(
        "code",
        `import "${entry.css.aggregate}";\nimport { ${entry.name} } from "${entry.importPath}";`,
      ),
    );
    article.append(imports, element("p", `Package: ${entry.importPath}@${entry.packageVersion}.`));
    const peers = Object.entries(entry.peers ?? {}).map(([name, range]) => `${name} ${range}`);
    if (peers.length) article.append(element("p", `Peer dependencies: ${peers.join(", ")}.`));
    article.append(element("p", entry.accessibility));
    const references = element("p", undefined, "component-result-links");
    references.append(
      link("Component contract", entry.documentation),
      link(`Run example: ${entry.showcase.name}`, entry.showcase.url),
    );
    if (entry.reference) references.append(link("Unified reference", entry.reference.url));
    article.append(references);
    const stories = element("details");
    stories.append(
      element(
        "summary",
        catalog.documentation.kind === "release"
          ? "Storybook source (not archived)"
          : "Storybook examples (separate site)",
      ),
    );
    const examples = element("ul");
    const storyEntries =
      catalog.documentation.kind === "release"
        ? [{ name: "View pinned Storybook source", url: entry.stories.source }]
        : entry.stories.examples;
    for (const story of storyEntries) {
      const row = element("li");
      row.append(link(story.name, story.url));
      examples.append(row);
    }
    stories.append(examples);
    article.append(stories);
    if (entry.alternatives.length) {
      const alternatives = element("p", "Alternatives: ");
      entry.alternatives.forEach((name, index) => {
        const url = new URL(window.location.href);
        url.searchParams.set("q", name);
        if (index) alternatives.append(", ");
        alternatives.append(link(name, url));
      });
      article.append(alternatives);
    }
    item.append(article);
    return item;
  };
  function search() {
    if (!catalog) return;
    const query = input.value.trim();
    const matches = searchComponents(catalog.components, query);
    results.replaceChildren(...matches.map((entry) => cards.get(entry)));
    status.textContent = !words(query).length
      ? "Enter a component name or task, or choose an example search."
      : matches.length
        ? `${matches.length} matching component${matches.length === 1 ? "" : "s"} for "${query}".`
        : `No components match "${query}". Try fewer words or browse the component pages below.`;
    const url = new URL(window.location.href);
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }
  async function load() {
    const restoreFocus = document.activeElement === retry;
    catalog = undefined;
    retry.hidden = true;
    results.replaceChildren();
    status.textContent = "Loading component catalog...";
    for (const control of form.elements) control.disabled = true;
    try {
      const response = await fetcher(catalogUrl.href);
      if (!response.ok) throw new Error(`Catalog request failed (${response.status}).`);
      const data = await response.json();
      if (
        data.schemaVersion !== 1 ||
        !Array.isArray(data.components) ||
        !data.components.length ||
        !["source", "release"].includes(data.documentation?.kind)
      )
        throw new Error("Unsupported component catalog.");
      catalog = data;
      cards = new Map(catalog.components.map((entry) => [entry, result(entry)]));
      search();
      for (const control of form.elements) control.disabled = false;
      if (restoreFocus) input.focus();
    } catch (error) {
      catalog = undefined;
      results.replaceChildren();
      status.textContent = `Component search is unavailable. ${error.message} Retry or browse the catalog and component pages below.`;
      retry.hidden = false;
      if (restoreFocus) retry.focus();
    }
  }
  input.value = (new URL(window.location.href).searchParams.get("q") ?? "").slice(
    0,
    input.maxLength,
  );
  input.addEventListener("input", search);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    search();
  });
  document.getElementById("component-search-clear").addEventListener("click", () => {
    input.value = "";
    search();
    input.focus();
  });
  for (const button of form.querySelectorAll("[data-component-intent]")) {
    button.addEventListener("click", () => {
      input.value = button.dataset.componentIntent;
      search();
      input.focus();
    });
  }
  retry.addEventListener("click", load);
  await load();
}

if (typeof window !== "undefined" && window.document.getElementById("component-search")) {
  initializeComponentDiscovery(window);
}
