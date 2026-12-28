import { test } from "node:test";
import assert from "node:assert/strict";
import { React, h, render, screen, userEvent } from "./setup.js";
const { Checkbox, FieldGroup } = await import("@wintermuted/ui-react");

test("Checkbox preserves native checked/default state, reset, form value, ref and validation", async () => {
  const ref = React.createRef();
  const user = userEvent.setup();
  const changes = [];
  const view = render(
    h(
      "form",
      null,
      h(
        FieldGroup,
        { label: "Accept terms", error: "Acceptance required" },
        h(Checkbox, {
          ref,
          name: "terms",
          value: "yes",
          required: true,
          defaultChecked: true,
          onChange: (event) => changes.push(event.currentTarget.checked),
        }),
      ),
      h("button", { type: "reset" }, "Reset"),
    ),
  );
  const checkbox = screen.getByRole("checkbox", { name: "Accept terms" });
  assert.equal(ref.current, checkbox);
  assert.equal(checkbox.getAttribute("aria-invalid"), "true");
  assert.equal(new window.FormData(checkbox.form).get("terms"), "yes");
  await user.click(screen.getByText("Accept terms", { selector: "label" }));
  assert.equal(checkbox.checked, false);
  assert.deepEqual(changes, [false]);
  assert.equal(checkbox.validity.valueMissing, true);
  await user.click(screen.getByText("Reset"));
  assert.equal(checkbox.checked, true);
  view.rerender(
    h(Checkbox, {
      "aria-label": "Accept terms",
      checked: false,
      disabled: true,
      onChange: () => {},
    }),
  );
  await user.click(screen.getByRole("checkbox"));
  assert.equal(screen.getByRole("checkbox").checked, false);
});
