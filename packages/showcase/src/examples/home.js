const workbench = document.querySelector("[data-home-workbench]");
const tablist = workbench.querySelector('[role="tablist"]');
const tabs = [...tablist.querySelectorAll("[data-home-view]")];
const panels = [...workbench.querySelectorAll("[data-home-panel]")];

function activate(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    tab.classList.toggle("wm-tab-btn-active", active);
  }
  for (const panel of panels) panel.hidden = panel.id !== selected.getAttribute("aria-controls");
}

for (const [index, tab] of tabs.entries()) {
  const panel = document.getElementById(tab.getAttribute("aria-controls"));
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.tabIndex = 0;
  tab.addEventListener("click", () => activate(tab));
  tab.addEventListener("keydown", event => {
    let target;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      const rtl = getComputedStyle(tablist).direction === "rtl";
      const step = (event.key === "ArrowRight") !== rtl ? 1 : -1;
      target = tabs[(index + step + tabs.length) % tabs.length];
    }
    if (event.key === "Home") target = tabs[0];
    if (event.key === "End") target = tabs[tabs.length - 1];
    if (!target) return;
    event.preventDefault();
    activate(target);
    target.focus();
  });
}
activate(tabs[0]);
document.querySelector("[data-home-views]").hidden = false;

const copy = document.querySelector("[data-home-copy]");
copy.addEventListener("click", async () => {
  const status = document.querySelector("[data-home-copy-status]");
  try {
    await navigator.clipboard.writeText(document.querySelector("[data-home-command]").textContent.trim());
    status.textContent = "Install command copied.";
  } catch (error) {
    status.textContent = "Could not copy. Select the command above and copy it manually.";
    console.warn("Homepage install command copy failed", error);
  }
});
copy.hidden = false;

const form = document.querySelector("[data-home-form]");
form.addEventListener("submit", event => {
  event.preventDefault();
  const name = new FormData(form).get("workspace");
  form.querySelector("output").textContent = `Preview updated for ${name}. Nothing was sent or saved to a server.`;
});
form.querySelector("[data-home-update]").disabled = false;
