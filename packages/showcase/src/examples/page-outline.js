const headingSelector = [
  ".page-header > :is(h1, h2).page-title",
  ".page-header > h1",
  ":scope > :is(h2, h3)",
  ".docs-section > :is(h2, h3).section-title",
  ".react-doc-section > :is(h2, h3)",
  "[data-page-heading]",
].join(", ");

function headingText(heading) {
  const copy = heading.cloneNode(true);
  copy.querySelectorAll(".wm-heading-anchor").forEach((anchor) => anchor.remove());
  return copy.textContent.replace(/\s+/g, " ").trim();
}

export function updatePageOutline(document) {
  const main = document.querySelector(".docs-main");
  if (!main || !main.closest(".docs-shell") || main.closest(".docs-shell-home")) return;
  const headings = [...main.querySelectorAll(headingSelector)].filter(
    (heading) =>
      !heading.closest(
        "[hidden], [data-demo], .component-demo, .reference-example, dialog, [role=dialog]",
      ) && headingText(heading),
  );
  const usedIds = new Set([...document.querySelectorAll("[id]")].map((node) => node.id));
  for (const [index, heading] of headings.entries()) {
    const text = headingText(heading);
    if (!heading.id) {
      // Retain the classic showcase's slug spelling for existing shared links.
      const base =
        text
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, "")
          .trim()
          .replace(/\s+/g, "-")
          .replace(/-+/g, "-") || `section-${index + 1}`;
      let id = base,
        suffix = 2;
      while (usedIds.has(id)) id = `${base}-${suffix++}`;
      heading.id = id;
      usedIds.add(id);
    }
    if (
      !heading.hasAttribute("aria-labelledby") &&
      (!heading.hasAttribute("aria-label") ||
        heading.getAttribute("aria-label") === heading.dataset.docsHeading)
    ) {
      heading.setAttribute("aria-label", text);
    }
    heading.dataset.docsHeading = text;
    heading.classList.add("wm-heading");
    let anchor = heading.querySelector(":scope > .wm-heading-anchor");
    if (!anchor) {
      anchor = document.createElement("a");
      anchor.className = "wm-heading-anchor";
      anchor.textContent = "#";
      heading.prepend(anchor);
    }
    anchor.href = `#${encodeURIComponent(heading.id)}`;
    anchor.setAttribute("aria-label", `Link to ${text}`);
  }

  let rail = document.querySelector("[data-page-outline]");
  if (!headings.length) {
    rail?.remove();
    return;
  }
  if (!rail) {
    rail = document.createElement("nav");
    rail.className = "docs-outline-rail";
    rail.dataset.pageOutline = "";
    rail.setAttribute("aria-label", "On this page");
    rail.innerHTML =
      '<details class="docs-outline-group" open><summary class="docs-outline-label">On this page</summary><div class="docs-outline-panel"><button class="docs-outline-pin" type="button" aria-label="Pin page outline" aria-pressed="false" title="Pin page outline" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M5 17h14v-2l-3-3V5l1-2H7l1 2v7l-3 3z"/></svg></button><ol class="docs-outline-links"></ol></div></details>';
    main.before(rail);
  }
  const list = rail.querySelector(".docs-outline-links");
  const ancestors = [];
  const entries = headings.map((heading) => {
    const level = Number(heading.tagName.slice(1));
    while (ancestors.length && ancestors.at(-1) >= level) ancestors.pop();
    const depth = ancestors.length;
    ancestors.push(level);
    return {
      href: `#${encodeURIComponent(heading.id)}`,
      text: headingText(heading),
      depth: String(depth),
    };
  });
  const current = [...list.children];
  if (
    current.length === entries.length &&
    entries.every(
      (entry, index) =>
        current[index].firstElementChild?.getAttribute("href") === entry.href &&
        current[index].textContent === entry.text &&
        current[index].style.getPropertyValue("--docs-outline-depth") === entry.depth,
    )
  )
    return;
  const retained = new Map(
    current.map((item) => [item.firstElementChild.getAttribute("href"), item]),
  );
  const focusedLink = list.contains(document.activeElement) ? document.activeElement : null;
  let next = list.firstElementChild;
  for (const { href, text, depth } of entries) {
    let item = retained.get(href);
    if (!item) {
      item = document.createElement("li");
      const link = document.createElement("a");
      link.className = "docs-outline-link";
      link.setAttribute("href", href);
      item.append(link);
    }
    if (item.textContent !== text) item.firstElementChild.textContent = text;
    item.style.setProperty("--docs-outline-depth", depth);
    if (item !== next) list.insertBefore(item, next);
    next = item.nextElementSibling;
    retained.delete(href);
  }
  for (const item of retained.values()) item.remove();
  if (focusedLink?.isConnected && document.activeElement !== focusedLink) {
    focusedLink.focus({ preventScroll: true });
  }
}

