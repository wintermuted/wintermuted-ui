import assert from "node:assert/strict";
import { test } from "node:test";
import { h, React, render, screen } from "./setup.js";
import { waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
const { MermaidDiagram } = await import("@wintermuted/ui-react-mermaid");

test("MermaidDiagram SSR retains escaped source without requiring a browser renderer", () => {
  const html = renderToString(h(MermaidDiagram, { source: "<unsafe>", label: "Pipeline" }));
  assert.match(html, /&lt;unsafe&gt;/);
  assert.match(html, /aria-busy="true"/);
  assert.doesNotMatch(html, /<svg/);
});

test("MermaidDiagram reports empty source and supports StrictMode cleanup", async () => {
  const errors = [];
  const view = render(
    h(
      React.StrictMode,
      null,
      h(MermaidDiagram, {
        source: "",
        label: "Invalid pipeline",
        onError: (error) => errors.push(error),
      }),
    ),
  );
  await waitFor(() => assert.ok(screen.getByRole("alert")), { timeout: 15000 });
  assert.equal(errors.length, 1, "The abandoned StrictMode render must not report");
  assert.match(screen.getByRole("alert").textContent, /could not be rendered/);
  assert.equal(view.container.querySelector("pre").textContent, "");
  assert.equal(view.container.querySelector("figure").getAttribute("aria-busy"), "false");
  view.unmount();
  assert.equal(document.querySelector('[style*="visibility: hidden"]'), null);
});

test("MermaidDiagram alerts with the caller's errorMessage and still reports the English error", async () => {
  const errors = [];
  const props = { source: "", label: "Invalid pipeline", onError: (error) => errors.push(error) };
  const view = render(
    h(MermaidDiagram, { ...props, errorMessage: "Le diagramme n'a pas pu être affiché." }),
  );
  await waitFor(() => assert.ok(screen.getByRole("alert")), { timeout: 15000 });
  assert.equal(screen.getByRole("alert").textContent, "Le diagramme n'a pas pu être affiché.");
  assert.equal(errors.length, 1);
  assert.match(errors[0].message, /could not be rendered/);
  view.rerender(h(MermaidDiagram, props));
  assert.equal(screen.getByRole("alert").textContent, errors[0].message);
});
