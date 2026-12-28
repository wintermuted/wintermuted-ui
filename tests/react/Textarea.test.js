import { test } from "node:test";
import assert from "node:assert/strict";
import { React, h, render, screen, userEvent } from "./setup.js";
const { Textarea, FieldGroup } = await import("@wintermuted/ui-react");

test("Textarea forwards native attributes/ref, edits, resets and associates validation", async () => {
  const ref = React.createRef();
  const user = userEvent.setup();
  const view = render(
    h(
      "form",
      null,
      h(
        FieldGroup,
        { label: "Notes", hint: "Multiple lines", error: "Too long" },
        h(Textarea, {
          ref,
          name: "notes",
          rows: 4,
          maxLength: 20,
          defaultValue: "A",
          className: "custom",
        }),
      ),
      h("button", { type: "reset" }, "Reset"),
    ),
  );
  const input = screen.getByRole("textbox", { name: "Notes" });
  assert.equal(ref.current, input);
  assert.equal(input.rows, 4);
  assert.equal(input.maxLength, 20);
  assert.ok(input.classList.contains("wm-textarea"));
  assert.ok(input.classList.contains("custom"));
  assert.equal(input.getAttribute("aria-invalid"), "true");
  assert.equal(
    input.getAttribute("aria-describedby"),
    `${screen.getByText("Multiple lines").id} ${screen.getByText("Too long").id}`,
  );
  await user.type(input, "{Enter}B");
  assert.equal(input.value, "A\nB");
  await user.click(screen.getByText("Reset"));
  assert.equal(input.value, "A");
  view.rerender(h(Textarea, { "aria-label": "Notes", value: "Controlled", readOnly: true }));
  assert.equal(screen.getByRole("textbox").value, "Controlled");
});
