import assert from "node:assert/strict";
import { test } from "node:test";
import { h, React, render, screen } from "./setup.js";
const { LucideIcon } = await import("@wintermuted/ui-react-lucide");
import { Sun, Moon } from "lucide";
import { renderToString } from "react-dom/server";

test("LucideIcon forwards SVG refs/props and updates React-owned icon nodes", () => {
  const ref = React.createRef();
  const view = render(h(LucideIcon, { icon: Sun, "aria-label": "Day", ref, width: 18 }));
  const svg = screen.getByRole("img", { name: "Day" });
  assert.equal(ref.current, svg);
  assert.equal(svg.getAttribute("width"), "18");
  assert.equal(svg.getAttribute("aria-hidden"), null);
  const initial = svg.innerHTML;
  view.rerender(h(LucideIcon, { icon: Moon, "aria-label": "Night", ref }));
  assert.equal(screen.getByRole("img", { name: "Night" }), svg);
  assert.notEqual(svg.innerHTML, initial);
});

test("LucideIcon is decorative by default and renders SVG on the server", () => {
  const { container } = render(h(LucideIcon, { icon: Sun }));
  assert.equal(container.querySelector("svg").getAttribute("aria-hidden"), "true");
  assert.equal(screen.queryByRole("img"), null);
  const html = renderToString(h(LucideIcon, { icon: Sun, "aria-label": "Sun" }));
  assert.match(html, /role="img"/);
  assert.match(html, /<circle/);
});
