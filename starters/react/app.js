import { createElement as h, useState } from "react";
import { Button, ThemeProvider, ThemeSelect } from "@wintermuted/ui-react";
import { storageKey } from "./theme-config.js";

export function App() {
  const [count, setCount] = useState(0);
  return h(
    ThemeProvider,
    { storageKey },
    h(
      "main",
      { className: "starter" },
      h("h1", null, "React starter"),
      h(ThemeSelect, { label: "Appearance" }),
      h(Button, { onClick: () => setCount((value) => value + 1) }, "Add one"),
      h("p", { role: "status" }, `Count: ${count}`),
    ),
  );
}
