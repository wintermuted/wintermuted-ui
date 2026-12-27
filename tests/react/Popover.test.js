import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { h, React, render, screen, fireEvent, act } from "./setup.js";
const { cleanup } = await import("@testing-library/react");
const { Popover, Button } = await import("@wintermuted/ui-react");

let shown;
let originalMatches;
describe("Popover", () => {
  beforeEach(() => {
    shown = new Set();
    originalMatches = HTMLElement.prototype.matches;
    HTMLElement.prototype.matches = function (selector) {
      if (selector === ":popover-open") return shown.has(this);
      return originalMatches.call(this, selector);
    };
    HTMLElement.prototype.showPopover = function () {
      shown.add(this);
      this.style.display = "block";
    };
    HTMLElement.prototype.hidePopover = function () {
      shown.delete(this);
      this.style.display = "none";
    };
    window.ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    window.requestAnimationFrame = () => 0;
    window.cancelAnimationFrame = () => {};
  });
  afterEach(() => {
    cleanup();
    HTMLElement.prototype.matches = originalMatches;
    delete HTMLElement.prototype.showPopover;
    delete HTMLElement.prototype.hidePopover;
    delete window.ResizeObserver;
    delete window.requestAnimationFrame;
    delete window.cancelAnimationFrame;
  });

  test("Popover retains children, labels its group and composes trigger events, descriptions and refs", async () => {
    const ref = React.createRef();
    const calls = [];
    const view = render(
      h(
        Popover,
        {
          label: "Edit",
          triggerRef: ref,
          triggerProps: { "aria-describedby": "hint", onClick: () => calls.push("click") },
          trigger: (props) => h(Button, props),
          panelProps: { id: "editor" },
          onOpenChange: (open, reason) => calls.push([open, reason]),
        },
        h("input", { "aria-label": "Draft", defaultValue: "Keep" }),
      ),
    );
    const trigger = screen.getByRole("button", { name: "Edit" });
    assert.equal(ref.current, trigger);
    assert.equal(trigger.getAttribute("aria-describedby"), "hint");
    assert.equal(trigger.getAttribute("aria-controls"), "editor");
    assert.equal(trigger.hasAttribute("aria-haspopup"), false);
    fireEvent.click(trigger);
    const panel = screen.getByRole("group", { name: "Edit" });
    assert.equal(panel.getAttribute("popover"), "manual");
    assert.equal(document.activeElement, panel);
    fireEvent.change(screen.getByLabelText("Draft"), { target: { value: "Retained" } });
    fireEvent.keyDown(panel, { key: "Escape" });
    await act(async () => {});
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
    assert.equal(view.container.querySelector("input").value, "Retained");
    assert.deepEqual(calls, ["click", [true, "trigger"], [false, "escape"]]);
  });

  test("Popover controlled close is a request and cancelled clicks do not toggle", () => {
    const changes = [];
    const view = render(
      h(
        Popover,
        { label: "Controlled", open: true, onOpenChange: (...args) => changes.push(args) },
        "Content",
      ),
    );
    const panel = screen.getByRole("group");
    fireEvent.keyDown(panel, { key: "Escape" });
    assert.equal(shown.has(panel), true);
    assert.deepEqual(changes, [[false, "escape"]]);
    view.rerender(
      h(
        Popover,
        {
          label: "Controlled",
          open: false,
          onOpenChange() {},
          triggerProps: { onClick: (event) => event.preventDefault() },
        },
        "Content",
      ),
    );
    fireEvent.click(screen.getByRole("button"));
    assert.equal(shown.has(panel), false);
  });

  test("Popover defers resize writes, coalesces notifications and cancels pending work on close", (t) => {
    let notify;
    let frame;
    const schedule = t.mock.method(window, "requestAnimationFrame", (callback) => {
      frame = callback;
      return 42;
    });
    const cancel = t.mock.method(window, "cancelAnimationFrame");
    t.mock.method(
      window,
      "ResizeObserver",
      class {
        constructor(callback) {
          notify = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    render(h(Popover, { label: "Resize" }, "Content"));
    fireEvent.click(screen.getByRole("button", { name: "Resize" }));
    const panel = screen.getByRole("group", { name: "Resize" });
    const measure = t.mock.method(panel, "getBoundingClientRect");
    notify();
    notify();
    assert.equal(
      measure.mock.callCount(),
      0,
      "Resize delivery must not write size constraints synchronously",
    );
    assert.equal(schedule.mock.callCount(), 1);
    frame();
    assert.ok(measure.mock.callCount() > 0, "Next frame recomputes placement");
    notify();
    assert.equal(schedule.mock.callCount(), 2);
    fireEvent.keyDown(panel, { key: "Escape" });
    assert.deepEqual(cancel.mock.calls[0].arguments, [42]);
  });

  test("Popover respects child Escape and closes only the nested topmost panel", async () => {
    render(
      h(
        Popover,
        { label: "Outer" },
        h(
          Popover,
          { label: "Inner" },
          h("input", {
            "aria-label": "Child",
            onKeyDown: (event) => {
              if (event.key === "Escape") event.preventDefault();
            },
          }),
        ),
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Outer" }));
    fireEvent.click(screen.getByRole("button", { name: "Inner" }));
    const inner = screen.getByRole("group", { name: "Inner" });
    fireEvent.keyDown(screen.getByLabelText("Child"), { key: "Escape" });
    assert.equal(shown.size, 2);
    fireEvent.keyDown(inner, { key: "Escape" });
    await act(async () => {});
    assert.equal(shown.size, 1);
    assert.equal(
      screen.getByRole("button", { name: "Outer" }).getAttribute("aria-expanded"),
      "true",
    );
  });

  test("Popover dismisses on outside pointer and focus without trapping Tab", () => {
    const changes = [];
    render(
      h(
        "div",
        null,
        h(Popover, { label: "Edit", onOpenChange: (...args) => changes.push(args) }, "Content"),
        h("button", null, "Outside"),
      ),
    );
    const trigger = screen.getByRole("button", { name: "Edit" });
    fireEvent.click(trigger);
    const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    screen.getByRole("group").dispatchEvent(tab);
    assert.equal(tab.defaultPrevented, false);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
    fireEvent.click(trigger);
    act(() => screen.getByRole("button", { name: "Outside" }).focus());
    assert.equal(document.activeElement.textContent, "Outside");
    assert.deepEqual(changes, [
      [true, "trigger"],
      [false, "outside"],
      [true, "trigger"],
      [false, "focus-out"],
    ]);
  });

  test("Popover fails explicitly for missing native APIs or invalid contracts", () => {
    const log = console.error;
    console.error = () => {};
    try {
      assert.throws(
        () => render(h(Popover, { label: "Bad", open: true }, "Content")),
        /requires onOpenChange/,
      );
      assert.throws(
        () =>
          render(
            h(
              Popover,
              { label: "Mixed", open: true, defaultOpen: true, onOpenChange() {} },
              "Content",
            ),
          ),
        /one state mode/,
      );
      assert.throws(
        () =>
          render(
            h(
              Popover,
              {
                label: "Wrong focus",
                defaultOpen: true,
                initialFocusRef: { current: document.body },
              },
              "Content",
            ),
          ),
        /panel descendant/,
      );
      delete HTMLElement.prototype.showPopover;
      assert.throws(
        () => render(h(Popover, { label: "Unsupported", defaultOpen: true }, "Content")),
        /requires native Popover API/,
      );
    } finally {
      console.error = log;
    }
  });
});
