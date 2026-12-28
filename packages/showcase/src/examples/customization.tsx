import { createRoot } from "react-dom/client";
import { CustomizationExample } from "./customization/CustomizationExample";
import html from "./customization/customization.html?raw";
import css from "./customization/customization.css?raw";
import react from "./customization/CustomizationExample.tsx?raw";

const htmlRoot = document.getElementById("customization-html");
const reactRoot = document.getElementById("customization-react");
if (!htmlRoot || !reactRoot) throw new Error("Missing customization example roots");
htmlRoot.innerHTML = html;
createRoot(reactRoot).render(<CustomizationExample />);
for (const [id, source] of Object.entries({
  "customization-html-source": html,
  "customization-css-source": css,
  "customization-react-source": react,
})) {
  const target = document.getElementById(id);
  if (!target) throw new Error(`Missing customization source: ${id}`);
  target.textContent = source.trim();
}
document.dispatchEvent(new CustomEvent("wm-showcase-content"));
