import React, { createElement as h, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  Tabs,
  ToggleGroup,
  FieldGroup,
  Input,
  Select,
  Menu,
  LanguageSelector,
  Dialog,
  ColorPicker,
  Card,
  CardBody,
  StatCard,
  Checkbox,
  Switch,
  RadioGroup,
  Slider,
  Textarea,
} from "@wintermuted/ui-react";

const items = (prefix) => [
  {
    id: "summary",
    label: `${prefix} summary`,
    content: h(Input, { "aria-label": `${prefix} retained note`, defaultValue: "Keep this note" }),
  },
  { id: "disabled", label: `${prefix} unavailable`, content: "Unavailable", disabled: true },
  { id: "details", label: `${prefix} details`, content: "Details remain in source order." },
  { id: "history", label: `${prefix} history`, content: "History remains in source order." },
];

function DirectionContrast() {
  const [direction, setDirection] = useState("rtl");
  const [group, setGroup] = useState("summary");
  const [language, setLanguage] = useState("en");
  const [color, setColor] = useState("#2a4a8a");
  const [dialog, setDialog] = useState(false);
  return h(
    React.Fragment,
    null,
    h(
      FieldGroup,
      { label: "Demo direction", htmlFor: "demo-direction" },
      h(
        Select,
        {
          id: "demo-direction",
          value: direction,
          onChange: (event) => setDirection(event.target.value),
        },
        h("option", { value: "rtl" }, "Right to left"),
        h("option", { value: "ltr" }, "Left to right"),
      ),
    ),
    h(
      "section",
      { dir: direction, className: "react-doc-section", "data-direction-demo": "" },
      h("h2", { className: "docs-title-heading" }, "Inherited direction"),
      h(
        "p",
        null,
        "Arrow keys follow visual tab order and skip unavailable tabs. Home/End follow source order.",
      ),
      h(Tabs, { label: "Inherited views", items: items("Inherited") }),
      h(
        "div",
        { dir: direction === "rtl" ? "ltr" : "rtl", "data-nested-direction": "" },
        h("h3", null, "Nested opposite direction"),
        h(Tabs, { label: "Nested views", items: items("Nested") }),
      ),
      h(
        "div",
        { className: "react-demo-stack" },
        h(ToggleGroup, {
          label: "Display mode",
          value: group,
          onChange: setGroup,
          options: [
            { value: "summary", label: "Summary" },
            { value: "disabled", label: "Unavailable", disabled: true },
            { value: "details", label: "Details" },
          ],
        }),
        h(ToggleGroup, {
          label: "Palette",
          appearance: "swatches",
          value: color,
          onChange: setColor,
          options: [
            { value: "#2a4a8a", label: "Blue", swatchColor: "#2a4a8a" },
            { value: "#137333", label: "Green", swatchColor: "#137333" },
          ],
        }),
        h(
          "div",
          { className: "wm-btn-group" },
          h(Button, { variant: "secondary" }, "First action"),
          h(Button, { variant: "secondary" }, "Last action"),
        ),
        h(Switch, { label: "Show archived records" }),
        h(FieldGroup, { label: "Accept record terms" }, h(Checkbox, { defaultChecked: true })),
        h(RadioGroup, {
          name: "record-contact",
          label: "Record contact",
          defaultValue: "email",
          options: [
            { value: "email", label: "Email" },
            { value: "disabled", label: "Unavailable", disabled: true },
            { value: "sms", label: "SMS" },
          ],
        }),
        h(
          FieldGroup,
          { label: "Record volume" },
          h(Slider, { defaultValue: 25, min: 0, max: 100, step: 5 }),
        ),
        h(
          FieldGroup,
          { label: "Record notes" },
          h(Textarea, { defaultValue: "Native multiline notes" }),
        ),
        h(
          FieldGroup,
          {
            label: "Record title",
            hint: "Content stays mounted between tabs.",
            error: "Enter a longer title.",
          },
          h(Input, { defaultValue: "A" }),
        ),
        h(
          FieldGroup,
          { label: "Unavailable field" },
          h(Input, { disabled: true, value: "Read only" }),
        ),
        h(
          "div",
          { className: "react-demo-actions" },
          h(Menu, {
            label: "Record actions",
            items: [
              { id: "open", label: "Open record" },
              { id: "disabled", label: "Unavailable action", disabled: true },
              { id: "copy", label: "Copy record" },
            ],
          }),
          h(LanguageSelector, {
            label: "Record language",
            variant: "dropup",
            value: language,
            onChange: setLanguage,
            options: [
              { value: "en", label: "English" },
              { value: "ar", label: "Arabic" },
            ],
          }),
          h(ColorPicker, {
            value: color,
            onChange: setColor,
            onSelect: setColor,
            label: "Record color",
            inputLabel: "Custom record color",
            hexLabel: "Record hex color",
            invalidLabel: "Use six hex digits",
            groups: [
              {
                id: "colors",
                label: "Colors",
                choices: [
                  { value: "#2a4a8a", label: "Blue" },
                  { value: "#137333", label: "Green" },
                ],
              },
            ],
          }),
          h(Button, { onClick: () => setDialog(true) }, "Open contrast dialog"),
        ),
        h(
          "div",
          { className: "wm-sidebar-layout" },
          h(
            "aside",
            { className: "wm-sidebar-layout-aside" },
            h(
              "nav",
              { "aria-label": "Demo sections" },
              h(
                "ul",
                { className: "wm-side-nav" },
                h(
                  "li",
                  null,
                  h(
                    "a",
                    { href: "#direction-contrast-showcase", "aria-current": "page" },
                    "Summary",
                  ),
                ),
                h("li", null, h("a", { href: "./react.html" }, "React contracts")),
              ),
            ),
          ),
          h(
            "div",
            { className: "wm-sidebar-layout-main" },
            h(
              Card,
              { className: "wm-card-accent-info" },
              h(
                CardBody,
                null,
                h("ul", { className: "wm-list" }, h("li", null, "Inline-start list marker")),
              ),
            ),
            h(StatCard, { variant: "compact", label: "Records", value: 12 }),
          ),
        ),
      ),
      h(
        Dialog,
        { title: "Contrast dialog", open: dialog, onClose: () => setDialog(false) },
        h(
          FieldGroup,
          { label: "Dialog note" },
          h(Input, { defaultValue: "Keyboard focus stays inside" }),
        ),
      ),
    ),
  );
}

createRoot(document.getElementById("direction-contrast-showcase")).render(h(DirectionContrast));
