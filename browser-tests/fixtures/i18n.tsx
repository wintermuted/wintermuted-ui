import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ActionDisclosure, Breadcrumbs, Button, Dialog, FacetFilter, LanguageSelector, Menu, NumberStepper,
  Pagination, RankedBarList, Spinner, Table, ThemeProvider, ThemeSelect, Toast,
} from "@wintermuted/ui-react";
import "@wintermuted/ui-theme/index.css";

// The library has no message catalog, so this mirrors the wintermuted i18n standard's pseudo-locales
// for its literal text: `?lng=en-XA` is accented, bracketed and about 40% longer, and `?lng=en-Arab`
// is accented, bracketed and reads right to left. `?dir=rtl` combines long text with right to left.
const params = new URLSearchParams(location.search);
const lng = params.get("lng") ?? "en";
document.documentElement.lang = lng;
document.documentElement.dir = params.get("dir") ?? (lng === "en-Arab" ? "rtl" : "ltr");
const accented = [..."ȧƀƈḓḗƒɠħīĵķŀḿƞǿƥɋřşŧŭṽẇẋẏẑȦƁƇḒḖƑƓĦĪĴĶĿḾȠǾƤɊŘŞŦŬṼẆẊẎẐ"];
const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const accent = (text: string) => text.replace(/[A-Za-z]/g, letter => accented[letters.indexOf(letter)]);
const filler = "ŀǿřḗḿ īƥşŭḿ ḓǿŀǿř şīŧ ȧḿḗŧ ƈǿƞşḗƈŧḗŧŭř ȧḓīƥīşƈīƞɠ ḗŀīŧ ".repeat(4);

function t(text: string): string {
  if (lng === "en-Arab") return `[\u202E${accent(text)}\u202C]`;
  if (lng !== "en-XA") return text;
  const padding = Math.max(1, Math.round(text.length * 0.4));
  return `[${accent(text)} ${filler.slice(0, padding - 1).trimEnd()}ŀ]`;
}
document.title = t("Internationalization regression");

function Example() {
  const [dialog, setDialog] = useState(false);
  const [page, setPage] = useState(5);
  const [count, setCount] = useState(1234.5);
  const [language, setLanguage] = useState("es");
  const [facets, setFacets] = useState<string[]>([]);
  return <div style={{ display: "grid", gap: "1rem", padding: "1rem" }}>
    <header className="wm-docs-topbar">
      <div className="wm-docs-topbar-inner">
        <a className="wm-docs-topbar-brand" href="#home"><h1>{t("Workspace")}</h1></a>
        <nav className="wm-docs-topbar-nav" aria-label={t("Sections")}>
          <a className="wm-docs-topbar-link is-active" href="#overview" aria-current="page">{t("Overview")}</a>
          <a className="wm-docs-topbar-link" href="#reports">{t("Reports")}</a>
        </nav>
        <div className="wm-docs-topbar-actions">
          <select className="wm-docs-topbar-version" aria-label={t("Version")}>
            <option>{t("Latest")}</option>
          </select>
          <button type="button" className="wm-docs-topbar-toggle">{t("Theme")}</button>
        </div>
      </div>
    </header>
    <Breadcrumbs label={t("Breadcrumbs")} items={[
      { id: "home", label: t("Home"), href: "#home" },
      { id: "settings", label: t("Workspace settings"), href: "#settings" },
      { id: "current", label: t("Notification preferences") },
    ]} />
    <ActionDisclosure title={t("Advanced notification settings")}
      action={{ label: t("Reset to defaults"), onClick: () => {} }}>
      <p>{t("These settings apply to every project in the workspace.")}</p>
    </ActionDisclosure>
    <Menu label={t("More actions")} menuLabel={t("Workspace actions")}
      items={[{ id: "rename", label: t("Rename workspace") }, { id: "archive", label: t("Archive workspace") }]} />
    <Pagination currentPage={page} totalPages={12} onPageChange={setPage} label={t("Search results pages")}
      previousLabel={t("Previous page")} nextLabel={t("Next page")}
      pageLabel={(value, current) => t(current ? `Page ${value}, current page` : `Page ${value}`)} />
    <NumberStepper value={count} min={0} max={5000} step={0.5} onChange={setCount} label={t("Seats")}
      decreaseLabel={t("Remove a seat")} increaseLabel={t("Add a seat")} valueLabel={t("Seats in plan")}
      decreaseIcon="−" increaseIcon="+" />
    <LanguageSelector variant="dropup" label={t("Language")} value={language} onChange={setLanguage}
      options={[{ value: "en", label: "English", lang: "en" }, { value: "es", label: "Español", lang: "es" },
        { value: "ar", label: "العربية", lang: "ar" }]} />
    <ThemeProvider storageKey="wm-i18n-fixture">
      <ThemeSelect label={t("Appearance")}
        optionLabels={{ system: t("Match the system"), light: t("Light"), dark: t("Dark") }} />
    </ThemeProvider>
    <FacetFilter label={t("Project status")} available selected={facets} onChange={setFacets}
      emptyLabel={t("No statuses")} moreLabel={t("Show more statuses")} fewerLabel={t("Show fewer statuses")}
      reset={{ label: t("Every status"), count: 42, selected: facets.length === 0, onSelect: () => setFacets([]) }}
      options={[{ value: "active", label: t("Actively maintained"), count: 30 },
        { value: "archived", label: t("Archived and read only"), count: 12, hidden: true }]} />
    <RankedBarList label={t("Most visited projects")} maximum={120} items={[
      { id: "north", label: t("Northern regional transit planning"), value: 120, valueLabel: t("120 visits") },
      { id: "south", label: t("Southern library catalog"), value: 45, valueLabel: t("45 visits") },
    ]} />
    <Table responsive regionLabel={t("Project table")}>
      <caption>{t("Projects")}</caption>
      <thead><tr><th scope="col">{t("Project name")}</th><th scope="col">{t("Last updated")}</th></tr></thead>
      <tbody><tr><td>{t("Northern regional transit planning")}</td><td>{t("Yesterday afternoon")}</td></tr></tbody>
    </Table>
    <div className="code-sample" data-lang="js">
      <button type="button" className="code-copy-btn">{t("Copy")}</button>
      <pre className="code-block" tabIndex={0} aria-label={t("Example source")} translate="no"><code>const ready = true;</code></pre>
    </div>
    <div className="wm-gallery-lightbox-viewer" hidden>
      <button type="button" className="wm-gallery-lightbox-nav wm-gallery-lightbox-nav-prev" aria-label={t("Previous image")}>
        <span className="wm-gallery-lightbox-nav-icon" aria-hidden="true" />
      </button>
    </div>
    <Spinner label={t("Loading projects")} />
    <p><Button data-open-dialog onClick={() => setDialog(true)}>{t("Open workspace details")}</Button></p>
    <Dialog open={dialog} onClose={() => setDialog(false)} title={t("Workspace details and sharing settings")}
      closeLabel={t("Close")}>
      <p>{t("Everyone in the workspace can see these details.")}</p>
    </Dialog>
    <Toast open message={t("Your changes were saved to the shared workspace")} dismissLabel={t("Dismiss")}
      action={<Button size="sm" variant="ghost">{t("Undo")}</Button>} onDismiss={() => {}} />
  </div>;
}

createRoot(document.getElementById("root")!).render(<StrictMode><Example /></StrictMode>);
