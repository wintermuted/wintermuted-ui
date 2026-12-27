import React, { createElement as h, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import {
  Accordion,
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  CardBody,
  CardTitle,
  CardText,
  CardFooter,
  CodePreview,
  Dialog,
  FieldGroup,
  Input,
  Select,
  ListGroup,
  ListItem,
  Menu,
  Nav,
  ProgressBar,
  Spinner,
  Table,
  Tabs,
  ThemeProvider,
  Tooltip,
  ToggleGroup,
  FacetFilter,
  SortableTableHeader,
  StatCard,
  RankedBarList,
  Toast,
  ColorPicker,
  NumberStepper,
  LanguageSelector,
  PageHeader,
  Breadcrumbs,
  PreviewImage,
  FilterPanel,
  ActionDisclosure,
  LoadStatus,
  RefreshAction,
  Textarea,
  Checkbox,
  RadioGroup,
  Switch,
  Slider,
} from "@wintermuted/ui-react";
import { MultiSelect } from "@wintermuted/ui-react-select";
import { initTheme } from "@wintermuted/ui-react/theme";
import { FooterAppearance, ThemePreference } from "./reference/ThemeExample.tsx";

const storageKey = document.querySelector(".docs-topbar-global").dataset.siteThemeKey;
const themeExample = document.querySelector('[data-reference-example="ThemeExample"]');
themeExample?.replaceChildren();
initTheme({ storageKey });
const section = (title, ...children) =>
  h("section", { className: "react-doc-section" }, h("h2", null, title), ...children);

function PreviewExample() {
  const [clicks, setClicks] = useState(0);
  return section(
    "Preview and source",
    h(
      CodePreview,
      {
        "data-react-code-preview": true,
        code: h(
          "div",
          { className: "code-sample", "data-lang": "html" },
          h(
            "pre",
            {
              className: "code-block",
              tabIndex: 0,
              role: "region",
              "aria-label": "Live button source",
            },
            h(
              "code",
              null,
              `<button class="wm-btn wm-btn-primary" type="button">Preview clicks: ${clicks}</button>`,
            ),
          ),
        ),
      },
      h(Button, { onClick: () => setClicks((value) => value + 1) }, `Preview clicks: ${clicks}`),
    ),
  );
}

function FormToolkit() {
  const [volume, setVolume] = useState(25);
  const [saved, setSaved] = useState("");
  return h(
    "section",
    { className: "react-doc-section", id: "form-toolkit" },
    h("h2", null, "Form toolkit"),
    h(
      "p",
      null,
      "Native fields keep keyboard behavior, form values and reset. Your application owns validation and controlled state.",
    ),
    h(
      "form",
      {
        onSubmit: (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setSaved(`Saved ${data.get("contact")} preferences at ${data.get("volume")}% volume.`);
        },
        onReset: () => {
          setVolume(25);
          setSaved("");
        },
      },
      h(
        "div",
        { className: "react-demo-fields" },
        h(
          FieldGroup,
          { label: "Project notes", hint: "Add context for your team." },
          h(Textarea, { name: "notes", rows: 4, defaultValue: "A short project note." }),
        ),
        h(
          FieldGroup,
          { label: "Accept terms", hint: "Required before saving." },
          h(Checkbox, { name: "terms", value: "accepted", required: true }),
        ),
        h(
          FieldGroup,
          { label: "Contact method", labelMode: "group", hint: "Choose one available method." },
          h(RadioGroup, {
            name: "contact",
            defaultValue: "email",
            options: [
              { value: "email", label: "Email" },
              { value: "fax", label: "Fax", disabled: true },
              { value: "sms", label: "SMS" },
            ],
          }),
        ),
        h(
          FieldGroup,
          {
            label: "Email notifications",
            hint: "This preference is independent of contact method.",
          },
          h(Switch, { name: "notify", defaultChecked: true }),
        ),
        h(
          FieldGroup,
          { label: "Volume", hint: `Current volume: ${volume}%` },
          h(Slider, {
            name: "volume",
            min: 0,
            max: 100,
            step: 5,
            defaultValue: 25,
            onChange: (event) => setVolume(event.currentTarget.valueAsNumber),
          }),
        ),
        h(
          FieldGroup,
          { label: "Disabled notifications" },
          h(Switch, { disabled: true, defaultChecked: true }),
        ),
      ),
      h(
        "div",
        { className: "react-demo-actions" },
        h(Button, { type: "submit" }, "Save preferences"),
        h(Button, { type: "reset", variant: "secondary" }, "Reset preferences"),
      ),
      h("p", { role: "status" }, saved),
    ),
    h(
      FieldGroup,
      {
        label: "Required contact method",
        labelMode: "group",
        hint: "Select Email or SMS.",
        error: "A contact method is required.",
      },
      h(RadioGroup, {
        name: "required-contact",
        required: true,
        options: [
          { value: "email", label: "Email" },
          { value: "sms", label: "SMS" },
        ],
      }),
    ),
  );
}

function DocumentPrimitives() {
  const [cover, setCover] = useState(null);
  return section(
    "Document navigation and filtering",
    h(Breadcrumbs, {
      label: "Document trail",
      items: [
        { id: "guide", label: "Installation guide", href: "./installation.html" },
        { id: "documents", label: "Documents" },
      ],
    }),
    h(PageHeader, {
      headingLevel: 3,
      title: "Documents",
      description: "Shared reference materials.",
      action: h(
        React.Fragment,
        null,
        h(
          Button,
          {
            variant: "secondary",
            onClick: () => setCover(new URL("./logo.png", window.location.href).href),
          },
          "Load cover",
        ),
        h(
          Button,
          {
            variant: "ghost",
            onClick: () =>
              setCover(new URL("./missing-document-cover.png", window.location.href).href),
          },
          "Use unavailable cover",
        ),
      ),
    }),
    h(
      FilterPanel,
      {
        labels: {
          toggle: "Refine documents",
          panel: "Document filters",
          title: "Refine documents",
          dismiss: "Dismiss document filters",
          close: "Close document filters",
        },
        search: h(Input, { "aria-label": "Find documents", placeholder: "Find documents" }),
        summary: "Showing all documents",
      },
      h(FieldGroup, { label: "Document owner" }, h(Input, { defaultValue: "Ada" })),
      h(
        FieldGroup,
        { label: "Document type" },
        h(
          Select,
          { defaultValue: "all" },
          h("option", { value: "all" }, "All types"),
          h("option", { value: "notes" }, "Notes"),
        ),
      ),
    ),
    h(
      "div",
      { className: "react-demo-fields" },
      h(PreviewImage, {
        src: cover,
        alt: "Document cover",
        fallbackLabel: "Cover unavailable",
        fallback: "No cover available",
        loading: "eager",
      }),
      h(
        "div",
        null,
        h(
          Alert,
          { tone: "neutral", className: "wm-empty-state" },
          h("p", null, "Reading documents"),
        ),
        h(
          Alert,
          { tone: "danger", role: "alert" },
          h("h2", null, "Connection lost"),
          h("p", null, "Cannot read documents."),
          h(Button, { variant: "secondary" }, "Retry documents"),
        ),
      ),
    ),
  );
}

function ResourceControls() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [warning, setWarning] = useState(false);
  const [editing, setEditing] = useState(false);
  const startUpdate = () => setLoading(true);
  return section(
    "Loading and action disclosures",
    h(
      "p",
      null,
      "These examples simulate state without fetching. Start an update, then complete it; the application owns request policy and retained data.",
    ),
    h(
      "div",
      { className: "react-demo-actions" },
      h(RefreshAction, {
        loading,
        error,
        onRefresh: startUpdate,
        variant: "secondary",
        labels: { idle: "Update records", loading: "Updating records", retry: "Retry update" },
      }),
      loading &&
        h(
          Button,
          {
            variant: "ghost",
            onClick: () => {
              setLoading(false);
              setError(false);
            },
          },
          "Complete update",
        ),
      h(
        Button,
        { variant: "ghost", onClick: () => setError(!error) },
        error ? "Clear error" : "Show error",
      ),
      h(
        Button,
        { variant: "ghost", onClick: () => setWarning(!warning) },
        warning ? "Clear warning" : "Show warning",
      ),
    ),
    h(
      ActionDisclosure,
      {
        title: "Record options",
        headingLevel: 3,
        headingId: "record-options-title",
        onCollapse: () => setEditing(false),
        action: { label: "Edit record options", icon: "+", onClick: () => setEditing(true) },
      },
      h(
        "div",
        { className: "react-demo-stack" },
        h(
          "p",
          null,
          editing
            ? "Editing options. Collapsing ends editing without discarding the field."
            : "The field remains mounted while collapsed.",
        ),
        h(FieldGroup, { label: "Record name" }, h(Input, { defaultValue: "Quarterly report" })),
        h(LoadStatus, {
          issues: error ? [{ message: "Records could not be loaded.", retry: startUpdate }] : [],
          warnings: warning ? ["Some records are incomplete."] : [],
          loading,
          labels: { retry: "Retry records", loading: "Loading records" },
        }),
      ),
    ),
    h(
      "p",
      null,
      "Optional help can reuse Tooltip; the application chooses placement and supplies the same announced message.",
    ),
    h(LoadStatus, {
      issues: [],
      warnings: ["Archived records are excluded."],
      labels: { retry: "Retry archived records", loading: "Loading archived records" },
      renderHelp: ({ message }) =>
        h(
          Tooltip,
          { text: message },
          h(Button, { variant: "ghost", "aria-label": "About excluded records" }, "?"),
        ),
    }),
    h(
      "p",
      null,
      "formatMessage composes the error and warning messages into one, such as a sentence from your translation catalog, instead of joining them with spaces.",
    ),
    h(LoadStatus, {
      issues: [],
      warnings: ["Archived records are excluded.", "Draft records are excluded."],
      labels: { retry: "Retry record totals", loading: "Loading record totals" },
      formatMessage: (_errors, warnings) =>
        `${warnings.length} kinds of records are excluded from these totals.`,
    }),
  );
}

