import { test } from "node:test";
import assert from "node:assert/strict";
import { React, h, render, screen, fireEvent, act } from "./setup.js";
const { Slider, FieldGroup } = await import("@wintermuted/ui-react");

test("Slider forwards native bounds/ref and synchronizes filled track on input, rerender and reset", async () => {
  const ref = React.createRef();
  const inputs = [];
  const view = render(
    h(
      "form",
      null,
      h(
        FieldGroup,
        { label: "Volume", hint: "0 to 10", error: "Choose a volume" },
        h(Slider, {
          ref,
          name: "volume",
          min: 0,
          max: 10,
          step: 0.5,
          defaultValue: 2,
          onInput: (event) => inputs.push(event.currentTarget.value),
        }),
      ),
    ),
  );
  const slider = screen.getByRole("slider", { name: "Volume" });
  assert.equal(ref.current, slider);
  assert.equal(slider.step, "0.5");
  assert.equal(slider.style.getPropertyValue("--wm-slider-progress"), "20%");
  assert.equal(slider.getAttribute("aria-invalid"), "true");
  fireEvent.input(slider, { target: { value: "7.5" } });
  assert.deepEqual(inputs, ["7.5"]);
  assert.equal(slider.style.getPropertyValue("--wm-slider-progress"), "75%");
  assert.equal(new window.FormData(slider.form).get("volume"), "7.5");
  await act(async () => {
    slider.form.reset();
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
  assert.equal(slider.value, "2");
  assert.equal(slider.style.getPropertyValue("--wm-slider-progress"), "20%");
  view.rerender(
    h(Slider, { "aria-label": "Volume", value: 3, min: 2, max: 4, onChange: () => {} }),
  );
  assert.equal(screen.getByRole("slider").style.getPropertyValue("--wm-slider-progress"), "50%");
});

test("Slider uses native midpoint/default bounds and respects cancelled reset", async () => {
  const view = render(
    h(
      "form",
      { onReset: (event) => event.preventDefault() },
      h(Slider, { "aria-label": "Volume" }),
    ),
  );
  const slider = screen.getByRole("slider");
  assert.equal(slider.value, "50");
  assert.equal(slider.style.getPropertyValue("--wm-slider-progress"), "50%");
  fireEvent.input(slider, { target: { value: "80" } });
  await act(async () => {
    slider.form.reset();
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
  assert.equal(slider.value, "80");
  assert.equal(slider.style.getPropertyValue("--wm-slider-progress"), "80%");
  view.rerender(h(Slider, { "aria-label": "Volume", min: 5, max: 5, value: 5, readOnly: true }));
  assert.equal(screen.getByRole("slider").style.getPropertyValue("--wm-slider-progress"), "0%");
});

test("Slider does not advance its filled track when the caller retains a controlled value", () => {
  const values = [];
  render(
    h(Slider, {
      "aria-label": "Volume",
      value: 25,
      onChange: (event) => values.push(event.currentTarget.value),
    }),
  );
  const slider = screen.getByRole("slider");
  fireEvent.input(slider, { target: { value: "75" } });
  assert.deepEqual(values, ["75"]);
  assert.equal(slider.value, "25");
  assert.equal(slider.style.getPropertyValue("--wm-slider-progress"), "25%");
});