if (typeof document !== "undefined") {
  const compact = window.matchMedia("(max-width: 1200px)");
  const dockable = window.matchMedia("(min-width: 1001px) and (max-width: 1200px)");
  let group;
  let hoverOpened = false;
  let pinned = false;
  let pin;
  const setPinned = (value) => {
    pinned = value;
    pin.setAttribute("aria-pressed", String(value));
    pin.title = value ? "Unpin page outline" : "Pin page outline";
  };
  const close = () => {
    hoverOpened = false;
    setPinned(false);
    group.open = false;
  };
  const update = () => {
    updatePageOutline(document);
    const next = document.querySelector(".docs-outline-group");
    if (next === group) return;
    group = next;
    hoverOpened = false;
    if (!group) return;
    pin = group.querySelector(".docs-outline-pin");
    pin.hidden = !dockable.matches;
    setPinned(false);
    group.open = !compact.matches;
    pin.addEventListener("click", () => {
      setPinned(!pinned);
      hoverOpened = false;
      group.open = pinned;
      if (!pinned) group.querySelector("summary").focus({ preventScroll: true });
    });
    const rail = group.closest(".docs-outline-rail");
    rail.addEventListener("pointerenter", (event) => {
      if (group !== next || !compact.matches || event.pointerType === "touch" || group.open) return;
      hoverOpened = true;
      group.open = true;
    });
    rail.addEventListener("pointerleave", (event) => {
      if (group !== next || !compact.matches || event.pointerType === "touch" || !hoverOpened)
        return;
      const focused = group.contains(document.activeElement);
      if (focused && document.activeElement.matches(":focus-visible")) return;
      close();
      if (focused) group.querySelector("summary").focus({ preventScroll: true });
    });
    group.addEventListener("focusout", (event) => {
      if (
        group === next &&
        compact.matches &&
        hoverOpened &&
        !rail.matches(":hover") &&
        !group.contains(event.relatedTarget)
      )
        close();
    });
  };
  const updateLayout = () => {
    hoverOpened = false;
    if (!group) return;
    pin.hidden = !dockable.matches;
    setPinned(false);
    const focused = group.contains(document.activeElement);
    group.open = !compact.matches;
    if (compact.matches && focused) group.querySelector("summary").focus({ preventScroll: true });
  };
  compact.addEventListener("change", updateLayout);
  dockable.addEventListener("change", updateLayout);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || !compact.matches || !group?.open)
      return;
    if (event.target instanceof Element && event.target.closest("dialog, [popover]")) return;
    event.preventDefault();
    close();
    group.querySelector("summary").focus({ preventScroll: true });
  });
  document.addEventListener("click", (event) => {
    if (
      !compact.matches ||
      !group ||
      !(event.target instanceof Element) ||
      !group.contains(event.target)
    )
      return;
    if (event.target.closest(".docs-outline-link")) {
      if (!pinned) close();
    } else if (event.target.closest(".docs-outline-label")) {
      if (pinned) {
        event.preventDefault();
        close();
        group.querySelector("summary").focus({ preventScroll: true });
      } else if (hoverOpened && event.detail > 0) {
        event.preventDefault();
      }
      hoverOpened = false;
    }
  });
  update();
  document.addEventListener("wm-showcase-content", update);
}
