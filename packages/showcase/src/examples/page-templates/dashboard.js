const initialized = new WeakSet();

export function initialize(root = document) {
  const page = root.matches?.("[data-dashboard]") ? root : root.querySelector("[data-dashboard]");
  if (!page || initialized.has(page)) return;
  initialized.add(page);
  const activity = page.querySelector("[data-activity]");
  const groups = [...page.querySelectorAll("[data-task-group]")];
  function updateCounts() {
    for (const group of groups) {
      const remaining = group.querySelectorAll("[data-task]:not(:checked)").length;
      group.querySelector("[data-remaining]").textContent = `${remaining} remaining`;
      group.querySelector("[data-empty]").hidden = remaining !== 0;
    }
  }
  page.addEventListener("change", (event) => {
    if (!event.target.matches("[data-task]")) return;
    const task = event.target;
    const group = task.closest("[data-task-group]");
    const action = task.checked
      ? group.dataset.taskGroup === "soon"
        ? "planned"
        : "resolved"
      : "reopened";
    activity.textContent = `${task.dataset.task}: ${action} in this demo.`;
    updateCounts();
  });
  page.querySelector("[data-reset]").addEventListener("click", () => {
    for (const task of page.querySelectorAll("[data-task]")) task.checked = false;
    updateCounts();
    activity.textContent = "Demo reset. All planning and maintenance tasks are open again.";
  });
  updateCounts();
}