function ReusableControls() {
  const [view, setView] = useState("orders");
  const [palette, setPalette] = useState("blue");
  const [departments, setDepartments] = useState(["all"]);
  const [quantity, setQuantity] = useState(0.5);
  const [color, setColor] = useState("#2a4a8a");
  const [draft, setDraft] = useState(color);
  const [language, setLanguage] = useState("ja");
  const [notice, setNotice] = useState(false);
  const [column, setColumn] = useState("amount");
  const [direction, setDirection] = useState("asc");
  const languages = [
    { value: "ja", label: "Japanese" },
    { value: "sv", label: "Swedish", disabled: true },
    { value: "de", label: "German" },
  ];
  return section(
    "Reusable controls and metrics",
    h(
      "p",
      null,
      "Supply values, labels and callbacks. Your application owns filtering, formatting, locale changes and notification timing.",
    ),
    h(
      "div",
      { className: "react-demo-actions" },
      h(ToggleGroup, {
        label: "Documents",
        value: view,
        onChange: setView,
        appearance: "outline",
        options: [
          { value: "orders", label: "Orders" },
          { value: "returns", label: "Returns" },
          { value: "archive", label: "Archive", disabled: true },
        ],
      }),
      h(ToggleGroup, {
        label: "Ink palette",
        value: palette,
        onChange: setPalette,
        appearance: "swatches",
        options: [
          { value: "blue", label: "Blue ink", swatchColor: "#2a4a8a" },
          { value: "green", label: "Green ink", swatchColor: "#137333" },
        ],
      }),
      h(NumberStepper, {
        label: "Quantity",
        value: quantity,
        min: 0,
        max: 1,
        step: 0.1,
        onChange: setQuantity,
        decreaseLabel: "Decrease quantity",
        increaseLabel: "Increase quantity",
        valueLabel: "Current quantity",
        decreaseIcon: "-",
        increaseIcon: "+",
      }),
      h(ColorPicker, {
        label: "Ink",
        inputLabel: "Pick ink",
        hexLabel: "Ink hex",
        invalidLabel: "Use six hexadecimal digits",
        value: color,
        draftValue: draft,
        onDraftChange: setDraft,
        onChange: setColor,
        onSelect: (value) => setColor(value),
        onCommit: () => setNotice(true),
        groups: [
          {
            id: "brand",
            label: "Brand",
            choices: [
              { value: "#2a4a8a", label: "Blue ink" },
              { value: "#137333", label: "Green ink" },
            ],
          },
        ],
      }),
      h(LanguageSelector, {
        options: languages,
        value: language,
        onChange: setLanguage,
        label: "Native locale",
      }),
      h(LanguageSelector, {
        options: languages,
        value: language,
        onChange: setLanguage,
        label: "Popup locale",
        variant: "dropup",
      }),
    ),
    h(
      "div",
      { className: "react-demo-fields" },
      h(FacetFilter, {
        label: "Departments",
        selected: departments,
        onChange: setDepartments,
        available: true,
        emptyLabel: "No departments",
        moreLabel: "More departments",
        fewerLabel: "Fewer departments",
        reset: {
          label: "Any department",
          count: 4,
          selected: departments.length === 0,
          onSelect: () => setDepartments([]),
        },
        options: [
          { value: "all", label: "All Services", count: 0, disabled: !departments.includes("all") },
          { value: "support", label: "Support", count: 4 },
          { value: "closed", label: "Closed", count: 0, hidden: true, disabled: true },
        ],
      }),
      h(
        StatCard,
        { label: "Quarterly orders", value: 0, variant: "compact", tone: "success" },
        h(RankedBarList, {
          label: "Department ranking",
          maximum: 100,
          minimumWidthPercent: 6,
          empty: "No departments",
          items: [
            { id: "shipping", label: "Shipping", value: 50, valueLabel: "50 orders", color },
            { id: "returns", label: "Returns", value: 1, valueLabel: "1 order" },
          ],
        }),
      ),
    ),
    h(
      Table,
      { responsive: true, "aria-label": "Sortable invoices" },
      h(
        "caption",
        null,
        `Sort requested: ${column}, ${direction}. Applications supply the sorted rows.`,
      ),
      h(
        "thead",
        null,
        h(
          "tr",
          null,
          ...[
            ["vendor", "Vendor"],
            ["amount", "Amount"],
          ].map(([key, label]) =>
            h(SortableTableHeader, {
              key,
              column: key,
              label,
              active: column === key,
              direction,
              onSort: setColumn,
              onDirection: (key) => {
                setColumn(key);
                setDirection(direction === "asc" ? "desc" : "asc");
              },
              directionLabel: `Reverse ${label.toLowerCase()}`,
              directionIcon: direction === "asc" ? "^" : "v",
            }),
          ),
        ),
      ),
      h("tbody", null, h("tr", null, h("td", null, "Shipping"), h("td", null, "50"))),
    ),
    h(Button, { variant: "secondary", onClick: () => setNotice(true) }, "Show notice"),
    h(Toast, {
      open: notice,
      message: "Preferences saved",
      dismissLabel: "Dismiss notice",
      onDismiss: () => setNotice(false),
      action: h("a", { href: "#react-showcase", onClick: () => setNotice(false) }, "View controls"),
    }),
  );
}

