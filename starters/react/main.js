import "@wintermuted/ui-theme/index.css";
import "./app.css";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { initTheme } from "@wintermuted/ui-react/theme";
import { App } from "./app.js";
import { storageKey } from "./theme-config.js";

initTheme({ storageKey });
const root = document.getElementById("root");
if (!root) throw new Error("Missing application root.");
createRoot(root).render(createElement(App));
