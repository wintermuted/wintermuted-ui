(function () {
  const topbar = document.querySelector(".docs-topbar-global");
  const key = topbar.dataset.siteThemeKey;
  const root = document.documentElement;
  const fontStatusNodes = document.querySelectorAll("[data-font-status]");

  function wireContentAnchors() {
    const currentTarget = () => {
      if (!window.location.hash) return;
      let id;
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch (error) {
        console.warn("Showcase anchor could not be decoded.", error);
        return;
      }
      const target = document.getElementById(id);
      return target?.closest(".docs-main") ? target : undefined;
    };
    const alignTarget = () => {
      const target = currentTarget();
      if (!target) return;
      root.style.setProperty("--docs-topbar-height", `${topbar.getBoundingClientRect().height}px`);
      target.scrollIntoView({ block: "start", behavior: "instant" });
    };
    const scheduleAlignment = () => {
      const position = scrollY;
      window.requestAnimationFrame(() => {
        if (scrollY === position) alignTarget();
      });
    };
    let previousHeight = topbar.getBoundingClientRect().height;
    new ResizeObserver(() => {
      const height = topbar.getBoundingClientRect().height;
      const target = currentTarget();
      const gap = parseFloat(getComputedStyle(root).fontSize);
      const wasAligned =
        target && Math.abs(target.getBoundingClientRect().top - previousHeight - gap) <= 1;
      if (height !== previousHeight && wasAligned) scheduleAlignment();
      previousHeight = height;
    }).observe(topbar, { box: "border-box" });
    const afterLoad = () => {
      if (document.fonts) document.fonts.ready.then(scheduleAlignment);
      else scheduleAlignment();
    };
    window.addEventListener("hashchange", scheduleAlignment);
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
  }

  function wireSidebarNavigation() {
    const sidebar = document.querySelector(".docs-sidebar");
    if (!sidebar) return;
    const filter = sidebar.querySelector(".docs-nav-filter");
    const input = filter.querySelector("input");
    const status = filter.querySelector("[role=status]");
    const sections = Array.from(sidebar.querySelectorAll(".docs-nav-section"));
    const disclosures = Array.from(sidebar.querySelectorAll("details"));
    let unfilteredState;

    input.addEventListener("input", () => {
      const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (words.length && !unfilteredState) {
        unfilteredState = new Map(disclosures.map((disclosure) => [disclosure, disclosure.open]));
      }
      let count = 0;
      sections.forEach((section) => {
        const sectionLabel = section.querySelector("summary").textContent;
        const links = Array.from(section.querySelectorAll("a"));
        links.forEach((link) => {
          const group = link.closest(".docs-nav-disclosure");
          const text =
            `${sectionLabel} ${group?.querySelector("summary").textContent ?? ""} ${link.textContent}`.toLowerCase();
          link.hidden = !words.every((word) => text.includes(word));
          if (!link.hidden) count += 1;
        });
        section.hidden = links.every((link) => link.hidden);
        section.querySelectorAll(".docs-nav-disclosure").forEach((group) => {
          group.hidden = Array.from(group.querySelectorAll("a")).every((link) => link.hidden);
          if (words.length) group.open = !group.hidden;
        });
        if (words.length) section.open = !section.hidden;
      });
      if (!words.length && unfilteredState) {
        unfilteredState.forEach((open, disclosure) => {
          disclosure.open = open;
        });
        unfilteredState = undefined;
      }
      status.textContent = words.length
        ? count
          ? `${count} matching ${count === 1 ? "page" : "pages"}.`
          : "No matching pages. Try another filter."
        : "";
    });
    filter.hidden = false;
    if (document.readyState === "complete") {
      window.requestAnimationFrame(scrollSidebarToCurrent);
    } else {
      window.addEventListener(
        "load",
        () => {
          window.requestAnimationFrame(scrollSidebarToCurrent);
        },
        { once: true },
      );
    }
  }

  function scrollSidebarToCurrent() {
    const sidebar = document.querySelector(".docs-sidebar");
    const current = sidebar?.querySelector('[aria-current="page"]');
    if (!current || current.hidden || sidebar.inert) return;
    const bounds = sidebar.getBoundingClientRect();
    const item = current.getBoundingClientRect();
    const top = bounds.top + sidebar.querySelector(".docs-nav-filter").offsetHeight + 8;
    const bottom = Math.min(bounds.bottom, window.innerHeight) - 8;
    if (item.bottom > bottom) sidebar.scrollTop += Math.ceil(item.bottom - bottom);
    else if (item.top < top) sidebar.scrollTop -= top - item.top;
  }

  function wireSidebarToggle() {
    const sidebar = document.querySelector(".docs-sidebar");
    const toggleButtons = Array.from(document.querySelectorAll("[data-docs-sidebar-toggle]"));

    if (!sidebar || !toggleButtons.length) {
      return;
    }

    const updateTopbarHeight = () => {
      root.style.setProperty("--docs-topbar-height", `${topbar.getBoundingClientRect().height}px`);
      window.requestAnimationFrame(scrollSidebarToCurrent);
    };
    new ResizeObserver(updateTopbarHeight).observe(topbar, { box: "border-box" });
    updateTopbarHeight();

    const sidebarId = sidebar.id || "docs-sidebar";
    sidebar.id = sidebarId;

    const backdrop = document.createElement("div");
    backdrop.className = "docs-sidebar-backdrop";
    document.body.appendChild(backdrop);

    const mobile = window.matchMedia("(max-width: 1000px)");
    const toggle = toggleButtons[0];
    const sidebarHeader = sidebar.querySelector(".docs-sidebar-header");
    const shell = sidebar.closest(".docs-shell");
    let desktopOpen = true;
    const setOpen = (open) => {
      const focused = document.activeElement;
      const restoreFocus = focused === toggle || (!open && sidebar.contains(focused));
      if (!mobile.matches) desktopOpen = open;
      sidebar.inert = !open;
      document.body.classList.toggle("docs-sidebar-open", mobile.matches && open);
      document.body.classList.toggle("docs-sidebar-collapsed", !mobile.matches && !open);
      if (open) sidebarHeader.prepend(toggle);
      else shell.before(toggle);
      toggle.title = open ? "Collapse page navigation" : "Expand page navigation";
      toggleButtons.forEach((button) => {
        button.setAttribute("aria-expanded", open ? "true" : "false");
      });
      if (restoreFocus) toggle.focus({ preventScroll: true });
      if (open) window.requestAnimationFrame(scrollSidebarToCurrent);
    };

    toggleButtons.forEach((button) => {
      button.setAttribute("aria-controls", sidebarId);
      button.addEventListener("click", () => {
        setOpen(sidebar.inert);
      });
    });

    backdrop.addEventListener("click", () => setOpen(false));

    sidebar.querySelectorAll("a[href]").forEach((link) => {
      link.addEventListener("click", () => {
        if (mobile.matches) {
          setOpen(false);
        }
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && mobile.matches) {
        setOpen(false);
      }
    });

    const syncLayout = () => setOpen(mobile.matches ? false : desktopOpen);

    if (typeof mobile.addEventListener === "function") {
      mobile.addEventListener("change", syncLayout);
    } else if (typeof mobile.addListener === "function") {
      mobile.addListener(syncLayout);
    }
    document.body.classList.add("docs-sidebar-enhanced");
    syncLayout();
  }

  function getThemeChoosers() {
    return document.querySelectorAll("[data-theme-select]");
  }

  function applyTheme(theme) {
    const dark = theme === "dark";

    root.setAttribute("data-theme", dark ? "dark" : "light");
    root.style.colorScheme = dark ? "dark" : "light";

    document.dispatchEvent(new Event("wm-showcase-content"));
  }

  function enhanceChooser(chooser, choices) {
    if (typeof HTMLElement.prototype.showPopover !== "function") return () => {};
    const icon = (choice) =>
      choice.path
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${choice.path}</svg>`
        : "";
    const labels = Array.from(chooser.labels ?? []);
    const label =
      labels.map((node) => node.textContent.trim()).join(" ") ||
      chooser.getAttribute("aria-label") ||
      "Theme";
    const id =
      chooser.id || `docs-chooser-${document.querySelectorAll(".docs-theme-chooser").length}`;
    const wrapper = document.createElement("div");
    wrapper.className = "docs-theme-chooser";
    chooser.before(wrapper);
    wrapper.append(chooser);
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "docs-topbar-toggle docs-theme-trigger";
    trigger.id = `${id}-trigger`;
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-expanded", "false");
    if (chooser.hasAttribute("aria-describedby"))
      trigger.setAttribute("aria-describedby", chooser.getAttribute("aria-describedby"));
    const panel = document.createElement("div");
    panel.className = "docs-theme-menu";
    panel.id = `${id}-menu`;
    panel.setAttribute("role", "menu");
    panel.setAttribute("aria-label", label);
    panel.setAttribute("popover", "auto");
    trigger.setAttribute("aria-controls", panel.id);
    let parent = panel;
    let groupLabel;
    const items = choices.map((choice) => {
      if (choice.group !== groupLabel) {
        groupLabel = choice.group;
        parent = panel;
        if (groupLabel) {
          parent = document.createElement("div");
          parent.className = "docs-theme-group";
          parent.setAttribute("role", "group");
          parent.setAttribute("aria-label", groupLabel);
          const heading = document.createElement("div");
          heading.className = "docs-theme-group-label";
          heading.setAttribute("aria-hidden", "true");
          heading.textContent = groupLabel;
          parent.append(heading);
          panel.append(parent);
        }
      }
      const item = document.createElement("button");
      item.type = "button";
      item.setAttribute("role", "menuitemradio");
      item.tabIndex = -1;
      item.dataset.value = choice.value;
      item.innerHTML = `${icon(choice)}<span></span>`;
      item.querySelector("span").textContent = choice.label;
      item.addEventListener("click", () => {
        chooser.value = choice.value;
        chooser.dispatchEvent(new Event("change", { bubbles: true }));
        panel.hidePopover();
        trigger.focus({ preventScroll: true });
      });
      parent.append(item);
      return item;
    });
    const update = () => {
      const choice = choices.find((choice) => choice.value === chooser.value);
      trigger.innerHTML = `${icon(choice)}<span></span><svg class="docs-theme-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
      trigger.querySelector("span").textContent = choice.label;
      trigger.setAttribute("aria-label", `${label}: ${choice.label}`);
      trigger.disabled = chooser.disabled;
      items.forEach((item) =>
        item.setAttribute("aria-checked", String(item.dataset.value === chooser.value)),
      );
    };
    const focusItem = (item) => {
      item.focus({ preventScroll: true });
      const bounds = panel.getBoundingClientRect();
      const top = bounds.top + panel.clientTop;
      const bottom = top + panel.clientHeight;
      const itemBounds = item.getBoundingClientRect();
      if (itemBounds.top < top) panel.scrollTop -= top - itemBounds.top;
      else if (itemBounds.bottom > bottom) panel.scrollTop += itemBounds.bottom - bottom;
    };
    let pageScroll;
    const open = (last = false) => {
      const bounds = trigger.getBoundingClientRect();
      panel.style.maxHeight = `${Math.max(8, bounds.top - 12, window.innerHeight - bounds.bottom - 12)}px`;
      panel.showPopover();
      panel.style.left = `${Math.max(8, Math.min(bounds.right - panel.offsetWidth, window.innerWidth - panel.offsetWidth - 8))}px`;
      panel.style.top = `${bounds.bottom + panel.offsetHeight + 8 > window.innerHeight ? Math.max(8, bounds.top - panel.offsetHeight - 4) : bounds.bottom + 4}px`;
      trigger.setAttribute("aria-expanded", "true");
      focusItem(last ? items.at(-1) : items.find((item) => item.dataset.value === chooser.value));
      pageScroll = { x: window.scrollX, y: window.scrollY };
    };
    trigger.addEventListener("click", () => {
      if (panel.matches(":popover-open")) panel.hidePopover();
      else open();
    });
    trigger.addEventListener("keydown", (event) => {
      if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      open(event.key === "ArrowUp");
    });
    panel.addEventListener("keydown", (event) => {
      const index = items.indexOf(document.activeElement);
      const next = {
        ArrowDown: items[(index + 1) % items.length],
        ArrowUp: items[(index - 1 + items.length) % items.length],
        Home: items[0],
        End: items.at(-1),
      }[event.key];
      if (next) {
        event.preventDefault();
        focusItem(next);
      } else if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        panel.hidePopover();
        trigger.focus({ preventScroll: true });
      } else if (event.key === "Tab") {
        panel.hidePopover();
        trigger.focus({ preventScroll: true });
      } else {
        const match = items.find((item) =>
          item.textContent.toLowerCase().startsWith(event.key.toLowerCase()),
        );
        if (event.key.length === 1 && match && event.key !== " ") {
          event.preventDefault();
          focusItem(match);
        }
      }
    });
    panel.addEventListener("beforetoggle", (event) => {
      trigger.setAttribute("aria-expanded", String(event.newState === "open"));
    });
    const close = () => {
      if (panel.matches(":popover-open")) panel.hidePopover();
    };
    window.addEventListener("resize", close);
    window.addEventListener(
      "scroll",
      (event) => {
        if (event.target === panel) return;
        // Ignore page-scroll events queued before opening the sticky-footer menu.
        if (
          (event.target === document || event.target === window) &&
          window.scrollX === pageScroll?.x &&
          window.scrollY === pageScroll?.y
        )
          return;
        close();
      },
      { capture: true, passive: true },
    );
    labels.forEach((node) => {
      node.htmlFor = trigger.id;
    });
    chooser.hidden = true;
    wrapper.append(trigger, panel);
    update();
    return update;
  }

  function wireThemeChooser() {
    if (topbar.dataset.siteThemeOwner === "react") return;
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const normalize = (value) => (value === "dark" || value === "light" ? value : "system");
    let preference = "system";
    try {
      preference = normalize(localStorage.getItem(key));
    } catch (error) {
      console.warn("Showcase theme preference could not be read.", error);
    }
    const menus = [];
    const choices = [
      {
        value: "system",
        label: "Auto",
        path: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
      },
      {
        value: "light",
        label: "Light",
        path: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
      },
      {
        value: "dark",
        label: "Dark",
        path: '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
      },
    ];
    const update = () => {
      applyTheme(preference === "system" ? (system.matches ? "dark" : "light") : preference);
      getThemeChoosers().forEach((chooser) => {
        chooser.value = preference;
      });
      menus.forEach((update) => update());
    };
    update();
    system.addEventListener("change", () => {
      if (preference === "system") update();
    });
    window.addEventListener("storage", (event) => {
      if (event.key !== key && event.key !== null) return;
      preference = normalize(event.newValue);
      update();
    });
    window.addEventListener("wm-theme-preference-change", (event) => {
      if (event.detail.storageKey !== key) return;
      preference = normalize(event.detail.preference);
      update();
    });

    getThemeChoosers().forEach((chooser) => {
      chooser.disabled = false;
      chooser.addEventListener("change", function () {
        preference = normalize(chooser.value);
        try {
          if (preference === "system") localStorage.removeItem(key);
          else localStorage.setItem(key, preference);
        } catch (error) {
          console.warn("Showcase theme preference could not be saved.", error);
        }
        update();
      });
      menus.push(enhanceChooser(chooser, choices));
    });
    update();
  }

  function wirePaletteChooser() {
    for (const [id, attribute] of [
      ["site-palette", "data-site-palette"],
      ["site-density", "data-density"],
    ]) {
      const chooser = document.getElementById(id);
      const update = enhanceChooser(
        chooser,
        [...chooser.options].map((option) => ({
          value: option.value,
          label: option.textContent,
          group: option.closest("optgroup")?.label,
        })),
      );
      chooser.addEventListener("change", update);
      new MutationObserver(update).observe(root, {
        attributes: true,
        attributeFilter: [attribute],
      });
    }
  }

  function updateFontStatus() {
    if (!fontStatusNodes.length || !document.fonts) {
      return;
    }

    document.fonts.ready.then(function () {
      const interLoaded = document.fonts.check('16px "Inter"');

      fontStatusNodes.forEach((node) => {
        if (interLoaded) {
          node.textContent = "Font status: Inter loaded";
          node.classList.add("font-status-ok");
          node.classList.remove("font-status-warn");
        } else {
          node.textContent = "Font status: Inter not loaded (using fallback stack)";
          node.classList.add("font-status-warn");
          node.classList.remove("font-status-ok");
        }
      });
    });
  }

  function formatCurrency(value) {
    // oxlint-disable-next-line wintermuted-i18n/active-locale -- The showcase is English documentation, so its sample data is formatted in US English. https://github.com/wintermuted/wintermuted-ui/issues/168
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  }

  function renderSampleDataShowcase() {
    const mount = document.querySelector("[data-sample-data-showcase]");
    if (!mount) {
      return;
    }

    const data = {
      range: "Jan 2026 - Jun 2026",
      merchants: [
        { name: "Figma", amount: 180, frequency: "Monthly", status: "Confirmed" },
        { name: "Notion", amount: 96, frequency: "Annual", status: "Detected" },
        { name: "Sentry", amount: 264, frequency: "Monthly", status: "Confirmed" },
        { name: "Linear", amount: 144, frequency: "Monthly", status: "Pending Cancel" },
      ],
      monthly: [
        { month: "Jan", spend: 628, savings: 26 },
        { month: "Feb", spend: 612, savings: 44 },
        { month: "Mar", spend: 604, savings: 51 },
        { month: "Apr", spend: 587, savings: 73 },
        { month: "May", spend: 571, savings: 86 },
        { month: "Jun", spend: 552, savings: 102 },
      ],
    };

    const totalSpend = data.monthly.reduce((sum, row) => sum + row.spend, 0);
    const totalSavings = data.monthly.reduce((sum, row) => sum + row.savings, 0);
    const activeSubscriptions = data.merchants.filter(
      (row) => row.status !== "Pending Cancel",
    ).length;

    const statMount = mount.querySelector("[data-sample-stats]");
    const tableMount = mount.querySelector("[data-sample-table]");
    const chartMount = mount.querySelector("[data-sample-chart]");
    const rangeMount = mount.querySelector("[data-sample-range]");

    if (rangeMount) {
      rangeMount.textContent = data.range;
    }

    if (statMount) {
      const cards = [
        { value: formatCurrency(totalSpend), label: "Total spend" },
        { value: formatCurrency(totalSavings), label: "Savings identified", tone: "success" },
        { value: String(activeSubscriptions), label: "Active subscriptions" },
      ];

      statMount.innerHTML = cards
        .map((card) => {
          const toneClass = card.tone === "success" ? " stat-card-success" : "";
          return `<div class="stat-card${toneClass}"><div class="stat-value">${card.value}</div><div class="stat-label">${card.label}</div></div>`;
        })
        .join("");
    }

    if (tableMount) {
      tableMount.innerHTML = data.merchants
        .map((row) => {
          return `<tr><td>${row.name}</td><td>${formatCurrency(row.amount)}</td><td>${row.frequency}</td><td>${row.status}</td></tr>`;
        })
        .join("");
    }

    if (chartMount) {
      const maxSpend = Math.max(...data.monthly.map((row) => row.spend));
      chartMount.innerHTML = data.monthly
        .map((row) => {
          const spendHeight = Math.max(10, Math.round((row.spend / maxSpend) * 140));
          const savingsHeight = Math.max(8, Math.round((row.savings / maxSpend) * 140));
          return `<div class="sample-data-bar-group"><div class="sample-data-bars"><span class="sample-data-bar sample-data-bar-spend" style="height:${spendHeight}px" title="${row.month} spend ${formatCurrency(row.spend)}" aria-label="${row.month} spend ${formatCurrency(row.spend)}" role="img" tabindex="0"></span><span class="sample-data-bar sample-data-bar-savings" style="height:${savingsHeight}px" title="${row.month} savings ${formatCurrency(row.savings)}" aria-label="${row.month} savings ${formatCurrency(row.savings)}" role="img" tabindex="0"></span></div><span class="sample-data-bar-label">${row.month}</span></div>`;
        })
        .join("");
    }
  }

  wireSidebarNavigation();
  wireSidebarToggle();
  wireContentAnchors();
  wireThemeChooser();
  document.addEventListener("DOMContentLoaded", wirePaletteChooser, { once: true });
  updateFontStatus();
  renderSampleDataShowcase();
  wireCopyButtons();

  function wireCopyButtons() {
    document.querySelectorAll("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pre = btn.closest(".code-sample").querySelector(".code-block");
        if (!pre || !navigator.clipboard) return;
        navigator.clipboard.writeText(pre.textContent.trim()).then(function () {
          var prev = btn.textContent;
          btn.textContent = "Copied!";
          setTimeout(function () {
            btn.textContent = prev;
          }, 1500);
        });
      });
    });
  }
})();
