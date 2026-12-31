import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import { listenTestServer } from "../scripts/vite-test-server.mjs";
import { site } from "../packages/showcase/src/site.config.mjs";
import { renderPage, validateSite } from "../packages/showcase/src/templates/layout.mjs";
import { resolveHostedUrls } from "../packages/showcase/src/templates/hosting.mjs";
import { navigationIcons } from "../packages/showcase/src/navigation-icons.mjs";
import { discoverPages, showcaseSite } from "../packages/showcase/src/templates/vite-plugin.mjs";
import viteConfig from "../packages/showcase/vite.config.mjs";

const packageRoot = new URL("../packages/showcase/", import.meta.url);
const root = new URL("src/pages/", packageRoot);
const readPage = (file) =>
  readFileSync(new URL(site.pages.find((page) => page.file === file).source, root), "utf8");
const render = (file, config = site) => new JSDOM(renderPage(readPage(file), file, config));

test("shared layouts expose palette settings before CSS while standalone previews stay isolated", () => {
  for (const page of site.pages) {
    const file = page.file;
    const dom = render(file);
    try {
      const document = dom.window.document;
      const standalone = page.layout === "standalone";
      assert.equal(document.querySelectorAll(".docs-site-footer").length, standalone ? 0 : 1, file);
      assert.equal(
        document.querySelectorAll("[data-site-palettes]").length,
        standalone ? 0 : 1,
        file,
      );
      assert.equal(
        document.querySelectorAll("script[data-palette-key]").length,
        standalone ? 0 : 1,
        file,
      );
      if (standalone) {
        assert.equal(
          document.querySelector('script[src$="/examples/app-switcher.js"]'),
          null,
          file,
        );
        continue;
      }
      assert.equal(document.querySelector(".docs-site-footer").parentElement, document.body, file);
      const footer = document.querySelector(".docs-site-footer");
      assert.equal(footer.firstElementChild.localName, "wm-app-switcher", file);
      assert.equal(footer.firstElementChild.getAttribute("label"), "Apps", file);
      assert.ok(
        document.querySelector('script[type="module"][src$="/examples/app-switcher.js"]'),
        file,
      );
      assert.equal(document.querySelector('label[for="site-palette"]').textContent, "Theme", file);
      assert.equal(
        document.querySelectorAll('#site-palette optgroup[label="Press"] option').length,
        22,
        file,
      );
      assert.equal(document.querySelector("#site-palette-status").hidden, true, file);
      assert.deepEqual(
        [...document.querySelector("#site-density").options].map((option) => option.value),
        ["comfortable", "compact"],
        file,
      );
      assert.equal(
        document.querySelector('label[for="site-density"]').textContent,
        "Density",
        file,
      );
      assert.ok(document.querySelector("#site-density").disabled, file);
      assert.equal(document.querySelector(".docs-topbar [data-theme-select]"), null, file);
      assert.ok(
        document.querySelector(
          page.themeOwner === "react"
            ? ".docs-site-footer #site-appearance"
            : ".docs-site-footer [data-theme-select]",
        ),
        file,
      );
      const bootstrap = document.querySelector("script[data-palette-key]");
      assert.equal(bootstrap.dataset.paletteKey, `${site.themeStorageKey}:palette`);
      assert.equal(bootstrap.dataset.themeKey, site.themeStorageKey);
      assert.ok(
        bootstrap.compareDocumentPosition(
          document.querySelector('link[href="/styles/theme.css"]'),
        ) & 4,
      );
      assert.deepEqual(
        [...document.querySelector("#site-palette").options].map((option) => option.value),
        JSON.parse(bootstrap.dataset.paletteIds),
      );
      assert.ok(document.querySelector("#site-palette").disabled);
      assert.equal(
        document.querySelector(".docs-site-footer a").getAttribute("href"),
        "./theme-playground.html",
      );
      assert.match(
        document.querySelector("[data-site-palettes]").textContent,
        /:root\[data-site-palette="press"\]\[data-theme="dark"\]/,
      );
    } finally {
      dom.window.close();
    }
  }
});

test("page templates are discoverable and their previews stay local to each documentation copy", () => {
  for (const file of ["docs.html", "examples.html", "templates.html", "layout-utilities.html"]) {
    const dom = render(file);
    try {
      assert.ok(dom.window.document.querySelector('a[href="./templates.html"]'), file);
    } finally {
      dom.window.close();
    }
  }
  const dom = render("template-page-shell.html");
  try {
    const document = dom.window.document;
    assert.equal(
      document
        .querySelector('.docs-sidebar a[href="./template-page-shell.html"]')
        .getAttribute("aria-current"),
      "page",
    );
    for (const filename of [
      "template-preview-landing.html",
      "template-preview-landing-react.html",
    ]) {
      const standalone = document.querySelector(
        `.docs-main a[target="_blank"][href="./${filename}"]`,
      );
      assert.match(standalone.textContent, /new window/);
      assert.equal(standalone.rel, "noopener noreferrer");
      assert.equal(site.pages.find((page) => page.file === filename).layout, "standalone");
    }
    const preview = document.querySelector("iframe[data-template-preview]");
    assert.ok(preview.title);
    for (const node of [
      preview,
      ...document.querySelectorAll('.docs-main a[href^="./template-preview-"]'),
    ]) {
      const href = node.getAttribute("src") ?? node.getAttribute("href");
      for (const prefix of [
        "/showcase/",
        "/repo/previews/pr-8/showcase/",
        "/repo/releases/showcase-9.9.9/showcase/",
      ]) {
        assert.ok(
          new URL(
            href,
            `https://example.test${prefix}template-page-shell.html`,
          ).pathname.startsWith(prefix),
        );
      }
    }
    assert.ok(document.querySelector('a[href="./agent-docs/page-templates.md"]'));
  } finally {
    dom.window.close();
  }
});

test("customization is discoverable and its documentation links remain local to each copy", () => {
  for (const file of ["installation.html", "theme-playground.html", "customization.html"]) {
    const dom = render(file);
    try {
      assert.ok(dom.window.document.querySelector('a[href="./customization.html"]'), file);
      if (file !== "customization.html") continue;
      assert.equal(
        dom.window.document
          .querySelector('.docs-sidebar a[href="./customization.html"]')
          .getAttribute("aria-current"),
        "page",
      );
      for (const target of [
        "./agent-docs/customization.md",
        "./agent-docs/css-imports.md",
        "./theme-playground.html",
        "./density.html",
      ]) {
        assert.ok(dom.window.document.querySelector(`a[href="${target}"]`), target);
        for (const base of [
          "/showcase/",
          "/repo/previews/pr-8/showcase/",
          "/repo/releases/showcase-9.9.9/showcase/",
        ]) {
          assert.ok(
            new URL(target, `https://example.test${base}customization.html`).pathname.startsWith(
              base,
            ),
          );
        }
      }
      assert.ok(
        dom.window.document.querySelector(
          'script[type="module"][src="/examples/customization.tsx"]',
        ),
      );
    } finally {
      dom.window.close();
    }
  }
});

test("responsive threshold reference stays aligned with canonical component CSS", () => {
  const dom = render("layout.html");
  try {
    const styles = new URL("../packages/ui-theme/styles/components/", import.meta.url);
    const actual = readdirSync(styles)
      .filter((file) => file.endsWith(".css"))
      .flatMap((file) =>
        [
          ...readFileSync(new URL(file, styles), "utf8").matchAll(/@media \(width <= ([^)]+)\)/g),
        ].map((match) => `${file}:${match[1]}`),
      );
    const documented = [...dom.window.document.querySelectorAll("[data-responsive-source]")].map(
      (row) => {
        const { responsiveSource: source, responsiveThreshold: threshold } = row.dataset;
        assert.equal(row.querySelector("td code").textContent, threshold);
        assert.equal(
          row.querySelector("a").getAttribute("href"),
          `https://github.com/wintermuted/wintermuted-ui/blob/main/packages/ui-theme/styles/components/${source}`,
        );
        return `${source}:${threshold}`;
      },
    );
    assert.ok(actual.length > 0);
    assert.deepEqual(documented.sort(), actual.sort());
  } finally {
    dom.window.close();
  }
});

