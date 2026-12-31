import { navigationIcons } from "../navigation-icons.mjs";
import { JSDOM } from "jsdom";
import { updatePageOutline } from "../examples/page-outline.js";
import { starterPresetGroups, starterPresets } from "../examples/theme-playground-presets.js";
import {
  fontRoles,
  fontStacks,
  fontStackLimit,
  fontStackPattern,
} from "../examples/theme-fonts.js";
import { designTokenFiles } from "../../../../scripts/export-design-tokens.mjs";
import { resolveHostedUrls } from "./hosting.mjs";

const profiles = {
  docs: { fonts: true, prism: true, icons: true, favicon: true, runtime: true },
  home: { fonts: true, prism: true, icons: true, favicon: true, runtime: true },
  icons: { fonts: true, prism: false, icons: true, favicon: true, runtime: true },
  react: { runtime: true },
  standalone: { favicon: true },
};

export function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function fail(message) {
  throw new Error(`Showcase site: ${message}`);
}

function profileName(page) {
  return page.profile ?? page.layout ?? "docs";
}

export function pageNavigation(site, page) {
  return (page.layout ?? "docs") === "docs" ? (page.navigation ?? site.navigation) : [];
}

export function validateSite(site, sourceFiles) {
  if (!site || !Array.isArray(site.pages) || !Array.isArray(site.navigation))
    fail("Site requires pages and navigation arrays");
  for (const field of ["title", "brand", "repository", "themeStorageKey"]) {
    if (typeof site[field] !== "string" || !site[field].trim())
      fail(`Site requires a nonempty ${field}`);
  }
  if (
    site.url !== undefined &&
    (typeof site.url !== "string" || !/^https:\/\/[^\s"'<>]+\/$/.test(site.url))
  ) {
    fail(`Site url must be an absolute https directory URL: ${site.url}`);
  }
  const pages = new Map();
  const sources = new Set();
  for (const page of site.pages) {
    if (!page || typeof page !== "object") fail("Each page registration must be an object");
    if (!/^[a-z0-9-]+\.html$/.test(page.file)) fail(`Invalid page filename: ${page.file}`);
    if (pages.has(page.file)) fail(`Duplicate page registration: ${page.file}`);
    if (typeof page.source !== "string" || !/^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html$/.test(page.source))
      fail(`Invalid page source for ${page.file}: ${page.source}`);
    if (sources.has(page.source)) fail(`Duplicate page source: ${page.source}`);
    sources.add(page.source);
    if (!page.label) fail(`Missing label for ${page.file}`);
    if (!["docs", "home", "standalone"].includes(page.layout ?? "docs"))
      fail(`Unknown layout for ${page.file}: ${page.layout}`);
    if (!Object.hasOwn(profiles, profileName(page)))
      fail(`Unknown asset profile for ${page.file}: ${page.profile}`);
    if (
      Boolean(profiles[profileName(page)].runtime) !==
      ((page.layout ?? "docs") !== "standalone")
    ) {
      fail(`Asset profile does not match layout for ${page.file}: ${profileName(page)}`);
    }
    if (!["classic", "react"].includes(page.themeOwner ?? "classic"))
      fail(`Unknown theme owner for ${page.file}: ${page.themeOwner}`);
    if (!["docs", "examples", "blog", "about"].includes(page.section ?? "docs"))
      fail(`Unknown site section for ${page.file}: ${page.section}`);
    if (page.description !== undefined) {
      if (typeof page.description !== "string" || !page.description.trim())
        fail(`Empty description for ${page.file}`);
    }
    if (page.noindex !== undefined && typeof page.noindex !== "boolean")
      fail(`noindex must be true or false for ${page.file}`);
    // The search standard: a page asks to be left out of search results or names its canonical
    // URL, never both. Described pages name theirs.
    if (page.noindex && page.description !== undefined)
      fail(`A noindex page can't have a description and canonical URL: ${page.file}`);
    pages.set(page.file, page);
  }
  const navigationPages = new Set();
  function checkIcon(item) {
    if (item.icon !== undefined && !Object.hasOwn(navigationIcons, item.icon))
      fail(`Unknown navigation icon: ${item.icon}`);
  }
  function checkItems(items, nested = false) {
    for (const item of items) {
      if (!item || (typeof item !== "string" && typeof item !== "object"))
        fail("Navigation items must be filenames, page links, or disclosures");
      if (typeof item === "object" && item.items) {
        if (nested || !item.label || !Array.isArray(item.items) || !item.items.length)
          fail("Navigation disclosures require a label and one level of links");
        checkIcon(item);
        checkItems(item.items, true);
        continue;
      }
      const file = typeof item === "string" ? item : item.page;
      if (!pages.has(file)) fail(`Unknown navigation page: ${file}`);
      if ((pages.get(file).layout ?? "docs") !== "docs")
        fail(`Standalone page cannot appear in docs navigation: ${file}`);
      if (navigationPages.has(file)) fail(`Duplicate navigation page: ${file}`);
      navigationPages.add(file);
    }
  }
  for (const navigation of [
    site.navigation,
    ...new Set(site.pages.filter((page) => page.navigation).map((page) => page.navigation)),
  ]) {
    if (!Array.isArray(navigation)) fail("Page navigation must be an array");
    navigationPages.clear();
    for (const section of navigation) {
      if (!section || !section.label || !Array.isArray(section.items))
        fail("Navigation sections require a label and items");
      checkIcon(section);
      checkItems(section.items);
    }
  }
  if (sourceFiles) {
    for (const file of sourceFiles) {
      if (!sources.has(file)) fail(`Missing page registration for source: ${file}`);
    }
    for (const page of pages.values()) {
      if (!sourceFiles.includes(page.source))
        fail(`Registered page has no source file: ${page.source}`);
    }
  }
  return pages;
}

function renderPaletteStyles() {
  const defaults = designTokenFiles();
  const roots = starterPresets
    .filter((preset) => preset.id !== "original")
    .flatMap((preset) =>
      ["light", "dark"].map(
        (theme) =>
          `:root[data-site-palette="${preset.id}"][data-theme="${theme}"] {\n${Object.entries(
            preset.themes[theme],
          )
            .map(([name, value]) => `  ${name}: ${value};`)
            .join("\n")}\n}`,
      ),
    );
  const previews = ["light", "dark"].flatMap((theme) => {
    const { wm } = JSON.parse(defaults.get(`${theme}.tokens.json`));
    const properties = [
      ["--docs-palette-bg", "--wm-color-bg"],
      ["--docs-palette-text", "--wm-color-text"],
    ];
    return starterPresets.map((preset) => {
      const heading =
        preset.themes[theme]["--wm-font-heading"] ??
        wm["font-heading"]?.$extensions["io.github.wintermuted"].cssValue;
      const font =
        heading && heading !== "initial"
          ? heading
          : (preset.themes[theme]["--wm-font-sans"] ??
            wm["font-sans"].$extensions["io.github.wintermuted"].cssValue);
      return `[data-theme="${theme}"] #site-palette-menu [data-value="${preset.id}"] {\n${properties
        .map(
          ([name, token]) =>
            `  ${name}: ${preset.themes[theme][token] ?? wm[token.slice(5)].$extensions["io.github.wintermuted"].cssValue};`,
        )
        .join("\n")}\n  --docs-palette-font: ${font};\n}`;
    });
  });
  return [...roots, ...previews].join("\n");
}

function pageTitle(site, page) {
  return page.title ?? `${page.label} | ${site.title}`;
}

// Described pages declare their published URL as canonical, including from PR previews and release
// snapshots. Without a site URL they still describe themselves, but name no absolute URL.
function renderLinkPreview(site, page) {
  if (!page.description) return "";
  const title = escapeHtml(pageTitle(site, page));
  const description = escapeHtml(page.description);
  const url =
    site.url && escapeHtml(new URL(page.file === "index.html" ? "" : page.file, site.url).href);
  return [
    `<meta name="description" content="${description}" />`,
    url && `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${escapeHtml(site.brand)}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    url && `<meta property="og:url" content="${url}" />`,
    '<meta name="twitter:card" content="summary" />',
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
  ]
    .filter(Boolean)
    .join("\n    ");
}

// The deployment root links visitors to the showcase homepage and previews exactly like it when shared.
// It doesn't redirect: an instant meta refresh is a pattern phishing pages use and filters can count against.
export function renderPagesRoot(site) {
  const home = validateSite(site).get("index.html");
  if (!home?.description) fail("The Pages root requires a described index.html");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <title>${escapeHtml(pageTitle(site, home))}</title>
    ${renderLinkPreview(site, home)}
    <link rel="icon" type="image/png" sizes="32x32" href="./showcase/logo.png" />
    <style>${rootPageStyle}</style>
  </head>
  <body>
    <main>
      <img src="./showcase/wintermuted-ui.svg" alt="" width="64" height="64" />
      <h1>${escapeHtml(site.brand)}</h1>
      <p>${escapeHtml(home.description)}</p>
      <p><a href="./showcase/">Open the ${escapeHtml(site.brand)} showcase</a></p>
    </main>
  </body>
</html>
`;
}

// The deployment's 404 page. Hosts serve it for an unknown path at any depth, so its links are
// root-absolute: under the deployment root's path, or at the domain root without a site URL.
// It has noindex, as the search standard asks of every not-found page.
export function renderNotFound(site) {
  validateSite(site);
  const root = escapeHtml(site.url ? new URL("../", site.url).pathname : "/");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <meta name="robots" content="noindex" />
    <title>Page not found | ${escapeHtml(site.brand)}</title>
    <link rel="icon" type="image/png" sizes="32x32" href="${root}showcase/logo.png" />
    <style>${rootPageStyle}</style>
  </head>
  <body>
    <main>
      <img src="${root}showcase/wintermuted-ui.svg" alt="" width="64" height="64" />
      <h1>Page not found</h1>
      <p>There's no page at this address.</p>
      <p><a href="${root}showcase/">Open the ${escapeHtml(site.brand)} showcase</a></p>
    </main>
  </body>
</html>
`;
}

// The page's canvas is painted, not left transparent, so axe measures text against the dark canvas
// that `color-scheme` draws, instead of assuming white.
const rootPageStyle =
  ":root { background: Canvas; color: CanvasText; } body { max-width: 40rem; margin: 4rem auto; padding: 0 1.5rem; font: 1.125rem/1.6 system-ui, sans-serif; }";

function renderHead(site, page, profile) {
  return [
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    `<title>${escapeHtml(pageTitle(site, page))}</title>`,
    page.noindex ? '<meta name="robots" content="noindex" />' : "",
    renderLinkPreview(site, page),
    profile.runtime
      ? `<script src="/site-palette.js?v=5" data-theme-key="${escapeHtml(site.themeStorageKey)}" data-palette-key="${escapeHtml(`${site.themeStorageKey}:palette`)}" data-palette-ids="${escapeHtml(JSON.stringify(starterPresets.map((preset) => preset.id)))}" data-font-config="${escapeHtml(JSON.stringify({ roles: fontRoles, pattern: fontStackPattern.source, flags: fontStackPattern.flags, limit: fontStackLimit }))}"></script>`
      : "",
    profile.fonts
      ? [
          '<link rel="preconnect" href="https://fonts.googleapis.com" />',
          '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
          '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" />',
        ].join("\n")
      : "",
    '<link rel="stylesheet" href="/styles/theme.css" />',
    profile.runtime ? `<style data-site-palettes>${renderPaletteStyles()}</style>` : "",
    '<link rel="stylesheet" href="/styles/showcase.css?v=42" />',
    profile.runtime ? '<link rel="stylesheet" href="/styles/docs-search.css" />' : "",
    profile.favicon
      ? [
          '<link rel="icon" type="image/png" sizes="32x32" href="/logo.png" />',
          '<link rel="apple-touch-icon" href="/logo.png" />',
        ].join("\n")
      : "",
  ]
    .filter(Boolean)
    .join("\n    ");
}

function renderFooter(page) {
  return `<footer class="docs-site-footer" aria-label="Showcase controls">
      <wm-app-switcher label="Apps"></wm-app-switcher>
      <div class="docs-footer-control">
        <label for="site-palette">Theme</label>
        <select id="site-palette" class="docs-topbar-toggle" aria-describedby="site-palette-status" disabled>${starterPresetGroups
          .map((group) => {
            const options = group.presets
              .map(
                (preset) =>
                  `<option value="${escapeHtml(preset.id)}">${escapeHtml(preset.label)}</option>`,
              )
              .join("");
            return group.label
              ? `<optgroup label="${escapeHtml(group.label)}">${options}</optgroup>`
              : options;
          })
          .join("")}</select>
      </div>
      ${
        page.themeOwner === "react"
          ? '<div id="site-appearance" class="docs-footer-appearance"></div>'
          : `<div class="docs-footer-control">
        <label for="site-appearance-select">Appearance</label>
        <select id="site-appearance-select" class="docs-topbar-toggle" data-theme-select disabled><option value="system">Auto</option><option value="light">Light</option><option value="dark">Dark</option></select>
      </div>`
      }
      <div class="docs-footer-control">
        <label for="site-density">Density</label>
        <select id="site-density" class="docs-topbar-toggle" aria-describedby="site-density-status" disabled><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select>
      </div>
      <p id="site-density-status" role="status" aria-live="polite" hidden></p>
      <p id="site-palette-status" role="status" aria-live="polite" hidden></p>
      <details class="docs-footer-fonts">
        <summary>Fonts</summary>
        <div class="docs-footer-font-panel">
          <p id="site-font-hint">Choose a suggested stack or enter font-family names. Leave blank to follow the palette. Fonts must be installed or loaded by your application.</p>
          <datalist id="site-font-stacks">${fontStacks.map((stack) => `<option value="${escapeHtml(stack.value)}">${escapeHtml(stack.label)}</option>`).join("")}</datalist>
          ${fontRoles
            .map(
              (role) => `<label for="site-${role.name.slice(5)}">${escapeHtml(role.label)}</label>
          <input id="site-${role.name.slice(5)}" data-site-font="${role.name}" class="wm-input" list="site-font-stacks" maxlength="${fontStackLimit}" placeholder="From selected palette" aria-describedby="site-font-hint site-${role.name.slice(5)}-error" spellcheck="false" disabled>
          <p id="site-${role.name.slice(5)}-error" class="docs-font-error"></p>`,
            )
            .join("")}
          <button id="site-font-reset" type="button" class="wm-btn wm-btn-secondary" disabled>Use palette fonts</button>
          <p id="site-font-status" role="status" aria-live="polite">Enable JavaScript to change fonts.</p>
        </div>
      </details>
      <a href="./theme-playground.html">Customize</a>
    </footer>`;
}

function renderNavigationIcon(icon, className) {
  return icon
    ? `<svg class="${className}" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${navigationIcons[icon]}"/></svg>`
    : "";
}

function renderBreadcrumbs(site, page, pages) {
  if ((page.layout ?? "docs") !== "docs") return "";
  const area = {
    docs: { label: "Docs", file: "docs.html" },
    examples: { label: "Examples", file: "examples.html" },
    blog: { label: "Blog", file: "blog.html" },
    about: { label: "About", file: "about.html" },
  }[page.section ?? "docs"];
  if (page.file === area.file) return "";
  const crumbs = [{ ...area, icon: (page.section ?? "docs") === "docs" ? "book" : undefined }];
  let currentLabel = page.label;
  for (const section of pageNavigation(site, page)) {
    const item = section.items.find((item) =>
      (typeof item === "object" && item.items ? item.items : [item]).some(
        (child) => (typeof child === "string" ? child : child.page) === page.file,
      ),
    );
    if (!item) continue;
    if ((page.section ?? "docs") === "docs") {
      crumbs.push({
        label: section.label,
        icon: section.icon,
        file: `docs.html#${section.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      });
    } else if (section.label === area.label) {
      crumbs[0].icon = section.icon;
    }
    if (typeof item === "object" && item.items) {
      const overview = item.items.find(
        (child) => typeof child === "object" && child.label === "Overview",
      );
      const current = item.items.find(
        (child) => (typeof child === "string" ? child : child.page) === page.file,
      );
      if (overview?.page === page.file) {
        currentLabel = item.label;
      } else {
        crumbs.push({ label: item.label, icon: item.icon, file: overview?.page });
        currentLabel =
          typeof current === "string" ? pages.get(current).label : (current.label ?? page.label);
      }
    } else {
      currentLabel = typeof item === "string" ? pages.get(item).label : (item.label ?? page.label);
    }
    break;
  }
  return `<nav class="wm-nav wm-breadcrumbs docs-breadcrumbs" aria-label="Breadcrumb"><ol>${crumbs
    .map((crumb) => {
      const label = `${renderNavigationIcon(crumb.icon, "docs-breadcrumb-icon")}<span>${escapeHtml(crumb.label)}</span>`;
      return `<li>${crumb.file ? `<a href="./${escapeHtml(crumb.file)}">${label}</a>` : `<span>${label}</span>`}</li>`;
    })
    .join("")}<li><span aria-current="page">${escapeHtml(currentLabel)}</span></li></ol></nav>`;
}

function renderNavigation(site, page, pages) {
  const chevron =
    '<svg class="docs-nav-disclosure-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  function heading(item) {
    const icon = renderNavigationIcon(item.icon, "docs-nav-section-icon");
    return `${icon}<span class="docs-nav-section-title">${escapeHtml(item.label)}</span>${chevron}`;
  }
  function link(item, nested) {
    const file = typeof item === "string" ? item : item.page;
    const label =
      typeof item === "string" ? pages.get(file).label : (item.label ?? pages.get(file).label);
    const active = file === page.file;
    return `<a class="${nested ? "docs-nav-sub-link" : "docs-nav-link"}${active ? " is-active" : ""}" data-page="${escapeHtml(file)}" href="./${escapeHtml(file)}"${active ? ' aria-current="page"' : ""}>${escapeHtml(label)}</a>`;
  }
  return `<nav id="docs-page-navigation" class="docs-nav-group" aria-label="Showcase pages">${pageNavigation(
    site,
    page,
  )
    .map((section, index) => {
      const active = section.items.some((item) =>
        (typeof item === "object" && item.items ? item.items : [item]).some(
          (child) => (typeof child === "string" ? child : child.page) === page.file,
        ),
      );
      return `<details class="docs-nav-section"${index === 0 || active ? " open" : ""}><summary class="docs-nav-label">${heading(section)}</summary><div class="docs-nav-section-body">${section.items
        .map((item) => {
          if (typeof item !== "object" || !item.items) return link(item, false);
          const active = item.items.some(
            (child) => (typeof child === "string" ? child : child.page) === page.file,
          );
          return `<details class="docs-nav-disclosure${active ? " has-active" : ""}"${active ? " open" : ""}><summary>${heading(item)}</summary><div class="docs-nav-disclosure-body">${item.items.map((child) => link(child, true)).join("")}</div></details>`;
        })
        .join("")}</div></details>`;
    })
    .join(
      "",
    )}${page.section === "blog" ? "" : `<details class="docs-nav-section"><summary class="docs-nav-label">${heading({ label: "Resources", icon: "book" })}</summary><div class="docs-nav-section-body"><a class="docs-nav-link" href="../storybook/">Storybook</a></div></details>`}</nav>`;
}

function renderSearch(pageMode = false) {
  return `<section id="docs-search-panel" class="${pageMode ? "docs-search-page" : "docs-search-panel"}" ${pageMode ? "" : "popover hidden"} role="search" aria-label="Documentation articles">
      <form id="docs-search-form" action="./search.html" aria-label="Documentation keyword search">
        <div class="docs-search-heading"><label for="docs-search-query">Search documentation</label>${pageMode ? "" : '<button class="docs-search-close" type="button" popovertarget="docs-search-panel" popovertargetaction="hide" aria-label="Close documentation search">Esc</button>'}</div>
        <input id="docs-search-query" name="q" class="wm-input" type="search" placeholder="Search all articles..." maxlength="160" autocomplete="off" spellcheck="false" aria-describedby="docs-search-status" aria-controls="docs-search-results" />
        <div class="docs-search-controls"><button class="btn btn-secondary" type="submit">Search</button><button id="docs-search-clear" class="btn btn-secondary" type="button" disabled>Clear search</button>${pageMode ? "" : '<a id="docs-search-permalink" href="./search.html">Open search page</a>'}</div>
      </form>
      <p id="docs-search-status" role="status" aria-live="polite" aria-atomic="true">Enable JavaScript to search, or browse the references below.</p>
      <button id="docs-search-retry" class="btn btn-secondary" type="button" hidden>Retry search</button>
      <ul id="docs-search-results" class="docs-search-results" aria-label="Matching articles"></ul>
      <button id="docs-search-more" class="btn btn-secondary" type="button" hidden>Show more results</button>
    </section>`;
}

function renderDocsOpen(site, page, pages) {
  const repositoryUrl = `https://github.com/${site.repository}`;
  const reactTheme = page.themeOwner === "react";
  // Profiles without Lucide never replace an icon placeholder, so they show the name instead.
  const githubIcon = !reactTheme && Boolean(profiles[profileName(page)].icons);
  const home = page.layout === "home";
  const currentItem = pageNavigation(site, page)
    .flatMap((section) =>
      section.items.flatMap((item) =>
        typeof item === "object" && item.items ? item.items : [item],
      ),
    )
    .find((item) => (typeof item === "string" ? item : item.page) === page.file);
  const currentLabel = currentItem
    ? typeof currentItem === "string"
      ? page.label
      : (currentItem.label ?? page.label)
    : "";
  return `<header class="docs-topbar docs-topbar-global${home ? " docs-topbar-home" : ""}" data-site-repository="${escapeHtml(site.repository)}" data-site-theme-key="${escapeHtml(site.themeStorageKey)}" data-site-theme-owner="${reactTheme ? "react" : "classic"}">
      <div class="docs-topbar-inner">
        <a class="docs-topbar-brand" href="./index.html" aria-label="${escapeHtml(site.brand)}"><img class="docs-topbar-brand-icon" src="/wintermuted-ui.svg" alt="" width="28" height="28" aria-hidden="true" /><span>${escapeHtml(site.brand)}</span></a>
        <nav class="docs-site-nav" aria-label="Site navigation">${[
          ["docs", "Docs", "docs.html"],
          ["examples", "Examples", "examples.html"],
          ["blog", "Blog", "blog.html"],
          ["about", "About", "about.html"],
        ]
          .map(
            ([section, label, file]) =>
              `<a class="docs-topbar-link${!home && (page.section ?? "docs") === section ? " is-active" : ""}" href="./${file}"${!home && (page.section ?? "docs") === section ? ' aria-current="true"' : ""}>${label}</a>`,
          )
          .join("")}</nav>
        <span class="docs-topbar-page-title">${escapeHtml(currentLabel)}</span>
        <div class="docs-topbar-actions">
          <a id="docs-search-fallback" class="docs-search-trigger" href="./search.html" aria-label="Search docs"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><span>Search docs</span></a>
          <button id="docs-search-trigger" class="docs-search-trigger" type="button" popovertarget="docs-search-panel" aria-label="Search docs" hidden><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><span>Search docs</span></button>
          ${
            home || ["blog", "about"].includes(page.section)
              ? ""
              : `<select class="docs-topbar-version" aria-label="Select documentation version" aria-describedby="docs-version-identity docs-version-status" disabled><option>This documentation copy</option></select>
          <details class="docs-version-details">
            <summary aria-label="Documentation version details" aria-describedby="docs-version-status"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1"/></svg></summary>
            <div class="docs-version-panel">
              <p id="docs-version-kind">Documentation identity</p>
              <p id="docs-version-identity">Package identity requires JavaScript. This copy is not assumed to match an npm release.</p>
              <p id="docs-version-status" role="status"></p>
              <button id="docs-version-retry" type="button" hidden>Retry documentation versions</button>
              <a id="docs-version-fallback" hidden>Open selected documentation home</a>
            </div>
          </details>`
          }
          <a class="docs-topbar-link" href="https://www.npmjs.com/package/@wintermuted/ui-theme" target="_blank" rel="noopener noreferrer" aria-label="View @wintermuted/ui-theme on npm">npm</a>
          <a class="docs-topbar-github${githubIcon ? "" : " docs-topbar-github-text"}" href="${escapeHtml(repositoryUrl)}" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub">${githubIcon ? '<i data-lucide="github" aria-hidden="true"></i>' : "GitHub"}</a>
        </div>
      </div>
    </header>
    ${page.file === "search.html" ? "" : renderSearch()}
    ${home ? "" : '<button class="docs-sidebar-toggle" type="button" data-docs-sidebar-toggle aria-label="Toggle page navigation" aria-expanded="false" aria-controls="docs-sidebar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true" focusable="false"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></svg><span>Menu</span></button>'}
    <div class="docs-shell${home ? " docs-shell-home" : ""}">
      ${
        home
          ? ""
          : `<aside id="docs-sidebar" class="docs-sidebar wm-card card">
        <div class="docs-sidebar-header">
        <div class="docs-nav-filter" hidden>
          <input id="docs-nav-query" class="wm-input" type="search" placeholder="Filter pages" aria-label="Filter pages" aria-controls="docs-page-navigation" />
          <p class="docs-nav-filter-status" role="status" aria-live="polite" aria-atomic="true"></p>
        </div></div>${renderNavigation(site, page, pages)}</aside>`
      }`;
}

/**
 * Returns edits that give each code sample region a distinct name (axe `landmark-unique`), since
 * pages write a generic "HTML code sample". The name adds the outline heading the sample sits
 * under, and a number when that section has more than one sample in the same language.
 */
function nameCodeSamples(document, dom) {
  const edits = [];
  const counts = new Map();
  let heading = "";
  for (const node of document.querySelectorAll(
    ".docs-main h1, [data-docs-heading], pre[role=region][aria-label]",
  )) {
    if (node.tagName !== "PRE") {
      heading = node.dataset.docsHeading || node.textContent.replace(/\s+/g, " ").trim();
      continue;
    }
    const language = node.getAttribute("aria-label").match(/^(.+) code sample$/)?.[1];
    if (!language || !heading) continue;
    const base = `${language} sample: ${heading}`;
    const count = (counts.get(base) ?? 0) + 1;
    counts.set(base, count);
    const location = dom.nodeLocation(node).attrs["aria-label"];
    edits.push({
      start: location.startOffset,
      end: location.endOffset,
      text: `aria-label="${escapeHtml(count > 1 ? `${base} (${count})` : base)}"`,
    });
  }
  return edits;
}

export function renderPage(html, file, site) {
  const pages = validateSite(site);
  const page = pages.get(file);
  if (!page) fail(`Missing page registration: ${file}`);
  const profile = profiles[profileName(page)];
  const docs = (page.layout ?? "docs") !== "standalone";
  const slots = {
    head: renderHead(site, page, profile),
    vendors: "",
    scripts: [
      profile.runtime ? '<script src="/showcase.js?v=27"></script>' : "",
      docs ? '<script type="module" src="/examples/app-switcher.js"></script>' : "",
      profile.icons || profile.prism
        ? `<span hidden data-runtime-integrations data-icons="${Boolean(profile.icons)}" data-prism="${Boolean(profile.prism)}"></span>
    <script type="module" src="/examples/runtime-integrations.ts"></script>`
        : "",
      profile.runtime ? '<script type="module" src="/examples/docs-versions.js"></script>' : "",
      profile.runtime ? '<script type="module" src="/examples/docs-search.js"></script>' : "",
      profile.runtime ? '<script type="module" src="/examples/page-outline.js"></script>' : "",
    ]
      .filter(Boolean)
      .join("\n    "),
    ...(docs
      ? {
          "docs-open": renderDocsOpen(site, page, pages),
          "docs-close": `</div>${renderFooter(page)}`,
        }
      : {}),
  };
  for (const [slot, markup] of Object.entries(slots)) {
    const marker = `<!-- site:${slot} -->`;
    const count = html.split(marker).length - 1;
    if (count !== 1) fail(`${file} requires exactly one ${marker}; found ${count}`);
    html = html.replace(marker, () => markup);
  }
  html = html.replace("<!-- site:search -->", () => renderSearch(true));
  html = html.replace(/<!-- site:section-icon:([^>]+) -->/g, (_, label) => {
    const section = pageNavigation(site, page).find((section) => section.label === label);
    if (!section?.icon) fail(`Missing navigation section icon for ${label} in ${file}`);
    return renderNavigationIcon(section.icon, "docs-section-icon");
  });
  html = html.replace(/<!-- site:icon:([^>]+) -->/g, (_, icon) => {
    if (!Object.hasOwn(navigationIcons, icon)) fail(`Unknown content icon: ${icon} in ${file}`);
    return renderNavigationIcon(icon, "docs-content-icon");
  });
  const breadcrumbs = renderBreadcrumbs(site, page, pages);
  if (breadcrumbs) {
    let mainCount = 0;
    html = html.replace(/<main\b[^>]*\bclass="[^"]*\bdocs-main\b[^"]*"[^>]*>/g, (tag) => {
      mainCount += 1;
      return `${tag}${breadcrumbs}`;
    });
    if (mainCount !== 1)
      fail(`${file} requires exactly one docs main for breadcrumbs; found ${mainCount}`);
  }
  if (/<!--\s*site:/.test(html)) fail(`Unknown or unsupported template slot in ${file}`);
  html = resolveHostedUrls(html, site, file);
  if (docs) {
    const dom = new JSDOM(html, { includeNodeLocations: true });
    try {
      const { document } = dom.window;
      updatePageOutline(document);
      const edits = [];
      if (breadcrumbs) {
        for (const kicker of document.querySelectorAll(
          ".docs-main > .page-header > .page-kicker",
        )) {
          const location = dom.nodeLocation(kicker);
          edits.push({ start: location.startOffset, end: location.endOffset, text: "" });
        }
      }
      const rail = document.querySelector("[data-page-outline]");
      if (rail) {
        const main = dom.nodeLocation(document.querySelector(".docs-main"));
        edits.push({ start: main.startOffset, end: main.startOffset, text: rail.outerHTML });
        for (const heading of document.querySelectorAll("[data-docs-heading]")) {
          const location = dom.nodeLocation(heading);
          edits.push({
            start: location.startOffset,
            end: location.endOffset,
            text: heading.outerHTML,
          });
        }
      }
      edits.push(...nameCodeSamples(document, dom));
      for (const edit of edits.sort((a, b) => b.start - a.start)) {
        html = html.slice(0, edit.start) + edit.text + html.slice(edit.end);
      }
    } finally {
      dom.window.close();
    }
  }
  return html;
}
