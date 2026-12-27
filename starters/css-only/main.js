import "@wintermuted/ui-theme/index.css";
import "./app.css";

const button = document.getElementById("increment");
const status = document.getElementById("count");
if (!button || !status) throw new Error("Missing starter controls.");
let count = 0;
button.addEventListener("click", () => {
  status.textContent = `Count: ${++count}`;
});
