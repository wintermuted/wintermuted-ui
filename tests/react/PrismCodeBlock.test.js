import assert from "node:assert/strict";
import { test } from "node:test";
import { h, render, screen } from "./setup.js";
import { waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
const { PrismCodeBlock } = await import("@wintermuted/ui-react-prism");

test("PrismCodeBlock highlights locally and retains safe text when language changes", async () => {
  const source = "const message = '<script>alert(1)</script>';";
  const { container, rerender } = render(h(PrismCodeBlock, { source, language: "javascript", className: "custom-sample", "aria-label": "Example" }));
  await waitFor(() => assert.ok(container.querySelector(".token.keyword")));
  assert.ok(container.querySelector(".code-sample.custom-sample[data-lang='javascript']"));
  assert.equal(container.querySelector("code").textContent, source);
  assert.equal(container.querySelector("script"), null);
  rerender(h(PrismCodeBlock, { source: "<safe>", language: "missing-language" }));
  await waitFor(() => assert.equal(container.querySelector("code").textContent, "<safe>"));
  assert.equal(container.querySelector(".token"), null);
  assert.equal(screen.queryByRole("alert"), null);
});

test("PrismCodeBlock server markup is escaped source, not vendor HTML", () => {
  const html = renderToString(h(PrismCodeBlock, { source: "<script>", language: "html" }));
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /class="token/);
});
