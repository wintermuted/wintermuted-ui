import { navigationIcons } from "../navigation-icons.mjs";

function normalize(value) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function words(value) {
  return [...new Set(normalize(value).split(/\s+/).filter(Boolean))];
}

// Adjacent transpositions count as one typo, alongside insertions, deletions and substitutions.
function distance(left, right, limit) {
  if (Math.abs(left.length - right.length) > limit) return limit + 1;
  let previousPrevious;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i++) {
    const current = [i];
    for (let j = 1; j <= right.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + Number(left[i - 1] !== right[j - 1]),
      );
      if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) {
        current[j] = Math.min(current[j], previousPrevious[j - 2] + 1);
      }
    }
    if (Math.min(...current) > limit) return limit + 1;
    previousPrevious = previous;
    previous = current;
  }
  return previous[right.length];
}

export function prepareArticles(articles) {
  return articles.map((article) => ({
    ...article,
    titleWords: words(article.title),
    nameWords: words(article.component?.name ?? ""),
    tokens: article.tokenNames ?? [],
    headingWords: words(article.headings),
    textWords: words(article.text),
  }));
}

function wordScore(term, candidate) {
  const limit = term.length >= 8 ? 2 : term.length >= 4 ? 1 : 0;
  return candidate === term
    ? 1
    : candidate.startsWith(term)
      ? 0.85
      : limit && distance(term, candidate, limit) <= limit
        ? 0.55
        : 0;
}

export function searchArticles(articles, query) {
  const terms = words(query.slice(0, 160));
  if (!terms.length) return [];
  const cache = new Map();
  function match(term, candidates) {
    let best = 0;
    for (const candidate of candidates) {
      const key = `${term}:${candidate}`;
      if (!cache.has(key)) {
        cache.set(key, wordScore(term, candidate));
      }
      best = Math.max(best, cache.get(key));
      if (best === 1) break;
    }
    return best;
  }
  return articles
    .flatMap((article) => {
      const exactName = normalize(article.component?.name ?? "") === normalize(query);
      let score = article.tokens.some((token) => normalize(token) === normalize(query))
        ? 3000
        : exactName
          ? 2000
          : normalize(article.title) === normalize(query)
            ? 1000
            : 0;
      for (const term of terms) {
        const relevance = Math.max(
          match(term, article.nameWords) * 12,
          match(term, article.titleWords) * 12,
          match(term, article.headingWords) * 5,
          match(term, article.textWords),
        );
        if (!relevance) return [];
        score += relevance;
      }
      return [{ article, score }];
    })
    .sort(
      (left, right) =>
        right.score - left.score ||
        (left.article.title < right.article.title
          ? -1
          : left.article.title > right.article.title
            ? 1
            : left.article.url < right.article.url
              ? -1
              : left.article.url > right.article.url
                ? 1
                : 0),
    )
    .map((result) => result.article);
}

function* matchingWords(text, query) {
  const terms = words(query.slice(0, 160));
  for (const match of text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)) {
    if (terms.some((term) => wordScore(term, normalize(match[0])))) {
      yield { start: match.index, end: match.index + match[0].length };
    }
  }
}

function appendHighlighted(parent, text, query) {
  const document = parent.ownerDocument;
  let position = 0;
  for (const match of matchingWords(text, query)) {
    parent.append(document.createTextNode(text.slice(position, match.start)));
    const mark = document.createElement("mark");
    mark.textContent = text.slice(match.start, match.end);
    parent.append(mark);
    position = match.end;
  }
  parent.append(document.createTextNode(text.slice(position)));
}

function excerpt(article, query) {
  const position = matchingWords(article.text, query).next().value?.start ?? -1;
  const start = position > 60 ? article.text.lastIndexOf(" ", position - 60) + 1 : 0;
  const text = article.text.slice(start, start + 180);
  return `${start ? "..." : ""}${text}${start + 180 < article.text.length ? "..." : ""}`;
}

