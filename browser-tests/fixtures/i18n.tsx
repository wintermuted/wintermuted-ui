import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ActionDisclosure,
  Breadcrumbs,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  ColorPicker,
  Dialog,
  FacetFilter,
  LanguageSelector,
  Menu,
  NumberStepper,
  Pagination,
  RankedBarList,
  Spinner,
  Table,
  ThemeProvider,
  ThemeSelect,
  Toast,
  ToggleGroup,
} from "@wintermuted/ui-react";
import "@wintermuted/ui-theme/index.css";
import {
  installPseudoFormats,
  pseudoLocalize,
  PSEUDO_LOCALES,
  type PseudoLocale,
} from "../helpers/pseudo-locale.ts";

// The library has no message catalog, so the wintermuted i18n standard's generator pseudo-localizes
// the fixture's literal text: `?lng=en-XA` is accented, bracketed and about 40% longer, and
// `?lng=en-Arab` is accented, bracketed and writes each word right to left. `?dir=rtl` combines long
// text with right to left. The components format numbers for `<html lang>`, so the pseudo-locales need
// their own formats, or the page check can't tell `1’234.5` for the locale (`1 234.5` in `en-Arab`,
// grouped with a narrow no-break space) from a hard-coded `1,234.5`.
installPseudoFormats();
const params = new URLSearchParams(location.search);
const lng = params.get("lng") ?? "en";
document.documentElement.lang = lng;
document.documentElement.dir = params.get("dir") ?? (lng === PSEUDO_LOCALES.rtl ? "rtl" : "ltr");
const pseudo = Object.values<string>(PSEUDO_LOCALES).includes(lng)
  ? (lng as PseudoLocale)
  : undefined;
const t = (text: string, values: Record<string, string> = {}) =>
  (pseudo ? pseudoLocalize(text, pseudo) : text).replace(
    /\{\{(\w+)\}\}/g,
    (_match, name: string) => values[name],
  );
// Like i18next's <Trans> with each value in <bdi translate="no">, so a value keeps the order it has on its
// own in a right-to-left message. `?bare` puts the values in a <span translate="no">, which doesn't isolate
// them, so the test can show the page check's order check fails them in en-Arab (#289).
const trans = (text: string, values: Record<string, string>) =>
  (pseudo ? pseudoLocalize(text, pseudo) : text)
    .split(/(\u{E007B}?\{\{\w+\}\}\u{E007D}?)/u)
    .map((part, index) => {
      const name = /\{\{(\w+)\}\}/.exec(part)?.[1];
      if (!name) return part;
      const value = part.replace(`{{${name}}}`, values[name]);
      return params.has("bare") ? (
        <span key={index} translate="no">
          {value}
        </span>
      ) : (
        <bdi key={index} translate="no">
          {value}
        </bdi>
      );
    });
const visits = (count: number) =>
  trans("{{count}} visits", { count: new Intl.NumberFormat(lng).format(count) });
document.title = t("Internationalization regression");

