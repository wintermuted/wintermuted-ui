import { test } from "node:test";
import assert from "node:assert/strict";
import { React, h, render, screen, userEvent } from "./setup.js";
const { RadioGroup, FieldGroup } = await import("@wintermuted/ui-react");
const options = [
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
  { value: "fax", label: "Fax", disabled: true },
];

test("RadioGroup retains native exclusivity, reset, labels/ref, form values and callbacks", async () => {
  const user = userEvent.setup();
  const ref = React.createRef();
  const values = [];
  const events = [];
  render(
    h(
      "form",
      null,
      h(RadioGroup, {
        ref,
        name: "contact",
        options,
        label: "Contact method",
        defaultValue: "email",
        required: true,
        onValueChange: (value) => values.push(value),
        onChange: (event) => events.push(event.target.value),
      }),
      h("button", { type: "reset" }, "Reset"),
    ),
  );
  assert.equal(ref.current, screen.getByRole("radiogroup", { name: "Contact method" }));
  const email = screen.getByRole("radio", { name: "Email" });
  const sms = screen.getByRole("radio", { name: "SMS" });
  assert.equal(email.checked, true);
  await user.click(sms);
  assert.equal(email.checked, false);
  assert.equal(sms.checked, true);
  assert.equal(new window.FormData(sms.form).get("contact"), "sms");
  assert.deepEqual(values, ["sms"]);
  assert.deepEqual(events, ["sms"]);
  await user.click(screen.getByRole("radio", { name: "Fax" }));
  assert.deepEqual(values, ["sms"]);
  await user.click(screen.getByText("Reset"));
  assert.equal(email.checked, true);
  assert.equal(sms.checked, false);
});

test("RadioGroup integrates group labels/descriptions, controlled values and disabled fieldsets", async () => {
  const user = userEvent.setup();
  const values = [];
  const view = render(
    h(
      FieldGroup,
      { label: "Contact method", labelMode: "group", hint: "Select one", error: "Required" },
      h(RadioGroup, {
        name: "contact",
        options,
        value: "email",
        onValueChange: (value) => values.push(value),
        "aria-describedby": "external",
      }),
    ),
  );
  const group = screen.getByRole("radiogroup", { name: "Contact method" });
  const description = `external ${screen.getByText("Select one").id} ${screen.getByText("Required").id}`;
  assert.equal(group.getAttribute("aria-describedby"), description);
  assert.equal(group.getAttribute("aria-invalid"), "true");
  const sms = screen.getByRole("radio", { name: "SMS" });
  assert.equal(sms.getAttribute("aria-describedby"), description);
  assert.equal(sms.getAttribute("aria-invalid"), "true");
  await user.click(sms);
  assert.deepEqual(values, ["sms"]);
  assert.equal(sms.checked, false);
  view.rerender(
    h(RadioGroup, {
      label: "Contact method",
      name: "contact",
      options,
      value: "sms",
      disabled: true,
      onValueChange: (value) => values.push(value),
    }),
  );
  assert.equal(screen.getByRole("radio", { name: "SMS" }).checked, true);
  assert.equal(screen.getByRole("radio", { name: "SMS" }).hasAttribute("aria-invalid"), false);
  await user.click(screen.getByRole("radio", { name: "Email" }));
  assert.deepEqual(values, ["sms"]);
});

test("RadioGroup preserves option invalid state unless group validation overrides it", () => {
  const view = render(
    h(RadioGroup, {
      label: "Contact method",
      name: "contact",
      options: [{ value: "email", label: "Email", "aria-invalid": "grammar" }],
    }),
  );
  const option = screen.getByRole("radio", { name: "Email" });
  assert.equal(option.getAttribute("aria-invalid"), "grammar");
  view.rerender(
    h(RadioGroup, {
      label: "Contact method",
      name: "contact",
      "aria-invalid": false,
      options: [{ value: "email", label: "Email", "aria-invalid": "grammar" }],
    }),
  );
  assert.equal(screen.getByRole("radiogroup").getAttribute("aria-invalid"), "false");
  assert.equal(option.getAttribute("aria-invalid"), "false");
});

test("RadioGroup rejects ambiguous duplicate option values", () => {
  assert.throws(
    () => render(h(RadioGroup, { name: "contact", options: [options[0], options[0]] })),
    /must be unique/,
  );
});

test("RadioGroup validates missing required selection and preserves option-native attributes and events", async () => {
  const user = userEvent.setup();
  const events = [];
  render(
    h(RadioGroup, {
      label: "Contact method",
      name: "contact",
      required: true,
      options: [
        {
          value: "email",
          label: "Email",
          id: "native-email",
          title: "Send email",
          "aria-describedby": "option-help",
          onChange: (event) => events.push(event.currentTarget.value),
        },
        { value: "sms", label: "SMS" },
      ],
      "aria-describedby": "group-help",
    }),
  );
  const email = screen.getByRole("radio", { name: "Email" });
  assert.equal(email.id, "native-email");
  assert.equal(email.title, "Send email");
  assert.equal(email.getAttribute("aria-describedby"), "group-help option-help");
  assert.equal(email.validity.valueMissing, true);
  await user.click(email);
  assert.equal(email.validity.valueMissing, false);
  assert.deepEqual(events, ["email"]);
});