test("responsive composition links keep existing local destinations and preview-relative identity", () => {
  const dom = render("layout.html");
  try {
    const guide = dom.window.document.getElementById("responsive-composition");
    assert.ok(guide);
    for (const link of guide.querySelectorAll('a[href^="./"]')) {
      const href = link.getAttribute("href");
      if (href.startsWith("./agent-docs/")) continue;
      const [file, fragment] = href.slice(2).split("#");
      assert.ok(
        site.pages.some((page) => page.file === file),
        href,
      );
      const destination = render(file);
      if (fragment) assert.ok(destination.window.document.getElementById(fragment), href);
      destination.window.close();
      for (const prefix of [
        "/showcase/",
        "/docs/previews/pr-115/showcase/",
        "/docs/releases/showcase-1.0.0/showcase/",
      ]) {
        assert.equal(
          new URL(href, `https://example.com${prefix}layout.html`).pathname,
          `${prefix}${file}`,
        );
      }
    }
    const examples = guide.querySelectorAll("[data-responsive-demo]");
    assert.equal(examples.length, 2);
    assert.equal(
      examples[0].querySelector(".wm-content-grid").innerHTML,
      examples[1].querySelector(".wm-content-grid").innerHTML,
    );
    assert.equal(guide.querySelector("#responsive-table").getAttribute("tabindex"), "0");
    assert.ok(guide.querySelector("#responsive-table caption"));
  } finally {
    dom.window.close();
  }
});

test("React selection guidance uses the standalone adapter while retaining migration warnings", () => {
  const dom = render("react.html");
  try {
    const section = dom.window.document.getElementById("html-counterparts").parentElement;
    assert.match(
      section.textContent,
      /MultiSelect\s+export\s+from\s+@wintermuted\/ui-react-select\s+wraps\s+react-select/,
    );
    assert.doesNotMatch(section.textContent, /ui-react\/select/);
    assert.match(
      dom.window.document.querySelector(".docs-main").textContent,
      /@wintermuted\/ui-react\/select.*entry point is removed/,
    );
  } finally {
    dom.window.close();
  }
});

test("button guidance distinguishes React props from CSS-only treatments without stale counts", () => {
  const buttons = render("buttons.html"),
    discovery = render("components.html");
  try {
    const document = buttons.window.document;
    const contract = document.getElementById("react-button-contract");
    assert.ok(contract);
    assert.match(
      contract.nextElementSibling.textContent,
      /size="sm".*omit it for the default size/s,
    );
    assert.match(
      contract.nextElementSibling.nextElementSibling.textContent,
      /CSS choices, not additional React\s+variant or size values/,
    );
    const reference = contract.nextElementSibling.querySelector("a");
    assert.equal(
      reference.getAttribute("href"),
      "https://github.com/wintermuted/wintermuted-ui/blob/main/packages/ui-react/README.md#component-contracts",
    );
    assert.ok(document.querySelector('button.btn:not([class*="btn-"])'));
    assert.doesNotMatch(
      document.querySelector(".docs-main").textContent,
      /\.btn-neutral|default pill radius/,
    );
    const overview = document.querySelector(".page-lead").textContent;
    const card = discovery.window.document.querySelector(
      '.docs-main a[href="./buttons.html"] p',
    ).textContent;
    for (const text of [overview, card]) {
      assert.match(text, /compact sizing/i);
      assert.doesNotMatch(text, /five|two size/i);
    }
  } finally {
    buttons.window.close();
    discovery.window.close();
  }
});

test("gallery discovery and installation links describe existing package content", () => {
  const data = render("data-display.html"),
    installation = render("installation.html");
  try {
    const description = data.window.document.querySelector(
      '.docs-main a[href="./gallery.html"] p',
    ).textContent;
    assert.match(description, /Image grid, caption overlays, and lightbox/);
    assert.doesNotMatch(description, /pagination/i);
    const entryLink = installation.window.document.querySelector(".component-source a");
    const prefix = "https://github.com/wintermuted/wintermuted-ui/blob/main/";
    assert.equal(entryLink.getAttribute("href"), `${prefix}packages/ui-theme/index.css`);
    assert.ok(readFileSync(new URL("../packages/ui-theme/index.css", import.meta.url)).length > 0);
  } finally {
    data.window.close();
    installation.window.close();
  }
});

test("platform requirements are discoverable and retain copy-relative guide links", () => {
  for (const file of ["installation.html", "react.html", "modal.html", "popover.html"]) {
    const dom = render(file);
    try {
      assert.ok(
        dom.window.document.querySelector('.docs-main a[href="./supported-platforms.html"]'),
        file,
      );
    } finally {
      dom.window.close();
    }
  }
  const dom = render("supported-platforms.html");
  try {
    const document = dom.window.document;
    assert.ok(document.querySelector('.docs-sidebar a[href="./supported-platforms.html"]'));
    const guide = document.querySelector(
      '.docs-main a[href="./agent-docs/supported-platforms.md"]',
    );
    assert.ok(guide);
    for (const prefix of [
      "/showcase/",
      "/repo/previews/pr-7/showcase/",
      "/repo/releases/showcase-1.0.0/showcase/",
    ]) {
      assert.equal(
        new URL(guide.getAttribute("href"), `https://example.test${prefix}supported-platforms.html`)
          .pathname,
        `${prefix}agent-docs/supported-platforms.md`,
      );
    }
    assert.match(document.querySelector(".docs-main").textContent, /single reference/);
    assert.equal(
      document.querySelectorAll(".docs-main table").length,
      0,
      "Requirements stay in canonical Markdown",
    );
  } finally {
    dom.window.close();
  }
});

test("theme playground discovery uses a separate unlisted standalone preview", () => {
  for (const file of ["docs.html", "installation.html", "theme-playground.html"]) {
    const dom = render(file);
    assert.ok(dom.window.document.querySelector('a[href="./theme-playground.html"]'), file);
    dom.window.close();
  }
  const editor = render("theme-playground.html"),
    preview = render("theme-playground-preview.html");
  assert.equal(
    editor.window.document.querySelector("iframe").getAttribute("src"),
    "./theme-playground-preview.html",
  );
  assert.equal(
    editor.window.document.querySelector("iframe").getAttribute("title"),
    "Isolated theme component preview",
  );
  assert.equal(
    preview.window.document.querySelectorAll(".docs-topbar-global, script[src*=showcase]").length,
    0,
  );
  assert.equal(
    editor.window.document.querySelectorAll(
      '.docs-sidebar a[href="./theme-playground-preview.html"]',
    ).length,
    0,
  );
  for (const prefix of ["/showcase/", "/docs/previews/pr-70/showcase/"]) {
    assert.equal(
      new URL(
        editor.window.document.querySelector("iframe").getAttribute("src"),
        `https://example.com${prefix}theme-playground.html`,
      ).pathname,
      `${prefix}theme-playground-preview.html`,
    );
  }
  editor.window.close();
  preview.window.close();
});

