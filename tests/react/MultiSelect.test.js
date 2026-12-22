import { test } from "node:test";
import assert from "node:assert/strict";
import { h, render, screen, userEvent } from "./setup.js";
const { MultiSelect } = await import("@wintermuted/ui-react-select");

test("MultiSelect preserves inputId precedence, instance props, formatted options, and single-value callbacks", async () => {
  const user = userEvent.setup();
  const option = { value: 1, label: "North", stop: { id: 1 } };
  let selection;
  render(h(MultiSelect, { id: "fallback", inputId: "control", instanceId: "stable", "aria-label": "Stop",
    isMulti: false, className: "custom", options: [option], formatOptionLabel: value => `Stop: ${value.label}`,
    onChange: value => { selection = value; } }));
  const input = screen.getByRole("combobox", { name: "Stop" });
  assert.equal(input.id, "control");
  assert.ok(input.closest(".wm-search-select").classList.contains("custom"));
  await user.click(input);
  assert.equal(input.getAttribute("aria-controls"), "react-select-stable-listbox");
  await user.click(screen.getByText("Stop: North"));
  assert.equal(selection, option);
});

test("MultiSelect defaults to multi-value selection and merges consumer styles over theme tokens", async t => {
  const user = userEvent.setup();
  const options = [{ value: 1, label: "North" }, { value: 2, label: "South" }];
  const styles = t.mock.fn(base => ({ ...base, minHeight: 70 }));
  const changes = [];
  render(h(MultiSelect, { id: "stops", "aria-label": "Stops", options, defaultValue: [options[0]],
    styles: { control: styles }, onChange: value => changes.push(value) }));
  assert.equal(screen.getByRole("combobox", { name: "Stops" }).id, "stops");
  assert.equal(styles.mock.calls[0].arguments[0].backgroundColor, "var(--wm-color-bg)");
  await user.click(screen.getByRole("combobox", { name: "Stops" }));
  await user.click(screen.getByText("South"));
  assert.deepEqual(changes[0], options);
});

test("MultiSelect passes translated react-select text through instead of its English defaults", async () => {
  const user = userEvent.setup();
  render(h(MultiSelect, { "aria-label": "Paradas", options: [], placeholder: "Elegir…",
    noOptionsMessage: () => "Sin opciones" }));
  assert.ok(screen.getByText("Elegir…"));
  await user.click(screen.getByRole("combobox", { name: "Paradas" }));
  assert.ok(screen.getByText("Sin opciones"));
  assert.equal(screen.queryByText("No options"), null);
  assert.equal(screen.queryByText("Select..."), null);
});
test("MultiSelect styles group headings and menu messages with a theme text token", async t => {
  const user = userEvent.setup();
  const spy = () => t.mock.fn(base => base);
  const styles = { groupHeading: spy(), noOptionsMessage: spy(), loadingMessage: spy() };
  const groups = [{ label: "Northbound", options: [{ value: 1, label: "North" }] }];
  const { rerender } = render(h(MultiSelect, { "aria-label": "Stops", options: groups, styles }));
  const input = screen.getByRole("combobox", { name: "Stops" });
  await user.click(input);
  assert.ok(screen.getByText("Northbound"));
  await user.type(input, "zzz");
  assert.ok(screen.getByText("No options"));
  rerender(h(MultiSelect, { "aria-label": "Stops", options: [], isLoading: true, styles }));
  assert.ok(screen.getByText("Loading..."));
  for (const [part, style] of Object.entries(styles)) {
    assert.ok(style.mock.calls.length, `${part} was rendered`);
    assert.equal(style.mock.calls.at(-1).arguments[0].color, "var(--wm-color-text-muted)", part);
  }
});

test("MultiSelect drops the list box role while its menu shows only a message", async () => {
  const user = userEvent.setup();
  const groups = [{ label: "Northbound", options: [{ value: 1, label: "North" }, { value: 2, label: "Northgate" }] }];
  const { rerender } = render(h(MultiSelect, { "aria-label": "Stops", instanceId: "stops", options: groups }));
  const input = screen.getByRole("combobox", { name: "Stops" });
  await user.click(input);
  const listbox = screen.getByRole("listbox");
  assert.equal(listbox.getAttribute("aria-multiselectable"), "true");
  assert.equal(screen.getAllByRole("option").length, 2);
  await user.type(input, "zzz");
  assert.ok(screen.getByText("No options"));
  assert.equal(screen.queryByRole("listbox"), null);
  const menuList = document.getElementById("react-select-stops-listbox");
  assert.ok(menuList.contains(screen.getByText("No options")));
  assert.equal(menuList.hasAttribute("aria-multiselectable"), false);
  assert.equal(input.getAttribute("aria-controls"), "react-select-stops-listbox");
  rerender(h(MultiSelect, { "aria-label": "Stops", instanceId: "stops", options: [], isLoading: true }));
  assert.ok(screen.getByText("Loading..."));
  assert.equal(screen.queryByRole("listbox"), null);
  await user.clear(input);
  rerender(h(MultiSelect, { "aria-label": "Stops", instanceId: "stops", options: groups }));
  assert.equal(screen.getByRole("listbox").getAttribute("aria-multiselectable"), "true");
});

test("MultiSelect keeps a custom menu list and its own message components", async () => {
  const user = userEvent.setup();
  const { components } = await import("react-select");
  const MenuList = props => h("div", { "data-custom-menu": "" }, h(components.MenuList, props));
  const NoOptionsMessage = props => h(components.NoOptionsMessage, props, "Nothing here");
  render(h(MultiSelect, { "aria-label": "Stops", options: [{ value: 1, label: "North" }],
    components: { MenuList, NoOptionsMessage } }));
  const input = screen.getByRole("combobox", { name: "Stops" });
  await user.click(input);
  assert.ok(screen.getByRole("listbox").closest("[data-custom-menu]"));
  await user.type(input, "zzz");
  assert.ok(screen.getByText("Nothing here").closest("[data-custom-menu]"));
  assert.equal(screen.queryByRole("listbox"), null);
});
