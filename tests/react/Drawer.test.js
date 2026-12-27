import { test } from "node:test";
import assert from "node:assert/strict";
import { React, h, render, screen, fireEvent, act } from "./setup.js";
const { Drawer } = await import("../../packages/ui-react/src/components/Drawer.js");
const { Dialog } = await import("../../packages/ui-react/src/components/Dialog.js");

test("Drawer exposes a named keyboard scroll region for text-only content", (t) => {
  render(
    h(
      Drawer,
      {
        open: true,
        title: "Reading details",
        titleId: "reading-heading",
        closeLabel: "Close reading details",
        onClose: () => {},
        bodyProps: { className: "reading-content", "aria-describedby": "reading-help" },
      },
      h("p", { id: "reading-help" }, "Use scroll keys to read this text."),
    ),
  );
  const region = screen.getByRole("region", { name: "Reading details" });
  const close = screen.getByRole("button", { name: "Close reading details" });
  assert.equal(region.tabIndex, 0);
  assert.equal(region.getAttribute("aria-labelledby"), "reading-heading");
  assert.equal(region.className, "wm-dialog-body reading-content");
  assert.equal(region.getAttribute("aria-describedby"), "reading-help");
  for (const node of [close, region])
    t.mock.method(node, "getClientRects", () => [{ width: 10, height: 10 }]);
  region.focus();
  fireEvent.keyDown(region, { key: "Tab" });
  assert.equal(document.activeElement, close);
  fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
  assert.equal(document.activeElement, region);
});

test("Drawer delegates controlled dismissal and native props without backdrop dismissal", async (t) => {
  const close = t.mock.fn();
  const view = render(
    h(
      Drawer,
      {
        open: true,
        title: "Review",
        closeLabel: "Finish review",
        onClose: close,
        placement: "start",
        className: "local",
        dir: "rtl",
        titleId: "review-title",
      },
      h("input", { "aria-label": "Note" }),
    ),
  );
  const drawer = screen.getByRole("dialog", { name: "Review" });
  assert.equal(drawer.open, true);
  assert.equal(drawer.className, "wm-dialog wm-drawer local");
  assert.equal(drawer.dataset.placement, "start");
  assert.equal(drawer.dir, "rtl");
  assert.equal(drawer.getAttribute("aria-labelledby"), "review-title");
  assert.equal(drawer.hasAttribute("closeLabel"), false);
  fireEvent.click(drawer);
  assert.equal(close.mock.callCount(), 0);
  fireEvent.click(screen.getByRole("button", { name: "Finish review" }));
  assert.equal(close.mock.callCount(), 1);
  fireEvent(drawer, new Event("cancel", { cancelable: true }));
  assert.equal(close.mock.callCount(), 2);
  view.rerender(
    h(Drawer, { open: false, title: "Review", closeLabel: "Finish review", onClose: close }),
  );
  await act(async () => {});
  assert.equal(drawer.open, false);
  assert.equal(close.mock.callCount(), 2);
});

test("Drawer composes custom close action and Dialog focus wrapping", (t) => {
  const close = t.mock.fn();
  render(
    h(
      Drawer,
      {
        open: true,
        title: "Custom",
        closeLabel: "Dismiss",
        onClose: close,
        closeAction: h("button", { onClick: close }, "Dismiss custom"),
      },
      h("button", null, "Last"),
    ),
  );
  const drawer = screen.getByRole("dialog", { name: "Custom" });
  const first = screen.getByRole("button", { name: "Dismiss custom" });
  const last = screen.getByRole("button", { name: "Last" });
  for (const node of [first, last])
    t.mock.method(node, "getClientRects", () => [{ width: 10, height: 10 }]);
  last.focus();
  fireEvent.keyDown(last, { key: "Tab" });
  assert.equal(document.activeElement, first);
  fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
  assert.equal(document.activeElement, last);
  fireEvent.click(first);
  assert.equal(close.mock.callCount(), 1);
  assert.equal(drawer.dataset.placement, "end");
});

test("Drawer ignores nested Dialog cancel and close requests", async (t) => {
  const close = t.mock.fn();
  const nestedClose = t.mock.fn();
  render(
    h(
      Drawer,
      { open: true, title: "Parent", closeLabel: "Close parent", onClose: close },
      h(Dialog, { open: true, title: "Child", onClose: nestedClose }),
    ),
  );
  const child = screen.getByRole("dialog", { name: "Child" });
  fireEvent(child, new Event("cancel", { cancelable: true }));
  await act(() => child.close());
  assert.equal(nestedClose.mock.callCount(), 2);
  assert.equal(close.mock.callCount(), 0);
  assert.equal(screen.getByRole("dialog", { name: "Parent" }).open, true);
});

test("Drawer restores focus on close/unmount and reopens through StrictMode without page-style mutation", async (t) => {
  const close = t.mock.fn();
  let open = false;
  let mounted = true;
  function Example() {
    return h(
      React.StrictMode,
      null,
      h("button", null, "Opener"),
      mounted && h(Drawer, { open, title: "Strict", closeLabel: "Close strict", onClose: close }),
    );
  }
  document.body.style.overflow = "scroll";
  const view = render(h(Example));
  const opener = screen.getByRole("button", { name: "Opener" });
  opener.focus();
  open = true;
  view.rerender(h(Example));
  await act(async () => {});
  assert.equal(screen.getByRole("button", { name: "Close strict" }), document.activeElement);
  open = false;
  view.rerender(h(Example));
  await act(async () => {});
  assert.equal(document.activeElement, opener);
  open = true;
  view.rerender(h(Example));
  mounted = false;
  view.rerender(h(Example));
  await act(async () => {});
  assert.equal(document.activeElement, opener);
  assert.equal(document.body.style.overflow, "scroll");
  assert.equal(close.mock.callCount(), 0);
  document.body.style.removeProperty("overflow");
});