test("site navigation separates the homepage, documentation, examples, blog and about", () => {
  for (const page of site.pages.filter((page) => page.layout !== "standalone")) {
    const dom = render(page.file);
    const document = dom.window.document;
    const navigation = document.querySelector('[aria-label="Site navigation"]');
    assert.deepEqual(
      [...navigation.querySelectorAll("a")].map((link) => link.textContent),
      ["Docs", "Examples", "Blog", "About"],
    );
    assert.equal(document.querySelector(".docs-topbar-brand").getAttribute("href"), "./index.html");
    const mark = document.querySelector(".docs-topbar-brand-icon");
    assert.equal(mark.getAttribute("src"), "/wintermuted-ui.svg");
    assert.equal(mark.getAttribute("alt"), "");
    assert.equal(mark.getAttribute("width"), "28");
    assert.equal(mark.getAttribute("height"), "28");
    const npmLink = document.querySelector(
      '.docs-topbar-actions a[aria-label="View @wintermuted/ui-theme on npm"]',
    );
    assert.equal(npmLink.textContent, "npm", page.file);
    assert.equal(npmLink.href, "https://www.npmjs.com/package/@wintermuted/ui-theme", page.file);
    assert.equal(npmLink.target, "_blank", page.file);
    assert.equal(npmLink.rel, "noopener noreferrer", page.file);
    const current = navigation.querySelector("[aria-current]");
    assert.equal(
      current?.textContent,
      page.layout === "home"
        ? undefined
        : page.section === "examples"
          ? "Examples"
          : page.section === "blog"
            ? "Blog"
            : page.section === "about"
              ? "About"
              : "Docs",
    );
    for (const prefix of [
      "/showcase/",
      "/repo/previews/pr-70/showcase/",
      "/repo/releases/showcase-1.0.0/showcase/",
    ]) {
      const urls = [...navigation.querySelectorAll("a")].map(
        (link) =>
          new URL(link.getAttribute("href"), `https://example.test${prefix}${page.file}`).pathname,
      );
      assert.deepEqual(
        urls,
        ["docs.html", "examples.html", "blog.html", "about.html"].map((file) => `${prefix}${file}`),
      );
    }
    if (page.layout === "home") {
      assert.equal(document.querySelectorAll(".docs-sidebar, .docs-topbar-version").length, 0);
      assert.ok(document.querySelector("[data-home-workbench]"));
      assert.equal(document.querySelectorAll("[data-theme-select]").length, 1);
    } else if (["examples", "blog", "about"].includes(page.section)) {
      assert.deepEqual(
        [...document.querySelectorAll(".docs-sidebar [data-page]")].map(
          (link) => link.dataset.page,
        ),
        page.section === "examples"
          ? [
              "examples.html",
              "projects.html",
              "recipes.html",
              "templates.html",
              "template-page-shell.html",
              "template-example.html",
            ]
          : page.section === "about"
            ? ["about.html", "architecture.html"]
            : ["blog.html"],
      );
      assert.equal(
        document.querySelector(".docs-sidebar [aria-current=page]").dataset.page,
        page.file,
      );
    }
    dom.window.close();
  }
  const docs = render("docs.html");
  assert.match(
    docs.window.document.querySelector(".docs-main").textContent,
    /Design System Documentation/,
  );
  docs.window.close();
});

test("homepage provides native examples, relative documentation links and shared inline icons before enhancement", () => {
  const dom = render("index.html");
  const document = dom.window.document;
  const heroMark = document.querySelector(".home-hero .home-brand-mark");
  assert.equal(heroMark.getAttribute("src"), "/wintermuted-ui.svg");
  assert.equal(heroMark.getAttribute("alt"), "Wintermuted UI");
  assert.equal(heroMark.getAttribute("width"), heroMark.getAttribute("height"));
  assert.equal(document.querySelector("[data-home-views]").hidden, true);
  assert.equal(document.querySelector(".home-copy .wm-btn-primary").textContent, "Get started");
  assert.equal(document.querySelector("[data-runtime-integrations]").dataset.prism, "true");
  assert.equal(document.querySelector("[data-home-component-code]").className, "language-html");
  assert.equal(document.querySelector("[data-home-theme-code]").className, "language-css");
  assert.equal(document.querySelectorAll("[data-home-code-sample]").length, 2);
  for (const sample of document.querySelectorAll("[data-home-code-sample]")) {
    const copy = sample.querySelector("[data-home-copy-code]");
    assert.equal(copy.hidden, true);
    assert.ok(copy.getAttribute("aria-label"));
    assert.equal(
      document.getElementById(copy.getAttribute("aria-describedby")).getAttribute("role"),
      "status",
    );
    assert.equal(sample.querySelector(".home-code-lines").getAttribute("aria-hidden"), "true");
    assert.ok(sample.querySelector("pre.code-block > code"));
  }
  assert.equal(document.querySelectorAll("[data-home-panel]:not([hidden])").length, 3);
  assert.equal(document.querySelector("[data-home-update]").disabled, true);
  assert.equal(document.querySelector("[data-home-copy]").hidden, true);
  assert.equal(document.querySelector("[data-home-theme-options]").hidden, true);
  assert.equal(document.querySelector("[data-home-component-tabs]").hidden, true);
  assert.equal(document.querySelector("[data-home-component-source]").hidden, true);
  assert.equal(document.querySelectorAll("[data-home-component-panel]:not([hidden])").length, 5);
  assert.equal(
    document.querySelector(".wm-tabs-grid > .home-component-tabs").getAttribute("aria-orientation"),
    "horizontal",
  );
  assert.ok(document.querySelector("#home-component-fields label[for='home-example-email']"));
  assert.equal(
    document.querySelector("#home-component-tables caption").textContent.trim(),
    "Illustrative project status",
  );
  assert.equal(document.querySelectorAll("[data-home-theme]").length, 2);
  assert.equal(document.querySelectorAll('[data-home-theme][aria-pressed="true"]').length, 1);
  assert.ok(document.querySelector("#home-theme-preview .wm-card .wm-input"));
  assert.match(
    document.querySelector("[data-home-theme-code]").textContent,
    /@import "@wintermuted\/ui-theme\/index.css"/,
  );
  for (const control of document.querySelectorAll("[data-home-theme]")) {
    for (const id of control.getAttribute("aria-controls").split(" "))
      assert.ok(document.getElementById(id));
  }
  const gallery = render("projects.html");
  const projectLinks = [...document.querySelectorAll(".home-project-logos a")];
  assert.equal(projectLinks.length, 5);
  for (const [index, card] of [
    ...gallery.window.document.querySelectorAll(".project-card-heading"),
  ].entries()) {
    assert.equal(projectLinks[index].href, card.querySelector("a").href);
    assert.equal(projectLinks[index].textContent, card.querySelector("a").textContent);
    assert.equal(
      projectLinks[index].querySelector("img").getAttribute("src"),
      card.querySelector("img").getAttribute("src"),
    );
    assert.equal(projectLinks[index].querySelector("img").alt, "");
  }
  gallery.window.close();
  for (const [index, icon] of ["layers", "sliders", "wrench"].entries()) {
    const svg = document.querySelectorAll(".home-foundation-title svg")[index];
    assert.equal(svg.getAttribute("aria-hidden"), "true");
    assert.equal(svg.getAttribute("focusable"), "false");
    assert.equal(svg.querySelector("path").getAttribute("d"), navigationIcons[icon]);
  }
  for (const link of document.querySelectorAll('.home-main a[href^="./"]')) {
    const [file, hash] = link.getAttribute("href").slice(2).split("#");
    if (file === "llms.txt") continue;
    assert.ok(
      site.pages.some((page) => page.file === file),
      file,
    );
    if (hash) {
      const target = render(file);
      assert.ok(target.window.document.getElementById(hash), `${file}#${hash}`);
      target.window.close();
    }
    for (const prefix of [
      "/showcase/",
      "/repo/previews/pr-70/showcase/",
      "/repo/releases/showcase-1.0.0/showcase/",
    ]) {
      assert.equal(
        new URL(link.getAttribute("href"), `https://example.test${prefix}index.html`).pathname,
        `${prefix}${file}`,
      );
    }
  }
  assert.throws(
    () =>
      renderPage(
        readPage("index.html").replace("site:icon:layers", "site:icon:missing"),
        "index.html",
        site,
      ),
    /Unknown content icon: missing/,
  );
  dom.window.close();
});

