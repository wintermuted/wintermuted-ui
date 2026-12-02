(function () {
  const topbar = document.querySelector(".docs-topbar-global");
  const key = topbar.dataset.siteThemeKey;
  const root = document.documentElement;
  const fontStatusNodes = document.querySelectorAll("[data-font-status]");


  function slugify(text) {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  }

  function buildPageOutline() {
    const docsShell = document.querySelector(".docs-shell");
    const main = document.querySelector(".docs-main");

    if (!docsShell || !main || docsShell.classList.contains("docs-shell-home") || docsShell.querySelector(".docs-outline-rail")) {
      return;
    }

    const headings = Array.from(
      main.querySelectorAll(".page-header .page-title, .docs-main > h3, .docs-main > .docs-section > .section-title")
    );

    if (!headings.length) {
      return;
    }

    const usedIds = new Set();
    headings.forEach((heading) => {
      if (heading.id) {
        usedIds.add(heading.id);
      }
    });

    headings.forEach((heading, index) => {
      if (heading.id) {
        return;
      }

      const base = slugify(heading.textContent || "section") || `section-${index + 1}`;
      let id = base;
      let counter = 2;

      while (usedIds.has(id) || document.getElementById(id)) {
        id = `${base}-${counter}`;
        counter += 1;
      }

      heading.id = id;
      usedIds.add(id);
    });

    const outline = document.createElement("nav");
    outline.className = "docs-outline-group";
    outline.setAttribute("aria-label", "Page outline");

    const outlineRail = document.createElement("aside");
    outlineRail.className = "docs-outline-rail";

    const label = document.createElement("p");
    label.className = "docs-outline-label";
    label.textContent = "On This Page";

    const links = document.createElement("div");
    links.className = "docs-outline-links";

    headings.forEach((heading) => {
      const link = document.createElement("a");
      link.className = "docs-outline-link";
      link.href = `#${heading.id}`;
      link.textContent = (heading.textContent || "").trim();
      link.setAttribute("data-outline-target", heading.id);
      links.appendChild(link);
    });

    outline.append(label, links);
    outlineRail.appendChild(outline);
    docsShell.appendChild(outlineRail);

    const outlineLinks = Array.from(links.querySelectorAll(".docs-outline-link"));
    const updateActive = () => {
      let activeId = headings[0].id;
      const offset = 120;

      headings.forEach((heading) => {
        const rect = heading.getBoundingClientRect();
        if (rect.top - offset <= 0) {
          activeId = heading.id;
        }
      });

      outlineLinks.forEach((link) => {
        const isActive = link.getAttribute("data-outline-target") === activeId;
        link.classList.toggle("is-active", isActive);
        if (isActive) {
          link.setAttribute("aria-current", "true");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("hashchange", updateActive);
    updateActive();
  }

  function wireContentAnchors() {
    const alignTarget = () => {
      if (!window.location.hash) return;
      let id;
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch (error) {
        console.warn("Showcase anchor could not be decoded.", error);
        return;
      }
      const target = document.getElementById(id);
      if (!target?.closest(".docs-main")) return;
      root.style.setProperty("--docs-topbar-height", `${topbar.getBoundingClientRect().height}px`);
      target.scrollIntoView({ block: "start", behavior: "instant" });
    };
    const scheduleAlignment = () => window.requestAnimationFrame(alignTarget);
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
          const text = `${sectionLabel} ${group?.querySelector("summary").textContent ?? ""} ${link.textContent}`.toLowerCase();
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
        unfilteredState.forEach((open, disclosure) => { disclosure.open = open; });
        unfilteredState = undefined;
      }
      status.textContent = words.length
        ? count ? `${count} matching ${count === 1 ? "page" : "pages"}.` : "No matching pages. Try another filter."
        : "";
    });
    filter.hidden = false;
    if (document.readyState === "complete") {
      window.requestAnimationFrame(scrollSidebarToCurrent);
    } else {
      window.addEventListener("load", () => {
        window.requestAnimationFrame(scrollSidebarToCurrent);
      }, { once: true });
    }
  }

  function scrollSidebarToCurrent() {
    const sidebar = document.querySelector(".docs-sidebar");
    const current = sidebar?.querySelector('[aria-current="page"]');
    if (!current || current.hidden) return;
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
    new ResizeObserver(updateTopbarHeight).observe(topbar);
    updateTopbarHeight();

    const sidebarId = sidebar.id || "docs-sidebar";
    sidebar.id = sidebarId;

    const backdrop = document.createElement("div");
    backdrop.className = "docs-sidebar-backdrop";
    document.body.appendChild(backdrop);

    const mobile = window.matchMedia("(max-width: 1000px)");
    const setOpen = (open) => {
      document.body.classList.toggle("docs-sidebar-open", open);
      toggleButtons.forEach((button) => {
        button.setAttribute("aria-expanded", open ? "true" : "false");
      });
      if (open) window.requestAnimationFrame(scrollSidebarToCurrent);
    };

    toggleButtons.forEach((button) => {
      button.setAttribute("aria-controls", sidebarId);
      button.addEventListener("click", () => {
        setOpen(!document.body.classList.contains("docs-sidebar-open"));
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
      if (event.key === "Escape") {
        setOpen(false);
      }
    });

    const closeOnDesktop = () => {
      if (!mobile.matches) {
        setOpen(false);
      }
    };

    if (typeof mobile.addEventListener === "function") {
      mobile.addEventListener("change", closeOnDesktop);
    } else if (typeof mobile.addListener === "function") {
      mobile.addListener(closeOnDesktop);
    }
    document.body.classList.add("docs-sidebar-enhanced");
  }

  function getThemeChoosers() {
    return document.querySelectorAll("[data-theme-select]");
  }

  function applyTheme(theme) {
    const dark = theme === "dark";

    root.setAttribute("data-theme", dark ? "dark" : "light");
    root.style.colorScheme = dark ? "dark" : "light";

    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  function wireThemeChooser() {
    if (topbar.dataset.siteThemeOwner === "react") return;
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const normalize = (value) => value === "dark" || value === "light" ? value : "system";
    let preference = "system";
    try {
      preference = normalize(localStorage.getItem(key));
    } catch (error) {
      console.warn("Showcase theme preference could not be read.", error);
    }
    const menus = [];
    const choices = [
      { value: "system", label: "Auto", path: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>' },
      { value: "light", label: "Light", path: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>' },
      { value: "dark", label: "Dark", path: '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>' },
    ];
    const icon = (choice) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${choice.path}</svg>`;
    const update = () => {
      applyTheme(preference === "system" ? system.matches ? "dark" : "light" : preference);
      getThemeChoosers().forEach((chooser) => { chooser.value = preference; });
      menus.forEach(({ trigger, items, label }) => {
        const choice = choices.find((choice) => choice.value === preference);
        trigger.innerHTML = `${icon(choice)}<span>${choice.label}</span><svg class="docs-theme-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
        trigger.setAttribute("aria-label", `${label}: ${choice.label}`);
        items.forEach((item) => item.setAttribute("aria-checked", String(item.dataset.value === preference)));
      });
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
      if (typeof HTMLElement.prototype.showPopover !== "function") return;
      const labels = Array.from(chooser.labels ?? []);
      const wrapper = document.createElement("div");
      wrapper.className = "docs-theme-chooser";
      chooser.before(wrapper);
      wrapper.append(chooser);
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "docs-topbar-toggle docs-theme-trigger";
      trigger.id = `docs-theme-trigger-${menus.length}`;
      trigger.setAttribute("aria-haspopup", "menu");
      trigger.setAttribute("aria-expanded", "false");
      const label = labels.map(node => node.textContent.trim()).join(" ") || chooser.getAttribute("aria-label") || "Theme";
      const panel = document.createElement("div");
      panel.className = "docs-theme-menu";
      panel.id = `docs-theme-menu-${menus.length}`;
      panel.setAttribute("role", "menu");
      panel.setAttribute("aria-label", label);
      panel.setAttribute("popover", "auto");
      trigger.setAttribute("aria-controls", panel.id);
      const items = choices.map((choice) => {
        const item = document.createElement("button");
        item.type = "button";
        item.setAttribute("role", "menuitemradio");
        item.tabIndex = -1;
        item.dataset.value = choice.value;
        item.innerHTML = `${icon(choice)}<span>${choice.label}</span>`;
        item.addEventListener("click", () => {
          chooser.value = choice.value;
          chooser.dispatchEvent(new Event("change", { bubbles: true }));
          panel.hidePopover();
          trigger.focus();
        });
        panel.append(item);
        return item;
      });
      const open = (last = false) => {
        panel.showPopover();
        const bounds = trigger.getBoundingClientRect();
        panel.style.left = `${Math.max(8, Math.min(bounds.right - panel.offsetWidth, window.innerWidth - panel.offsetWidth - 8))}px`;
        panel.style.top = `${bounds.bottom + panel.offsetHeight + 8 > window.innerHeight ? Math.max(8, bounds.top - panel.offsetHeight - 4) : bounds.bottom + 4}px`;
        trigger.setAttribute("aria-expanded", "true");
        (last ? items.at(-1) : items.find(item => item.dataset.value === preference)).focus();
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
          Home: items[0], End: items.at(-1),
        }[event.key];
        if (next) {
          event.preventDefault();
          next.focus();
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          panel.hidePopover();
          trigger.focus();
        } else if (event.key === "Tab") {
          panel.hidePopover();
          trigger.focus();
        } else {
          const match = items.find(item => item.textContent.toLowerCase().startsWith(event.key.toLowerCase()));
          if (event.key.length === 1 && match && event.key !== " ") {
            event.preventDefault();
            match.focus();
          }
        }
      });
      panel.addEventListener("beforetoggle", (event) => {
        trigger.setAttribute("aria-expanded", String(event.newState === "open"));
      });
      const close = () => { if (panel.matches(":popover-open")) panel.hidePopover(); };
      window.addEventListener("resize", close);
      window.addEventListener("scroll", close, { capture: true, passive: true });
      labels.forEach((node) => { node.htmlFor = trigger.id; });
      chooser.hidden = true;
      wrapper.append(trigger, panel);
      menus.push({ trigger, items, label });
    });
    update();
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
    const activeSubscriptions = data.merchants.filter((row) => row.status !== "Pending Cancel").length;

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

  buildPageOutline();
  wireSidebarNavigation();
  wireSidebarToggle();
  wireContentAnchors();
  wireThemeChooser();
  updateFontStatus();
  renderSampleDataShowcase();
  wireCopyButtons();

  // Prism syntax highlighting
  if (typeof Prism !== 'undefined') {
    Prism.plugins.autoloader.languages_path =
      'https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/';
    Prism.highlightAll();
  }

  function wireCopyButtons() {
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pre = btn.closest('.code-sample').querySelector('.code-block');
        if (!pre || !navigator.clipboard) return;
        navigator.clipboard.writeText(pre.textContent.trim()).then(function () {
          var prev = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(function () { btn.textContent = prev; }, 1500);
        });
      });
    });
  }
})();
