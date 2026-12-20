import { createRoot } from "react-dom/client";
import { LandingPage } from "./page-templates/LandingPage";
import { applyPreviewTheme, previewOptions } from "./page-templates/preview-options.js";

const root = document.getElementById("landing-react-preview");
if (!root) throw new Error("Missing React landing page preview root.");
const { theme, ...options } = previewOptions();
applyPreviewTheme(theme);
createRoot(root).render(<LandingPage {...options} />);
