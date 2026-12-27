import { test } from "node:test";
import assert from "node:assert/strict";
import { React, h, render, screen } from "./setup.js";
const { Skeleton } = await import("../../packages/ui-react/src/components/Skeleton.js");

test("Skeleton forwards sizing, native metadata and ref without exposing placeholder content", () => {
  const ref = React.createRef();
  const view = render(
    h(Skeleton, {
      ref,
      id: "footprint",
      className: "custom",
      width: "100%",
      height: 48,
      style: { maxWidth: "20rem", width: 1 },
      title: "Decorative",
    }),
  );
  assert.equal(ref.current.tagName, "SPAN");
  assert.equal(ref.current.style.width, "100%");
  assert.equal(ref.current.style.height, "48px");
  assert.equal(ref.current.style.maxWidth, "20rem");
  assert.equal(ref.current.id, "footprint");
  assert.equal(ref.current.title, "Decorative");
  assert.ok(ref.current.classList.contains("custom"));
  assert.equal(ref.current.getAttribute("aria-hidden"), "true");
  assert.equal(ref.current.textContent, "");
  assert.equal(screen.queryByRole("status"), null);
  view.rerender(
    h(Skeleton, { ref, width: "3rem", height: "3rem", shape: "circle", animated: false }),
  );
  assert.ok(ref.current.classList.contains("wm-skeleton-circle"));
  assert.ok(!ref.current.classList.contains("wm-skeleton-animated"));
});

test("Skeleton does not accept interactive children or override its decorative semantics at runtime", () => {
  const { container } = render(
    h(Skeleton, {
      width: 100,
      height: 20,
      role: "status",
      "aria-hidden": false,
      tabIndex: 0,
      children: h("button", {}, "Unexpected"),
    }),
  );
  const placeholder = container.firstChild;
  assert.equal(placeholder.getAttribute("aria-hidden"), "true");
  assert.equal(placeholder.hasAttribute("role"), false);
  assert.equal(placeholder.hasAttribute("tabindex"), false);
  assert.equal(placeholder.childNodes.length, 0);
});
