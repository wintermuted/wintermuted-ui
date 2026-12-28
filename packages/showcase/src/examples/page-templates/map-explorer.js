export function initialize(root = document) {
  const descriptions = {
    riverside: "Frequent service beside the river. Step-free boarding.",
    market: "A neighborhood market with covered seating.",
    gardens: "A quiet green space with a walking loop.",
  };
  for (const button of root.querySelectorAll("[data-place]")) {
    button.addEventListener("click", () => {
      root.querySelector(".map-explorer-layout").dataset.selected = button.dataset.place;
      root.querySelector("[data-place-name]").textContent = button.textContent;
      root.querySelector("[data-place-description]").textContent =
        descriptions[button.dataset.place];
      root
        .querySelector("svg")
        .setAttribute(
          "aria-label",
          `Illustrative neighborhood map. Selected: ${button.textContent}`,
        );
      root
        .querySelectorAll("[data-place]")
        .forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      root
        .querySelectorAll("[data-pin]")
        .forEach((pin) =>
          pin.classList.toggle("is-selected", pin.dataset.pin === button.dataset.place),
        );
    });
  }
}
