import assert from "node:assert/strict";
import { test } from "node:test";
import { h, render, screen } from "./setup.js";
import { waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
const { PrismCodeBlock } = await import("@wintermuted/ui-react-prism");
const { initPrism } = await import("@wintermuted/ui-prism");

test("PrismCodeBlock highlights locally and retains safe text when language changes", async () => {
  const source = "const message = '<script>alert(1)</script>';";
  const { container, rerender } = render(
    h(PrismCodeBlock, {
      source,
      language: "javascript",
      className: "custom-sample",
      "aria-label": "Example",
    }),
  );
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

test("PrismCodeBlock code is a named region in the tab order so keyboard users can scroll it", () => {
  const { rerender } = render(
    h(PrismCodeBlock, { source: "const a = 1;", language: "tsx", "aria-label": "Outer" }),
  );
  const region = screen.getByRole("region", { name: "tsx code sample" });
  assert.equal(region.tagName, "PRE");
  assert.equal(region.tabIndex, 0);
  assert.equal(region.parentElement.getAttribute("aria-label"), "Outer");
  rerender(
    h(PrismCodeBlock, {
      source: "const a = 1;",
      language: "tsx",
      regionLabel: "Exemple de configuration",
    }),
  );
  assert.equal(screen.getByRole("region", { name: "Exemple de configuration" }), region);
  assert.match(
    renderToString(h(PrismCodeBlock, { source: "x", language: "css" })),
    /<pre class="code-block" tabindex="0" role="region" aria-label="css code sample">/,
  );
});

test("PrismCodeBlock alerts with the English default or the caller's errorMessage and reports the error", async () => {
  // A token pattern that isn't a RegExp makes Prism throw while highlighting.
  (await initPrism()).registerLanguage("broken-grammar", { word: 42 });
  const errors = [];
  const props = {
    source: "words",
    language: "broken-grammar",
    onError: (error) => errors.push(error),
  };
  const { container, rerender } = render(h(PrismCodeBlock, props));
  await waitFor(() => assert.ok(screen.getByRole("alert")));
  assert.match(
    screen.getByRole("alert").textContent,
    /^Syntax highlighting failed\. Check the Prism installation and language\. \S/,
  );
  assert.equal(container.querySelector("code").textContent, "words");
  rerender(h(PrismCodeBlock, { ...props, errorMessage: "La coloration syntaxique a échoué." }));
  assert.equal(screen.getByRole("alert").textContent, "La coloration syntaxique a échoué.");
  assert.equal(errors.length, 1);
  assert.match(errors[0].message, /^Syntax highlighting failed\./);
});