test("every React component has a registered HTML counterpart or explicit context-only exception", () => {
  const barrel = readFileSync(
    new URL("../packages/ui-react/src/index.tsx", import.meta.url),
    "utf8",
  );
  const components = [...barrel.matchAll(/export \{ (\w+) \} from "\.\/components\//g)].map(
    (match) => match[1],
  );
  const dom = render("react.html");
  const documented = [];
  const exceptions = [];
  for (const row of dom.window.document.querySelectorAll("[data-react-components]")) {
    const names = row.dataset.reactComponents.split(" ");
    documented.push(...names);
    if (row.hasAttribute("data-react-only")) exceptions.push(...names);
    const link = row.querySelector("a");
    assert.ok(link, names.join(", "));
    const [file, anchor] = link.getAttribute("href").replace(/^\.\//, "").split("#");
    assert.ok(
      site.pages.some((page) => page.file === file),
      file,
    );
    const target = render(file);
    if (anchor) assert.ok(target.window.document.getElementById(anchor), `${file}#${anchor}`);
    target.window.close();
  }
  assert.deepEqual(documented.sort(), components.sort());
  assert.deepEqual(exceptions, ["ThemeProvider"]);
  assert.match(
    dom.window.document.querySelector("#html-counterparts").parentElement.textContent,
    /MultiSelect.*wraps\s+react-select/s,
  );
  dom.window.close();
});

test("optional React runtime install and usage samples match the package README recipes", () => {
  const dom = render("react-runtimes.html");
  try {
    for (const name of ["lucide", "prism", "mermaid"]) {
      const markdown = readFileSync(
        new URL(`../packages/ui-react-${name}/README.md`, import.meta.url),
        "utf8",
      ).replaceAll("\r\n", "\n");
      for (const [mode, heading] of [
        ["external", "External vendor (default)"],
        ["bundled", "Vendor included"],
      ]) {
        const start = markdown.indexOf(`## ${heading}\n`);
        assert.ok(start >= 0, `${name}: missing ${heading} recipe`);
        const end = markdown.indexOf("\n## ", start + 1);
        const recipe = markdown.slice(start, end < 0 ? undefined : end);
        const command = recipe.match(/```sh\n([\s\S]*?)```/);
        const example = recipe.match(/```tsx\n([\s\S]*?)```/);
        assert.ok(
          command && example,
          `${name}: ${mode} needs an install and a complete TSX example`,
        );
        const section = dom.window.document.getElementById(`${name}-${mode}`);
        assert.ok(section, `${name}: missing ${mode} showcase section`);
        const samples = section.parentElement.querySelectorAll("pre code");
        assert.equal(samples.length, 2);
        assert.equal(samples[0].textContent.trim(), command[1].trim(), `${name}: ${mode} install`);
        assert.equal(samples[1].textContent.trim(), example[1].trim(), `${name}: ${mode} usage`);
      }
    }
  } finally {
    dom.window.close();
  }
});

test("vanilla demo pages retain scoped roots, copyable sample slots and standalone script ordering", () => {
  for (const page of site.pages) {
    const dom = render(page.file);
    const document = dom.window.document;
    const demos = [...document.querySelectorAll("[data-demo]")];
    if (demos.length) {
      assert.equal(
        document.querySelectorAll('script[src="/component-demos.js"]').length,
        1,
        page.file,
      );
      assert.ok(document.querySelector('link[href="/styles/component-demos.css"]'), page.file);
      const scripts = [...document.scripts].map((script) => script.getAttribute("src"));
      const sharedIndex = scripts.findIndex((src) => src?.startsWith("/showcase.js?"));
      assert.ok(sharedIndex >= 0, `${page.file}: shared showcase script exists`);
      assert.ok(scripts.indexOf("/component-demos.js") > sharedIndex, page.file);
      assert.equal(new Set(demos.map((demo) => demo.id)).size, demos.length, page.file);
      for (const code of document.querySelectorAll("[data-demo-markup], [data-demo-script]")) {
        const id = code.dataset.demoMarkup ?? code.dataset.demoScript;
        assert.ok(document.getElementById(id)?.hasAttribute("data-demo"), `${page.file}: ${id}`);
      }
    }
    dom.window.close();
  }
});

test("every registered source page expands its slots and retains its content", () => {
  const files = discoverPages(fileURLToPath(root));
  validateSite(site, files);
  for (const page of site.pages) {
    // App links and site badges are the only source attributes that rendering rewrites.
    const source = new JSDOM(resolveHostedUrls(readPage(page.file), site, page.file));
    const output = render(page.file);
    const docs = (page.layout ?? "docs") !== "standalone";
    const selector = docs
      ? ".docs-main"
      : "body > main, body > .app-shell, body > #landing-preview, body > #landing-react-preview, body > #template-preview";
    const sourceHeadings = [...source.window.document.querySelectorAll("h1, h2, h3, h4, h5, h6")];
    output.window.document.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading, index) => {
      if (!heading.hasAttribute("data-docs-heading")) return;
      const original = sourceHeadings[index];
      if (!original.querySelector(":scope > .wm-heading-anchor"))
        heading.querySelector(":scope > .wm-heading-anchor").remove();
      heading.removeAttribute("data-docs-heading");
      if (!original.hasAttribute("aria-label")) heading.removeAttribute("aria-label");
      if (!original.hasAttribute("id")) heading.removeAttribute("id");
      if (!original.classList.contains("wm-heading")) heading.classList.remove("wm-heading");
      if (!original.hasAttribute("class")) heading.removeAttribute("class");
    });
    const content = output.window.document.querySelector(selector).cloneNode(true);
    if (content.querySelector(".docs-breadcrumbs")) {
      source.window.document
        .querySelectorAll(".docs-main > .page-header > .page-kicker")
        .forEach((kicker) => kicker.remove());
    }
    content.querySelectorAll(".docs-breadcrumbs").forEach((nav) => nav.remove());
    content
      .querySelectorAll(".docs-section-icon, .docs-content-icon")
      .forEach((icon) => icon.remove());
    content.querySelectorAll(".docs-search-page").forEach((search) => search.remove());
    // The build names each code sample after its section; the rest of the sample is authored.
    const samples = source.window.document.querySelectorAll(`${selector} pre[aria-label]`);
    content
      .querySelectorAll("pre[aria-label]")
      .forEach((pre, index) =>
        pre.setAttribute("aria-label", samples[index].getAttribute("aria-label")),
      );
    assert.equal(
      content.innerHTML,
      source.window.document
        .querySelector(selector)
        .innerHTML.replace(/<!-- site:(?:section-icon|icon):[^>]+ -->|<!-- site:search -->/g, ""),
      page.file,
    );
    assert.equal(
      output.window.document.querySelectorAll(".docs-topbar-global").length,
      docs ? 1 : 0,
      page.file,
    );
    if (docs && page.file !== "index.html" && !["blog", "about"].includes(page.section)) {
      const details = output.window.document.querySelector(".docs-version-details");
      assert.equal(details.parentElement.className, "docs-topbar-actions", page.file);
      assert.equal(details.open, false, page.file);
      assert.equal(
        details.querySelector("summary").getAttribute("aria-label"),
        "Documentation version details",
      );
      assert.ok(details.querySelector(".docs-version-panel #docs-version-kind"), page.file);
    }
    assert.ok(!/<!--\s*site:/.test(output.serialize()), page.file);
    assert.ok(output.window.document.title.length > 0, page.file);
    source.window.close();
    output.window.close();
  }
});

test("authored code samples are named regions keyboard users can focus to scroll", () => {
  for (const page of site.pages) {
    for (const [tag] of readPage(page.file).matchAll(/<pre\b[^>]*>/g)) {
      // Mermaid source blocks are replaced by their rendered diagram.
      if (/\bclass="[^"]*\bmermaid\b/.test(tag)) continue;
      const label = `${page.file}: ${tag}`;
      assert.match(tag, /\stabindex="0"/, label);
      assert.match(tag, /\srole="region"/, label);
      assert.match(tag, /\saria-(?:label="[^"]*\S[^"]*"|labelledby="[^"]+")/, label);
    }
  }
});