function Example() {
  const [dialog, setDialog] = useState(false);
  const [page, setPage] = useState(5);
  const [count, setCount] = useState(1234.5);
  const [language, setLanguage] = useState("es");
  const [facets, setFacets] = useState<string[]>([]);
  const [color, setColor] = useState("#f97316");
  return (
    <div style={{ display: "grid", gap: "1rem", padding: "1rem" }}>
      <header className="wm-docs-topbar">
        <div className="wm-docs-topbar-inner">
          <a className="wm-docs-topbar-brand" href="#home">
            <h1>{t("Workspace")}</h1>
          </a>
          <nav className="wm-docs-topbar-nav" aria-label={t("Sections")}>
            <a className="wm-docs-topbar-link is-active" href="#overview" aria-current="page">
              {t("Overview")}
            </a>
            <a className="wm-docs-topbar-link" href="#reports">
              {t("Reports")}
            </a>
          </nav>
          <div className="wm-docs-topbar-actions">
            <select className="wm-docs-topbar-version" aria-label={t("Version")}>
              <option>{t("Latest")}</option>
            </select>
            <button type="button" className="wm-docs-topbar-toggle">
              {t("Theme")}
            </button>
          </div>
        </div>
      </header>
      <Breadcrumbs
        label={t("Breadcrumbs")}
        items={[
          { id: "home", label: t("Home"), href: "#home" },
          { id: "settings", label: t("Workspace settings"), href: "#settings" },
          { id: "current", label: t("Notification preferences") },
        ]}
      />
      <ActionDisclosure
        title={t("Advanced notification settings")}
        action={{ label: t("Reset to defaults"), onClick: () => {} }}
      >
        <p>{t("These settings apply to every project in the workspace.")}</p>
      </ActionDisclosure>
      <Menu
        label={t("More actions")}
        menuLabel={t("Workspace actions")}
        items={[
          { id: "rename", label: t("Rename workspace") },
          { id: "archive", label: t("Archive workspace") },
        ]}
      />
      <Pagination
        currentPage={page}
        totalPages={12}
        onPageChange={setPage}
        label={t("Search results pages")}
        previousLabel={t("Previous page")}
        nextLabel={t("Next page")}
        pageLabel={(value, current) =>
          t(current ? "Page {{page}}, current page" : "Page {{page}}", {
            page: new Intl.NumberFormat(lng, { useGrouping: false }).format(value),
          })
        }
      />
      <NumberStepper
        value={count}
        min={0}
        max={5000}
        step={0.5}
        onChange={setCount}
        label={t("Seats")}
        decreaseLabel={t("Remove a seat")}
        increaseLabel={t("Add a seat")}
        valueLabel={t("Seats in plan")}
        decreaseIcon="−"
        increaseIcon="+"
      />
      <LanguageSelector
        variant="dropup"
        label={t("Language")}
        value={language}
        onChange={setLanguage}
        options={[
          { value: "en", label: "English", lang: "en" },
          { value: "es", label: "Español", lang: "es" },
          { value: "ar", label: "العربية", lang: "ar" },
        ]}
      />
      <ThemeProvider storageKey="wm-i18n-fixture">
        <ThemeSelect
          label={t("Appearance")}
          optionLabels={{ system: t("Match the system"), light: t("Light"), dark: t("Dark") }}
        />
      </ThemeProvider>
      <FacetFilter
        label={t("Project status")}
        available
        selected={facets}
        onChange={setFacets}
        emptyLabel={t("No statuses")}
        moreLabel={t("Show more statuses")}
        fewerLabel={t("Show fewer statuses")}
        reset={{
          label: t("Every status"),
          count: 1234,
          selected: facets.length === 0,
          onSelect: () => setFacets([]),
        }}
        options={[
          { value: "active", label: t("Actively maintained"), count: 1200 },
          { value: "archived", label: t("Archived and read only"), count: 34, hidden: true },
        ]}
      />
      <RankedBarList
        label={t("Most visited projects")}
        maximum={120}
        items={[
          {
            id: "north",
            label: t("Northern regional transit planning"),
            value: 120,
            valueLabel: visits(120),
          },
          { id: "south", label: t("Southern library catalog"), value: 45, valueLabel: visits(45) },
        ]}
      />
      {/* At 320px the first toggle group, stretched to the column, cut off its last button even in English,
        and the second, as wide as its buttons, pushed the page sideways in en-XA (#257). */}
      <ToggleGroup
        label={t("Display mode")}
        value="summary"
        onChange={() => {}}
        options={[
          { value: "summary", label: t("Summary") },
          { value: "unavailable", label: t("Unavailable") },
          { value: "details", label: t("Details") },
          { value: "archived", label: t("Archived") },
        ]}
      />
      <div>
        <ToggleGroup
          label={t("Documents")}
          appearance="outline"
          value="returns"
          onChange={() => {}}
          options={[
            { value: "orders", label: t("Orders") },
            { value: "returns", label: t("Returns") },
            { value: "drafts", label: t("Drafts") },
            { value: "archived", label: t("Archived") },
          ]}
        />
      </div>
      <Table responsive regionLabel={t("Project table")}>
        <caption>{t("Projects")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("Project name")}</th>
            <th scope="col">{t("Last updated")}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{t("Northern regional transit planning")}</td>
            <td>{t("Yesterday afternoon")}</td>
          </tr>
        </tbody>
      </Table>
      <Card aria-labelledby="profile-title">
        <CardHeader>
          {/* Like player-character's account card (#240): an avatar beside a one-word title. */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              aria-hidden="true"
              style={{
                inlineSize: 58,
                blockSize: 58,
                flex: "none",
                borderRadius: "50%",
                background: "var(--wm-color-accent-soft)",
              }}
            />
            <h3 id="profile-title">{t("Profile")}</h3>
          </div>
          <Button>{t("Edit profile")}</Button>
        </CardHeader>
        <CardBody>
          <p>{t("Your name and photo appear on shared projects.")}</p>
        </CardBody>
        <CardFooter>
          <Button size="sm" variant="ghost">
            {t("Discard changes")}
          </Button>
          <Button size="sm" variant="primary">
            {t("Save profile")}
          </Button>
        </CardFooter>
      </Card>
      <p>
        {t("Add the class")} <code translate="no">.wm-menu</code> {t("and the colour")}{" "}
        <code translate="no">#C084FC</code>
      </p>
      <div className="code-sample" data-lang="js">
        <button type="button" className="code-copy-btn">
          {t("Copy")}
        </button>
        <pre className="code-block" tabIndex={0} aria-label={t("Example source")} translate="no">
          <code>const ready = true;</code>
        </pre>
      </div>
      <div className="wm-gallery-lightbox-viewer" hidden>
        <button
          type="button"
          className="wm-gallery-lightbox-nav wm-gallery-lightbox-nav-prev"
          aria-label={t("Previous image")}
        >
          <span className="wm-gallery-lightbox-nav-icon" aria-hidden="true" />
        </button>
      </div>
      <Spinner label={t("Loading projects")} />
      {/* A hex code that starts with a letter, such as #f97316, draws as f97316# in a right-to-left
        page unless it's isolated; one that starts with a digit doesn't move (#291). */}
      <ColorPicker
        value={color}
        onSelect={(value) => setColor(value)}
        onChange={setColor}
        label={t("Highlight color")}
        inputLabel={t("Custom color")}
        hexLabel={t("Hex code")}
        invalidLabel={t("Use six hexadecimal digits")}
        groups={[
          {
            id: "brand",
            label: t("Brand colors"),
            choices: [
              { value: "#f97316", label: t("Orange") },
              { value: "#137333", label: t("Green") },
              { value: "#c084fc", label: t("Violet") },
              { value: "#e11d48", label: t("Rose") },
            ],
          },
        ]}
      />
      <p>
        <Button data-open-dialog onClick={() => setDialog(true)}>
          {t("Open sharing settings")}
        </Button>
      </p>
      <Dialog
        open={dialog}
        onClose={() => setDialog(false)}
        title={trans("Sharing settings for {{file}}", { file: "~/plans/q3.md" })}
        closeLabel={t("Close")}
      >
        <p>{t("Everyone in the workspace can see these details.")}</p>
      </Dialog>
      <Toast
        open
        message={trans("Your changes were shared with {{channel}}", { channel: "#design-team" })}
        dismissLabel={t("Dismiss")}
        action={
          <Button size="sm" variant="ghost">
            {t("Undo")}
          </Button>
        }
        onDismiss={() => {}}
      />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Example />
  </StrictMode>,
);
