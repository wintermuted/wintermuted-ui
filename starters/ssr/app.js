import { createElement as h, useEffect, useState } from "react";
import { Button, ThemeProvider, ThemeSelect } from "@wintermuted/ui-react";
import { storageKey } from "./theme-config.js";

export function App() {
  const [count, setCount] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return h(
    "main",
    { className: "starter" },
    h("h1", null, "SSR starter"),
    mounted ? h(ThemeProvider, { storageKey }, h(ThemeSelect, { label: "Appearance" })) : null,
    h(Button, { onClick: () => setCount((value) => value + 1) }, "Add one"),
    h("p", { role: "status" }, `Count: ${count}`),
  );
}