function Showcase() {
  useEffect(() => {
    document.dispatchEvent(new Event("wm-showcase-content"));
  }, []);
  const [dialog, setDialog] = useState(false);
  const [nestedDialog, setNestedDialog] = useState(false);
  const [message, setMessage] = useState("Choose an action to see feedback.");
  const [stops, setStops] = useState([]);
  return h(
    ThemeProvider,
    { storageKey },
    h(FooterAppearance),
    themeExample && createPortal(h(ThemePreference), themeExample),
    section(
      "Appearance",
      h(
        "p",
        null,
        "Use the global footer's Appearance control to choose Auto, Light or Dark across showcase pages.",
      ),
    ),
    h(DocumentPrimitives),
    h(ResourceControls),
    h(FormToolkit),
    h(ReusableControls),
    section(
      "Actions and feedback",
      h(
        "div",
        { className: "react-demo-actions" },
        h(Button, { onClick: () => setMessage("Arrivals refreshed.") }, "Refresh arrivals"),
        h(Button, { variant: "secondary", disabled: true }, "Unavailable"),
        h(
          Tooltip,
          { text: "Opens a keyboard-accessible modal dialog" },
          h(Button, { variant: "ghost", onClick: () => setDialog(true) }, "Open dialog"),
        ),
        h(Menu, {
          label: "More actions",
          items: [
            {
              id: "refresh",
              label: "Refresh",
              onSelect: () => setMessage("Arrivals refreshed from menu."),
            },
            { id: "disabled", label: "Export unavailable", disabled: true },
            { id: "docs", label: "Read installation guide", href: "./installation.html" },
          ],
        }),
      ),
      h(Alert, null, message),
      h(
        "div",
        { className: "react-demo-actions" },
        h(Badge, { tone: "success" }, "Live"),
        h(Badge, { tone: "warning" }, "Delayed"),
        h(Badge, { tone: "danger" }, "Cancelled"),
        h(Spinner, { label: "Fetching arrivals" }),
      ),
      h(ProgressBar, { value: 65, label: "Refresh progress" }),
    ),
    h(
      "section",
      { className: "react-doc-section", id: "searchable-selection" },
      h("h2", null, "Fields"),
      h(
        "div",
        { className: "react-demo-fields" },
        h(
          FieldGroup,
          { label: "Stop name", hint: "Enter part of a stop name." },
          h(Input, { placeholder: "e.g. Main Street" }),
        ),
        h(
          FieldGroup,
          { label: "Direction" },
          h(
            Select,
            null,
            h("option", null, "All directions"),
            h("option", null, "Northbound"),
            h("option", null, "Southbound"),
          ),
        ),
        h(
          FieldGroup,
          {
            label: "Stop number",
            hint: "Find the number on the stop sign.",
            error: "Enter a numeric stop number.",
          },
          h(Input, { defaultValue: "ABC" }),
        ),
        h(
          FieldGroup,
          { label: "Search stops", hint: "Select one or more stops." },
          h(MultiSelect, {
            options: [
              { value: 1, label: "North at Main" },
              { value: 2, label: "South at Main" },
            ],
            value: stops,
            onChange: setStops,
          }),
        ),
      ),
    ),
    section(
      "Surfaces and lists",
      h(
        Card,
        null,
        h(CardHeader, null, h(CardTitle, null, "Selected stops"), h(Badge, null, stops.length)),
        h(
          CardBody,
          null,
          h(CardText, null, "Keep content semantic and compose only the slots you need."),
        ),
        h(ListGroup, null, h(ListItem, null, "North at Main"), h(ListItem, null, "South at Main")),
        h(
          CardFooter,
          null,
          h(
            Button,
            { size: "sm", variant: "secondary", onClick: () => setDialog(true) },
            "View details",
          ),
        ),
      ),
    ),
    h(PreviewExample),
    section(
      "Navigation and disclosure",
      h(
        Nav,
        { "aria-label": "Example links" },
        h("a", { href: "./react.html", "aria-current": "page" }, "React"),
        h("a", { href: "./components.html" }, "CSS components"),
      ),
      h(Tabs, {
        label: "Example views",
        items: [
          {
            id: "arrivals",
            label: "Arrivals",
            content: "Arrival information stays mounted when switching views.",
          },
          { id: "unavailable", label: "Unavailable", disabled: true, content: "Unavailable" },
          { id: "routes", label: "Routes", content: "Route information." },
        ],
      }),
      h(
        Accordion,
        { title: "Keyboard instructions" },
        "Use Enter or Space to toggle this disclosure.",
      ),
    ),
    section(
      "Tables",
      h(
        Table,
        { responsive: true, "aria-label": "Example arrivals" },
        h("caption", null, "Example arrivals"),
        h(
          "thead",
          null,
          h(
            "tr",
            null,
            h("th", { scope: "col" }, "Route"),
            h("th", { scope: "col" }, "Destination"),
            h("th", { scope: "col" }, "Due"),
          ),
        ),
        h(
          "tbody",
          null,
          h("tr", null, h("td", null, "12"), h("td", null, "City center"), h("td", null, "3 min")),
        ),
      ),
    ),
    h(
      Dialog,
      { open: dialog, onClose: () => setDialog(false), title: "Stop details" },
      h(
        "div",
        { className: "react-demo-stack" },
        h("p", null, "Focus stays inside this dialog. Escape returns to the opener."),
        h(FieldGroup, { label: "Stop notes" }, h(Input)),
        h(Button, { onClick: () => setNestedDialog(true) }, "Open note details"),
        h(
          Dialog,
          { open: nestedDialog, onClose: () => setNestedDialog(false), title: "Note details" },
          h(
            "p",
            null,
            "Escape closes only these note details and returns focus to the button inside Stop details.",
          ),
        ),
        h(Button, { onClick: () => setDialog(false) }, "Done"),
      ),
    ),
  );
}

createRoot(document.getElementById("react-showcase")).render(
  h(React.StrictMode, null, h(Showcase)),
);
