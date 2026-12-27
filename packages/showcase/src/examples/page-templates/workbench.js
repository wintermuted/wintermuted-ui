export function initialize(root = document) {
  const board = root.querySelector(".workbench-board");
  const cells = [...board.querySelectorAll("input")];
  const size = root.querySelector("#board-size");
  function update() {
    root.querySelector("[data-active-count]").textContent =
      `${cells.filter((cell) => cell.checked).length} active cells`;
    board.style.width = `${size.value}%`;
    root.querySelector("output").textContent = `${size.value}%`;
  }
  board.addEventListener("change", update);
  size.addEventListener("input", update);
  root.querySelector("[data-invert]").addEventListener("click", () => {
    cells.forEach((cell) => {
      cell.checked = !cell.checked;
    });
    update();
  });
  root.querySelector("[data-clear]").addEventListener("click", () => {
    cells.forEach((cell) => {
      cell.checked = false;
    });
    update();
  });
  root.querySelector("[data-reset]").addEventListener("click", () => {
    cells.forEach((cell, index) => {
      cell.checked = [8, 15, 20, 21, 22].includes(index);
    });
    size.value = "85";
    update();
  });
}