test("the GitHub topbar link shows its name where no icon script replaces the placeholder", () => {
  for (const [file, icon] of [
    ["buttons.html", true],
    ["react-runtimes.html", false],
    ["react.html", false],
  ]) {
    const link = renderPage(readPage(file), file, site).match(
      /<a class="docs-topbar-github[^"]*"[^>]*>.*?<\/a>/,
    )?.[0];
    assert.match(link, /aria-label="View on GitHub"/, file);
    if (icon)
      assert.match(
        link,
        /^<a class="docs-topbar-github"[^>]*><i data-lucide="github" aria-hidden="true"><\/i><\/a>$/,
        file,
      );
    else
      assert.match(
        link,
        /^<a class="docs-topbar-github docs-topbar-github-text"[^>]*>GitHub<\/a>$/,
        file,
      );
  }
});

test("navigation renders active links, disclosure state and unlisted pages without JavaScript", () => {
  assert.equal(site.navigation[0].label, "Getting started");
  assert.deepEqual(site.navigation[0].items.slice(0, 3), [
    "docs.html",
    "installation.html",
    "usage.html",
  ]);
  const componentSection = site.navigation.find((section) => section.label === "Components");
  assert.ok(componentSection.items.some((item) => item.label === "Inputs and Actions"));
  assert.ok(!componentSection.items.some((item) => item.label === "References"));
  for (const file of [
    "cards.html",
    "layout-topnav.html",
    "components.html",
    "reference-card.html",
  ]) {
    const dom = render(file);
    const document = dom.window.document;
    const active = document.querySelectorAll(".docs-sidebar [aria-current=page]");
    assert.equal(active.length, file.startsWith("reference-") ? 0 : 1);
    if (active.length) assert.equal(active[0].getAttribute("href"), `./${file}`);
    const disclosure = document
      .querySelector('[data-page="layout-topnav.html"]')
      .closest(".docs-nav-disclosure");
    assert.equal(disclosure.open, file === "layout-topnav.html");
    assert.equal(disclosure.classList.contains("has-active"), disclosure.open);
    const sections = [...document.querySelectorAll(".docs-nav-section")];
    assert.equal(sections.length, site.navigation.length + 1);
    for (const [index, section] of sections.entries()) {
      assert.equal(
        section.open,
        index === 0 || Boolean(section.querySelector('[aria-current="page"]')),
      );
      assert.ok(section.querySelector(":scope > summary"));
    }
    assert.equal(document.querySelector(".docs-nav-filter").hidden, true);
    const filter = document.querySelector("#docs-nav-query");
    assert.equal(document.querySelector('label[for="docs-nav-query"]'), null);
    assert.equal(filter.getAttribute("placeholder"), "Filter pages");
    assert.equal(filter.getAttribute("aria-label"), "Filter pages");
    assert.equal(document.querySelector('[data-page="reference-card.html"]'), null);
    assert.equal(document.querySelectorAll('[data-page="components.html"]').length, 1);
    assert.equal(document.querySelectorAll('[data-page^="layout-example-"]').length, 0);
    dom.window.close();
  }
});

test("sidebar sections have distinct decorative icons without changing their text or requiring icon scripts", () => {
  for (const file of ["docs.html", "react.html", "examples.html", "recipes.html", "blog.html"]) {
    const dom = render(file);
    const document = dom.window.document;
    const summaries = [...document.querySelectorAll(".docs-sidebar summary")];
    const paths = [];
    for (const summary of summaries) {
      const icon = summary.querySelector(":scope > svg.docs-nav-section-icon");
      assert.ok(icon, `${file}: ${summary.textContent}`);
      assert.equal(icon.getAttribute("aria-hidden"), "true");
      assert.equal(icon.getAttribute("focusable"), "false");
      assert.equal(icon.getAttribute("stroke"), "currentColor");
      assert.equal(icon.querySelectorAll("title, text").length, 0);
      assert.equal(
        summary.textContent,
        summary.querySelector(".docs-nav-section-title").textContent,
      );
      assert.equal(summary.querySelectorAll(":scope > .docs-nav-disclosure-icon").length, 1);
      paths.push(icon.querySelector("path").getAttribute("d"));
    }
    assert.ok(paths.length > 0, file);
    assert.equal(new Set(paths).size, paths.length, file);
    dom.window.close();
  }
});

test("introduction section headings reuse the sidebar icons without JavaScript", () => {
  const config = structuredClone(site);
  config.navigation[0].icon = "book";
  const dom = render("docs.html", config);
  const document = dom.window.document;
  const headings = [...document.querySelectorAll(".docs-section-heading")];
  // The page outline adds a permalink anchor to each section heading.
  const label = (heading) =>
    [...heading.childNodes]
      .filter((node) => !node.classList?.contains("wm-heading-anchor"))
      .map((node) => node.textContent)
      .join("")
      .trim();
  assert.deepEqual(
    headings.map(label),
    config.navigation.map((section) => section.label),
  );
  for (const heading of headings) {
    const sidebarHeading = [...document.querySelectorAll(".docs-nav-label")].find(
      (summary) => summary.textContent === label(heading),
    );
    const icon = heading.querySelector(".docs-section-icon");
    assert.equal(
      icon.querySelector("path").getAttribute("d"),
      sidebarHeading.querySelector(".docs-nav-section-icon path").getAttribute("d"),
    );
    assert.equal(icon.getAttribute("aria-hidden"), "true");
    assert.equal(icon.getAttribute("focusable"), "false");
    assert.equal(icon.getAttribute("stroke"), "currentColor");
  }
  assert.throws(
    () =>
      renderPage(
        readPage("docs.html").replace("site:section-icon:Foundations", "site:section-icon:Missing"),
        "docs.html",
        site,
      ),
    /Missing navigation section icon/,
  );
  dom.window.close();
});

test("page kickers remain authored when breadcrumbs do not replace them", () => {
  for (const file of ["index.html", "docs.html", "cards.html"]) {
    const source = readPage(file).replace(
      "</main>",
      '<section data-demo><span class="page-kicker">Example label</span></section></main>',
    );
    const authored = new JSDOM(source);
    const rendered = new JSDOM(renderPage(source, file, site));
    const document = rendered.window.document;
    const selector = ".docs-main > .page-header > .page-kicker";
    assert.equal(
      document.querySelectorAll(selector).length,
      document.querySelector(".docs-breadcrumbs")
        ? 0
        : authored.window.document.querySelectorAll(selector).length,
      file,
    );
    assert.equal(document.querySelector("[data-demo] .page-kicker").textContent, "Example label");
    authored.window.close();
    rendered.window.close();
  }
});

