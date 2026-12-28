import { test } from "node:test";
import assert from "node:assert/strict";
import { React, h, render, screen, userEvent } from "./setup.js";
const { Switch, FieldGroup } = await import("@wintermuted/ui-react");

test("Switch supports native keyboard, form reset, ref and standalone/internal labeling", async () => {
  const user = userEvent.setup();
  const ref = React.createRef();
  render(
    h(
      "form",
      null,
      h(Switch, {
        ref,
        label: "Notifications",
        name: "notify",
        value: "yes",
        defaultChecked: true,
      }),
      h("button", { type: "reset" }, "Reset"),
    ),
  );
  const control = screen.getByRole("switch", { name: "Notifications" });
  assert.equal(ref.current, control);
  assert.equal(control.type, "checkbox");
  assert.equal(screen.getByRole("switch", { name: "Notifications", checked: true }), control);
  assert.equal(
    control.hasAttribute("aria-checked"),
    false,
    "Native state must not be shadowed by stale ARIA",
  );
  assert.equal(new window.FormData(control.form).get("notify"), "yes");
  await user.tab();
  assert.equal(document.activeElement, control);
  await user.keyboard(" ");
  assert.equal(control.checked, false);
  assert.equal(screen.getByRole("switch", { name: "Notifications", checked: false }), control);
  await user.click(screen.getByText("Reset"));
  assert.equal(control.checked, true);
  assert.equal(screen.getByRole("switch", { name: "Notifications", checked: true }), control);
});

test("Switch accepts FieldGroup labeling/error and caller-controlled updates", async () => {
  const user = userEvent.setup();
  const changes = [];
  const view = render(
    h(
      FieldGroup,
      { label: "Enable alerts", hint: "Email alerts", error: "Choose a preference" },
      h(Switch, { checked: false, onChange: (event) => changes.push(event.currentTarget.checked) }),
    ),
  );
  const control = screen.getByRole("switch", { name: "Enable alerts" });
  assert.equal(control.getAttribute("aria-invalid"), "true");
  assert.equal(
    control.getAttribute("aria-describedby"),
    `${screen.getByText("Email alerts").id} ${screen.getByText("Choose a preference").id}`,
  );
  await user.click(screen.getByText("Enable alerts", { selector: "label" }));
  assert.deepEqual(changes, [true]);
  assert.equal(control.checked, false);
  view.rerender(
    h(
      FieldGroup,
      { label: "Enable alerts" },
      h(Switch, { checked: true, disabled: true, onChange: () => {} }),
    ),
  );
  await user.click(control);
  assert.equal(control.checked, true);
});
