(function () {
  const topbar = document.querySelector(".docs-topbar-global");
  const key = topbar.dataset.siteThemeKey;
  const root = document.documentElement;
  const fontStatusNodes = document.querySelectorAll("[data-font-status]");


  function wireSidebarToggle() {
    const sidebar = document.querySelector(".docs-sidebar");
    const toggleButtons = Array.from(document.querySelectorAll("[data-docs-sidebar-toggle]"));

    if (!sidebar || !toggleButtons.length) {
      return;
    }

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

  function getToggleButtons() {
    return document.querySelectorAll("[data-theme-toggle]");
  }

  function applyTheme(theme) {
    const dark = theme === "dark";

    if (dark) {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }

    const iconName = dark ? "sun" : "moon";
    const label = dark ? "Light" : "Dark";

    getToggleButtons().forEach((button) => {
      button.innerHTML = `<i data-lucide="${iconName}" aria-hidden="true"></i><span>${label}</span>`;
      button.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    });

    document.dispatchEvent(new Event("wm-showcase-content"));
  }

  function wireThemeToggle() {
    if (topbar.dataset.siteThemeOwner === "react") return;
    const saved = localStorage.getItem(key);
    const initial = saved === "dark" ? "dark" : "light";
    applyTheme(initial);

    getToggleButtons().forEach((button) => {
      button.addEventListener("click", function () {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        localStorage.setItem(key, next);
        applyTheme(next);
      });
    });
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

  wireSidebarToggle();
  wireThemeToggle();
  updateFontStatus();
  renderSampleDataShowcase();
  wireCopyButtons();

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