test("nested pages render linked breadcrumb ancestry from their navigation hierarchy", () => {
  const cases = [
    ["navigation.html", ["Docs", "Components", "Navigation and Structure", "Navigation"]],
    ["layout-topnav.html", ["Docs", "Components", "Layout", "Top Nav"]],
    ["layout.html", ["Docs", "Components", "Layout"]],
    ["installation.html", ["Docs", "Getting started", "Installation"]],
    ["usage.html", ["Docs", "Getting started", "Usage"]],
    ["projects.html", ["Examples", "Project Gallery"]],
    ["recipes.html", ["Examples", "Composition Recipes"]],
    [
      "template-page-shell.html",
      ["Docs", "Web page / App Templates", "Page Shell and Landing Page"],
    ],
    ["architecture.html", ["About", "Architecture"]],
    ["react.html", ["Docs", "Foundations", "React Integration"]],
  ];
  for (const [file, labels] of cases) {
    const dom = render(file);
    const document = dom.window.document;
    const trail = document.querySelector('.docs-main > nav[aria-label="Breadcrumb"]');
    assert.ok(trail.classList.contains("wm-breadcrumbs"));
    assert.equal(
      document.querySelector(".docs-main > .page-header > .page-kicker"),
      null,
      `${file}: breadcrumbs replace the redundant category kicker`,
    );
    assert.equal(document.querySelector(".docs-main").firstElementChild, trail);
    assert.deepEqual(
      [...trail.querySelectorAll("li")].map((item) => item.textContent),
      labels,
    );
    assert.equal(trail.querySelectorAll('[aria-current="page"]').length, 1);
    assert.equal(trail.querySelector('[aria-current="page"]').tagName, "SPAN");
    assert.equal(trail.querySelector('[aria-current="page"] svg'), null);
    for (const crumb of [...trail.querySelectorAll("li")].slice(0, -1)) {
      const icon = crumb.querySelector(".docs-breadcrumb-icon");
      assert.ok(icon, `${file}: ${crumb.textContent}`);
      assert.equal(icon.getAttribute("aria-hidden"), "true");
      assert.equal(icon.getAttribute("focusable"), "false");
      assert.equal(icon.getAttribute("stroke"), "currentColor");
      const sidebarHeading = [...document.querySelectorAll(".docs-sidebar summary")].find(
        (summary) => summary.textContent === crumb.textContent,
      );
      if (sidebarHeading) {
        assert.equal(
          icon.querySelector("path").getAttribute("d"),
          sidebarHeading.querySelector(".docs-nav-section-icon path").getAttribute("d"),
        );
      }
    }
    for (const link of trail.querySelectorAll("a")) {
      const [target, hash] = link.getAttribute("href").replace(/^\.\//, "").split("#");
      assert.notEqual(target, file);
      const destination = render(target);
      if (hash) assert.ok(destination.window.document.getElementById(hash), `${file}: ${hash}`);
      destination.window.close();
      for (const prefix of [
        "/showcase/",
        "/repo/previews/pr-70/showcase/",
        "/repo/releases/showcase-1.0.0/showcase/",
      ]) {
        const url = new URL(link.getAttribute("href"), `https://example.test${prefix}${file}`);
        assert.equal(url.pathname, `${prefix}${target}`);
      }
    }
    dom.window.close();
  }
  const config = structuredClone(site);
  const components = config.navigation.find((section) => section.label === "Components");
  components.icon = "layers";
  components.items.find((item) => item.label === "Layout").icon = "panels";
  const customized = render("layout-topnav.html", config);
  const customDocument = customized.window.document;
  for (const label of ["Components", "Layout"]) {
    const crumb = [...customDocument.querySelectorAll(".docs-breadcrumbs li")].find(
      (item) => item.textContent === label,
    );
    const summary = [...customDocument.querySelectorAll(".docs-sidebar summary")].find(
      (item) => item.textContent === label,
    );
    assert.equal(
      crumb.querySelector("path").getAttribute("d"),
      summary.querySelector(".docs-nav-section-icon path").getAttribute("d"),
    );
  }
  customized.window.close();
  for (const file of [
    "index.html",
    "docs.html",
    "examples.html",
    "blog.html",
    "about.html",
    "layout-example-sidebar.html",
  ]) {
    const dom = render(file);
    assert.equal(dom.window.document.querySelector(".docs-breadcrumbs"), null, file);
    dom.window.close();
  }
});

test("React and standalone profiles preserve their assets and theme ownership", () => {
  for (const file of [
    "reference-theme-provider.html",
    "reference-theme-select.html",
    "reference-card.html",
  ]) {
    const reference = render(file);
    const document = reference.window.document;
    const reactOwned = file !== "reference-card.html";
    assert.equal(
      document.querySelector(".docs-topbar-global").dataset.siteThemeOwner,
      reactOwned ? "react" : "classic",
      file,
    );
    assert.equal(document.querySelectorAll("[data-theme-select]").length, reactOwned ? 0 : 1, file);
    reference.window.close();
  }
  const react = render("react.html");
  const document = react.window.document;
  assert.equal(document.querySelector(".docs-topbar-global").dataset.siteThemeOwner, "react");
  assert.equal(document.querySelectorAll("[data-theme-select]").length, 0);
  assert.ok(document.querySelector('link[href="/styles/react.css"]'));
  assert.ok(document.querySelector('script[type="module"][src="/examples/react.js"]'));
  assert.equal(document.querySelectorAll("script[src*=prism], script[src*=lucide]").length, 0);
  react.window.close();
  const mock = render("layout-example-sidebar.html");
  assert.equal(mock.window.document.querySelectorAll(".docs-shell, script").length, 0);
  assert.ok(mock.window.document.querySelector(".layout-mock-banner"));
  mock.window.close();
  const config = structuredClone(site);
  delete config.pages.find((page) => page.file === "layout-example-sidebar.html").profile;
  const defaultMock = render("layout-example-sidebar.html", config);
  assert.equal(defaultMock.window.document.scripts.length, 0);
  defaultMock.window.close();
});

test("docs navigation, the homepage and React introduction link to the sibling Storybook deployment", () => {
  for (const page of site.pages) {
    const dom = render(page.file);
    const document = dom.window.document;
    const docs = (page.layout ?? "docs") === "docs";
    const links = document.querySelectorAll('.docs-sidebar a[href="../storybook/"]');
    assert.equal(links.length, docs && page.section !== "blog" ? 1 : 0, page.file);
    if (docs && page.section !== "blog") {
      assert.equal(links[0].textContent, "Storybook");
      assert.equal(links[0].hasAttribute("aria-current"), false);
      for (const prefix of ["/", "/docs/", "/docs/previews/pr-48/"]) {
        const base = `https://docs.example.test${prefix}showcase/${page.file}`;
        assert.equal(new URL(links[0].getAttribute("href"), base).pathname, `${prefix}storybook/`);
      }
    }
    if (page.file === "react.html") {
      const link = document.querySelector('.docs-main a[href="../storybook/"]');
      assert.ok(link);
      assert.match(link.closest("section").textContent, /editable prop controls/);
      assert.match(
        link.closest("section").textContent,
        /Game of Life, Icon Builder, and Go\s+By\s+Transit/,
      );
    }
    if (page.file === "index.html") {
      assert.deepEqual(
        [...document.querySelectorAll(".home-theming .home-actions a")].map((link) => [
          link.textContent,
          link.getAttribute("href"),
        ]),
        [
          ["Open theme playground", "./theme-playground.html"],
          ["Try composition recipes", "./recipes.html"],
          ["Browse React components in Storybook", "../storybook/"],
        ],
      );
      for (const prefix of ["/", "/docs/", "/docs/previews/pr-48/"]) {
        assert.equal(
          new URL("../storybook/", `https://docs.example.test${prefix}showcase/index.html`)
            .pathname,
          `${prefix}storybook/`,
        );
      }
    }
    dom.window.close();
  }
});

test("project gallery exposes consumer sites and evidence without client-side rendering", () => {
  const dom = render("projects.html");
  const document = dom.window.document;
  const projects = document.querySelectorAll(".docs-main article.component-card");
  assert.equal(projects.length, 5);
  for (const project of projects) {
    const icon = project.querySelector("img.project-card-icon");
    assert.ok(icon);
    assert.equal(icon.alt, "");
    assert.equal(icon.getAttribute("width"), "64");
    assert.equal(icon.getAttribute("height"), "64");
    assert.match(icon.getAttribute("src"), /^\/projects\/[a-z-]+\.(svg|png)$/);
    assert.ok(readFileSync(new URL(`public${icon.getAttribute("src")}`, packageRoot)).length > 0);
    const links = Array.from(project.querySelectorAll("a"));
    assert.ok(project.querySelector("h2 a").textContent.trim());
    assert.ok(links.every((link) => link.getAttribute("href").startsWith("https://")));
    assert.ok(links.some((link) => link.textContent === "Source"));
    assert.ok(links.some((link) => /Theme (dependency|import)/.test(link.textContent)));
  }
  assert.equal(
    document.querySelector(".docs-sidebar [aria-current=page]").getAttribute("href"),
    "./projects.html",
  );
  assert.ok(
    document.querySelector('a[href="https://github.com/wintermuted/wintermuted-ui/issues/new"]'),
  );
  const introduction = render("docs.html");
  assert.ok(introduction.window.document.querySelector('.docs-main a[href="./projects.html"]'));
  assert.equal(site.pages.find((page) => page.file === "gallery.html").source, "data/gallery.html");
  introduction.window.close();
  dom.window.close();
});

test("gallery demos show local template screenshots with separate lightbox thumbnails", () => {
  const dom = render("gallery.html");
  const document = dom.window.document;
  const pngSize = (src) => {
    const png = readFileSync(new URL(`public${src}`, packageRoot));
    return [png.readUInt32BE(16), png.readUInt32BE(20)];
  };
  const images = Array.from(document.querySelectorAll(".docs-main .gallery img"));
  assert.equal(images.length, 15);
  for (const image of images) {
    assert.match(image.getAttribute("src"), /^\/templates\/[a-z-]+-(light|dark)-thumb\.png$/);
    assert.deepEqual(pngSize(image.getAttribute("src")), [640, 400]);
    assert.ok(image.alt.trim());
  }
  const triggers = Array.from(document.querySelectorAll(".docs-main [data-lightbox-trigger]"));
  assert.equal(triggers.length, 6);
  for (const trigger of triggers) {
    const full = trigger.getAttribute("data-lightbox-src");
    const thumbnail = trigger.querySelector("img");
    // The lightbox script reads data-lightbox-src at runtime, after Vite has rewritten src attributes to the
    // site base, so only a page-relative path resolves in development, in the build and in PR previews.
    assert.match(full, /^\.\/templates\/[a-z-]+-(light|dark)\.png$/);
    assert.equal(thumbnail.getAttribute("src"), `${full.slice(1, -4)}-thumb.png`);
    assert.deepEqual(pngSize(full.slice(1)), [1280, 800]);
    assert.equal(trigger.getAttribute("data-lightbox-alt"), thumbnail.alt);
  }
  dom.window.close();
});

test("local adapter initialization replaces vendor globals while classic page scripts and local head content survive", () => {
  const gallery = render("gallery.html");
  const sources = Array.from(
    gallery.window.document.scripts,
    (script) => script.getAttribute("src") ?? "inline",
  );
  assert.deepEqual(sources, [
    "/site-palette.js?v=5",
    "/showcase.js?v=27",
    "/examples/app-switcher.js",
    "/examples/runtime-integrations.ts",
    "/examples/docs-versions.js",
    "/examples/docs-search.js",
    "/examples/page-outline.js",
    "inline",
  ]);
  const adapters = gallery.window.document.querySelector(
    'script[src="/examples/runtime-integrations.ts"]',
  );
  assert.equal(adapters.type, "module");
  assert.equal(adapters.hasAttribute("data-icons"), false);
  const profile = gallery.window.document.querySelector("[data-runtime-integrations]");
  assert.equal(profile.hidden, true);
  assert.equal(profile.dataset.icons, "true");
  assert.equal(profile.dataset.prism, "true");
  assert.ok(
    sources.every((source) => !/^https?:/.test(source)),
    "Vendors must be local workspace dependencies",
  );
  gallery.window.close();
  const modal = render("modal.html");
  assert.ok(
    Array.from(modal.window.document.head.querySelectorAll("style")).some((style) =>
      style.textContent.includes(".modal-demo-wrap"),
    ),
  );
  modal.window.close();
});

test("registry errors identify invalid filenames, references, profiles and source coverage", () => {
  const cases = [
    [(config) => config.pages.push(config.pages[0]), /Duplicate page registration: index.html/],
    [(config) => (config.pages[0].file = "../index.html"), /Invalid page filename/],
    [(config) => (config.pages[0].source = "../index.html"), /Invalid page source/],
    [(config) => (config.pages[1].source = config.pages[0].source), /Duplicate page source/],
    [(config) => (config.pages[0].layout = "unknown"), /Unknown layout/],
    [(config) => (config.pages[0].profile = "unknown"), /Unknown asset profile/],
    [(config) => (config.pages[0].profile = "standalone"), /Asset profile does not match layout/],
    [(config) => (config.pages[0].themeOwner = "unknown"), /Unknown theme owner/],
    [(config) => (config.pages[0].section = "unknown"), /Unknown site section/],
    [
      (config) =>
        config.pages
          .find((page) => page.file === "examples.html")
          .navigation[0].items.push("missing.html"),
      /Unknown navigation page/,
    ],
    [(config) => config.navigation[0].items.push("missing.html"), /Unknown navigation page/],
    [(config) => (config.navigation[0].icon = "missing"), /Unknown navigation icon: missing/],
    [
      (config) =>
        (config.navigation
          .find((section) => section.label === "Components")
          .items.find((item) => item.label === "Layout").icon = "missing"),
      /Unknown navigation icon: missing/,
    ],
    [(config) => config.navigation[0].items.push("cards.html"), /Duplicate navigation page/],
    [
      (config) => config.navigation[0].items.push("layout-example-sidebar.html"),
      /Standalone page cannot appear/,
    ],
    [(config) => (config.url = "http://example.test/showcase"), /absolute https directory URL/],
    [(config) => (config.pages[0].description = " "), /Empty description for index.html/],
    [(config) => (config.pages[1].noindex = "yes"), /noindex must be true or false for docs.html/],
    [
      (config) => (config.pages[0].noindex = true),
      /A noindex page can't have a description and canonical URL: index.html/,
    ],
  ];
  for (const [change, expected] of cases) {
    const config = structuredClone(site);
    change(config);
    assert.throws(() => validateSite(config), expected);
  }
  const files = site.pages.map((page) => page.source);
  assert.throws(
    () => validateSite(site, [...files, "new/missing.html"]),
    /Missing page registration for source: new\/missing.html/,
  );
  assert.throws(
    () => validateSite(site, files.slice(1)),
    /Registered page has no source file: foundations\/index.html/,
  );
});

test("templates reject missing, repeated and unsupported slots rather than serving partial layouts", () => {
  const html = readPage("cards.html");
  assert.throws(
    () => renderPage(html.replace("<!-- site:head -->", ""), "cards.html", site),
    /requires exactly one.*site:head/,
  );
  assert.throws(() => renderPage(`<!-- site:head -->${html}`, "cards.html", site), /found 2/);
  assert.throws(
    () => renderPage(`${html}<!-- site:unknown -->`, "cards.html", site),
    /Unknown or unsupported template slot/,
  );
  assert.throws(
    () => renderPage(html, "missing.html", site),
    /Missing page registration: missing.html/,
  );
});

test("site and page metadata cannot inject markup or alter template substitution", () => {
  const config = structuredClone(site);
  config.brand = '<img src=x onerror="alert(1)">$&';
  config.pages.find((page) => page.file === "cards.html").label = '<script>alert("x")</script>';
  config.repository = 'owner/repo" onmouseover="alert(1)';
  const dom = render("cards.html", config);
  const document = dom.window.document;
  assert.equal(document.querySelector(".docs-topbar-brand span").textContent, config.brand);
  assert.equal(document.querySelectorAll(".docs-topbar-brand img").length, 1);
  assert.equal(document.querySelectorAll("[onerror], [onmouseover]").length, 0);
  assert.equal(
    document.querySelector("[data-page='cards.html']").textContent,
    config.pages.find((page) => page.file === "cards.html").label,
  );
  dom.window.close();
});

test("only the homepage publishes the product title, description and link-preview tags", () => {
  const title = "Wintermuted UI | CSS theme and React components";
  const description =
    "Explore a framework-independent CSS theme, try the playground and browse optional React components in Storybook.";
  const previewTags =
    'meta[name="description"], link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"]';
  const unhosted = { ...site };
  delete unhosted.url;
  for (const url of [
    undefined,
    "https://docs.example.test/showcase/",
    "https://docs.example.test/ui/showcase/",
  ]) {
    const home = render("index.html", url ? { ...unhosted, url } : unhosted);
    const { head } = home.window.document;
    const values = (selector) =>
      [...head.querySelectorAll(selector)].map(
        (element) => element.getAttribute("content") ?? element.getAttribute("href"),
      );
    assert.deepEqual(
      [...head.querySelectorAll("title")].map((element) => element.textContent),
      [title],
    );
    for (const [selector, expected] of [
      ['meta[name="description"]', description],
      ['link[rel="canonical"]', url],
      ['meta[property="og:type"]', "website"],
      ['meta[property="og:site_name"]', "Wintermuted UI"],
      ['meta[property="og:title"]', title],
      ['meta[property="og:description"]', description],
      ['meta[property="og:url"]', url],
      ['meta[name="twitter:card"]', "summary"],
      ['meta[name="twitter:title"]', title],
      ['meta[name="twitter:description"]', description],
    ])
      assert.deepEqual(values(selector), expected ? [expected] : [], `${selector} at ${url}`);
    assert.equal(head.querySelectorAll(previewTags).length, url ? 10 : 8);
    home.window.close();
  }
  for (const page of site.pages.filter((page) => page.file !== "index.html")) {
    const dom = render(page.file);
    assert.equal(dom.window.document.head.querySelectorAll(previewTags).length, 0, page.file);
    dom.window.close();
  }
  const config = structuredClone(site);
  config.pages[0].description = '"><script>alert(1)</script>';
  const injected = render("index.html", config);
  assert.deepEqual(
    [
      ...injected.window.document.head.querySelectorAll(
        'meta[name$="description"], meta[property="og:description"]',
      ),
    ].map((element) => element.getAttribute("content")),
    Array(3).fill(config.pages[0].description),
  );
  assert.ok(
    ![...injected.window.document.scripts].some((script) =>
      script.textContent.includes("alert(1)"),
    ),
  );
  injected.window.close();
});

test("Vite serves expanded layouts for every page and the directory index", async () => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("vite.config.mjs", packageRoot)),
    server: { host: "127.0.0.1", port: 0 },
  });
  try {
    await listenTestServer(server);
    const base = `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
    for (const file of ["", ...site.pages.map((page) => page.file)]) {
      const response = await fetch(`${base}${file}`);
      assert.equal(response.status, 200, file);
      const html = await response.text();
      assert.ok(!/<!--\s*site:/.test(html), file);
      const page = site.pages.find((page) => page.file === (file || "index.html"));
      assert.equal(
        html.includes("docs-topbar docs-topbar-global"),
        (page.layout ?? "docs") !== "standalone",
        file,
      );
    }
    for (const page of site.pages) {
      const response = await fetch(`${base}pages/${page.source}?preview=1`, { redirect: "manual" });
      assert.equal(response.status, 302, page.source);
      assert.equal(
        response.headers.get("location"),
        `/showcase/${page.file}?preview=1`,
        page.source,
      );
    }
    for (const asset of [
      "styles/theme.css",
      "styles/showcase.css",
      "styles/react.css",
      "examples/react.js",
      "logo.png",
      "showcase.js",
    ]) {
      const response = await fetch(`${base}${asset}`);
      assert.equal(response.status, 200, asset);
      assert.ok(!response.headers.get("content-type").includes("text/html"), asset);
    }
  } finally {
    await server.close();
  }
});

test("nested sources keep flat release filenames and deployment-relative asset URLs", () => {
  const config = viteConfig({ command: "build" });
  const plugin = showcaseSite(site, fileURLToPath(root));
  const sourceName = (page) => `pages/${page.source}`;
  const projectGallery = new JSDOM(readPage("projects.html"));
  const icons = Array.from(
    projectGallery.window.document.querySelectorAll(".project-card-icon"),
    (image) => image.getAttribute("src").slice(1),
  );
  projectGallery.window.close();
  const urls = ["assets/shared.css", "assets/react.js", "logo.png", "showcase.js", ...icons];
  const html = urls
    .map((url) =>
      config.experimental.renderBuiltUrl(url, {
        hostType: "html",
        hostId: sourceName(site.pages[0]),
      }),
    )
    .join("\n");
  const bundle = Object.fromEntries(
    site.pages.map((page) => [
      sourceName(page),
      { type: "asset", fileName: sourceName(page), source: html },
    ]),
  );
  const chunk = { type: "chunk", fileName: "assets/react.js", code: "export {};" };
  bundle[chunk.fileName] = chunk;
  const context = {
    error(message) {
      throw new Error(message);
    },
    emitFile(asset) {
      bundle[asset.fileName] = asset;
    },
  };
  const readOnlyAssignments = new Proxy(bundle, {
    set() {
      throw new Error("Rolldown does not support assigning bundle entries");
    },
  });
  plugin.generateBundle.handler.call(context, {}, readOnlyAssignments);
  for (const page of site.pages) {
    assert.ok(
      config.build.rolldownOptions.input[page.file.slice(0, -5)].endsWith(
        page.source.replaceAll("/", process.platform === "win32" ? "\\" : "/"),
      ),
    );
    assert.ok(!Object.hasOwn(bundle, sourceName(page)));
    assert.equal(bundle[page.file].fileName, page.file);
    for (const [index, url] of urls.entries()) {
      const reference = bundle[page.file].source.split("\n")[index];
      for (const base of [
        "https://docs.example.test/showcase/",
        "https://docs.example.test/ui/showcase/",
        "https://docs.example.test/ui/previews/pr-47/showcase/",
      ]) {
        assert.equal(new URL(reference, `${base}${page.file}`).href, `${base}${url}`);
      }
    }
  }
  assert.equal(bundle[chunk.fileName], chunk);
  assert.equal(
    config.experimental.renderBuiltUrl("images/icon.png", { hostType: "css" }),
    undefined,
  );
  assert.throws(
    () => plugin.generateBundle.handler.call(context, {}, {}),
    /Missing generated page/,
  );
  const collision = {
    [sourceName(site.pages[0])]: { type: "asset" },
    [site.pages[0].file]: { type: "asset" },
  };
  assert.throws(
    () => plugin.generateBundle.handler.call(context, {}, collision),
    /Output filename collision/,
  );
});

test("source routing preserves Vite HTML proxies and reloads canonical page URLs", () => {
  const plugin = showcaseSite(site, fileURLToPath(root));
  let middleware;
  plugin.configureServer({
    config: { base: "/showcase/" },
    middlewares: {
      use(handler) {
        middleware = handler;
      },
    },
  });
  const proxy = "/showcase/pages/navigation/modal.html?html-proxy&direct&index=0.css";
  const request = { url: proxy };
  let nextCalled = false;
  middleware(request, {}, () => {
    nextCalled = true;
  });
  assert.ok(nextCalled);
  assert.equal(request.url, proxy);
  const messages = [];
  const context = {
    environment: {
      name: "client",
      hot: {
        send(message) {
          messages.push(message);
        },
      },
    },
  };
  plugin.hotUpdate.call(context, {
    file: fileURLToPath(new URL("layouts/docs/layout-topnav.html", root)),
  });
  assert.deepEqual(messages, [{ type: "full-reload", path: "/layout-topnav.html" }]);
  plugin.hotUpdate.call(context, { file: fileURLToPath(new URL("../styles/showcase.css", root)) });
  assert.equal(messages.length, 1);
});