export function initDocsSearch(document, window) {
  const trigger = document.getElementById("docs-search-trigger");
  const pageMode = Boolean(document.getElementById("docs-search-page"));
  if (!pageMode && (!trigger || !("showPopover" in window.HTMLElement.prototype))) return;
  const panel = document.getElementById("docs-search-panel");
  const input = document.getElementById("docs-search-query");
  const status = document.getElementById("docs-search-status");
  const results = document.getElementById("docs-search-results");
  const retry = document.getElementById("docs-search-retry");
  const clear = document.getElementById("docs-search-clear");
  const more = document.getElementById("docs-search-more");
  const permalink = document.getElementById("docs-search-permalink");
  const form = document.getElementById("docs-search-form");
  const indexUrl = new URL("./search-index.json", window.location.href);
  const topbar = document.querySelector(".docs-topbar-global");
  function positionPanel() {
    panel.style.setProperty("--docs-search-top", `${topbar.getBoundingClientRect().bottom + 8}px`);
  }
  if (!pageMode) new window.ResizeObserver(positionPanel).observe(topbar);
  let articles;
  let pending;
  let failed = false;
  let visible = 20;

  function render() {
    results.replaceChildren();
    more.hidden = true;
    const searchUrl = new URL("./search.html", window.location.href);
    if (input.value) searchUrl.searchParams.set("q", input.value);
    if (permalink) permalink.href = `${searchUrl.pathname}${searchUrl.search}`;
    if (pageMode)
      window.history.replaceState(
        null,
        "",
        `${searchUrl.pathname}${searchUrl.search}${window.location.hash}`,
      );
    if (!articles) return;
    const matches = searchArticles(articles, input.value);
    status.textContent = !words(input.value).length
      ? `Search ${articles.length} documentation articles by title or content. Typos are okay.`
      : matches.length
        ? `${matches.length} ${matches.length === 1 ? "article" : "articles"} found. Showing ${Math.min(visible, matches.length)}.`
        : "No articles found. Try fewer words or another term.";
    more.hidden = matches.length <= visible;
    for (const article of matches.slice(0, visible)) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = article.url;
      link.title = article.section;
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      for (const [name, value] of Object.entries({
        class: "docs-search-result-icon",
        width: "16",
        height: "16",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true",
        focusable: "false",
      }))
        icon.setAttribute(name, value);
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", navigationIcons[article.icon]);
      icon.append(path);
      const copy = document.createElement("div");
      copy.className = "docs-search-result-copy";
      const title = document.createElement("strong");
      appendHighlighted(title, article.title, input.value);
      const description = document.createElement("span");
      appendHighlighted(description, excerpt(article, input.value), input.value);
      const type = document.createElement("small");
      const token = article.tokens.find((token) => normalize(token) === normalize(input.value));
      type.textContent = token
        ? `Token reference · ${token}`
        : `${
            { component: "Component", recipe: "Recipe", guide: "Guide" }[article.kind] ??
            (["Getting started", "Foundations"].includes(article.section) ? "Guide" : "Article")
          } · ${article.section}`;
      copy.append(title, type, description);
      link.append(icon, copy);
      item.append(link);
      results.append(item);
    }
  }

  async function load() {
    if (articles || pending) return;
    failed = false;
    retry.hidden = true;
    status.textContent = "Loading documentation search...";
    panel.setAttribute("aria-busy", "true");
    const controller = new window.AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      pending = window.fetch(indexUrl, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const response = await pending;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (
        !Array.isArray(data) ||
        !data.length ||
        !data.every(
          (article) =>
            article &&
            typeof article.title === "string" &&
            typeof article.headings === "string" &&
            typeof article.section === "string" &&
            article.section.trim() &&
            typeof article.icon === "string" &&
            Object.hasOwn(navigationIcons, article.icon) &&
            typeof article.text === "string" &&
            (article.kind === undefined ||
              ["page", "component", "recipe", "guide"].includes(article.kind)) &&
            (article.tokenNames === undefined ||
              (Array.isArray(article.tokenNames) &&
                article.tokenNames.every(
                  (token) => typeof token === "string" && /^--wm-[\w-]+$/.test(token),
                ))) &&
            /^\.\/(?:[a-z0-9-]+\.html(?:#[\w-]+)?|agent-docs\/(?:theme|customization|recipes\/[a-z0-9-]+)\.md)$/.test(
              article.url,
            ),
        )
      ) {
        throw new Error("Invalid documentation index");
      }
      articles = prepareArticles(data);
      render();
    } catch (error) {
      failed = true;
      status.textContent = `Documentation search could not load (${controller.signal.aborted ? "request timed out" : error.message}). Retry or use the Docs navigation.`;
      retry.hidden = false;
    } finally {
      window.clearTimeout(timeout);
      pending = undefined;
      panel.removeAttribute("aria-busy");
    }
  }

  if (!pageMode)
    panel.addEventListener("toggle", (event) => {
      if (event.newState === "open") {
        positionPanel();
        input.focus();
        if (!failed) void load();
      }
    });
  input.addEventListener("input", () => {
    visible = 20;
    render();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    visible = 20;
    render();
  });
  clear.addEventListener("click", () => {
    input.value = "";
    visible = 20;
    render();
    input.focus();
  });
  more.addEventListener("click", () => {
    const previous = results.querySelectorAll("a").length;
    visible += 20;
    render();
    results.querySelectorAll("a")[previous]?.focus();
  });
  panel.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    const links = [...results.querySelectorAll("a")];
    if (
      !links.length ||
      (document.activeElement !== input && !links.includes(document.activeElement))
    )
      return;
    event.preventDefault();
    const index = links.indexOf(document.activeElement);
    if (event.key === "ArrowUp" && index <= 0) input.focus();
    else links[Math.min(index + (event.key === "ArrowDown" ? 1 : -1), links.length - 1)].focus();
  });
  retry.addEventListener("click", () => {
    input.focus();
    void load();
  });
  clear.disabled = false;
  panel.hidden = false;
  if (pageMode) {
    input.value = (new URL(window.location.href).searchParams.get("q") ?? "").slice(0, 160);
    void load();
    window.addEventListener("popstate", () => {
      input.value = (new URL(window.location.href).searchParams.get("q") ?? "").slice(0, 160);
      visible = 20;
      render();
    });
  } else {
    trigger.hidden = false;
    document.getElementById("docs-search-fallback").hidden = true;
  }
}

if (typeof window !== "undefined") initDocsSearch(document, window);
