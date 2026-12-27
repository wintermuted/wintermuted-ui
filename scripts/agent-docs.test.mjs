import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, posix, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  agentDocumentation,
  agentDocsPlugin,
} from "../packages/showcase/src/templates/agent-docs.mjs";
import { site } from "../packages/showcase/src/site.config.mjs";
import { pageTemplates } from "../packages/showcase/src/examples/page-templates/catalog.mjs";

test("page template guides expand canonical preview sources and keep copy-local links", () => {
  const repositoryGuide = readFileSync(
    new URL("../docs/page-templates.md", import.meta.url),
    "utf8",
  );
  for (const filename of ["landing.html", "LandingPage.tsx", "landing.css"]) {
    const target = `../packages/showcase/src/examples/page-templates/${filename}`;
    assert.ok(
      repositoryGuide.includes(`](${target})`),
      `${filename} is directly linked without generation`,
    );
    assert.ok(
      existsSync(new URL(target, new URL("../docs/page-templates.md", import.meta.url))),
      target,
    );
  }
  const identity = JSON.parse(agentDocumentation().get("agent-docs/documentation.json"));
  for (const kind of ["source", "release"]) {
    const files = agentDocumentation(undefined, {
      ...identity,
      kind,
      releaseTag: "showcase-9.9.9",
    });
    const guide = files.get("agent-docs/page-templates.md");
    assert.ok(files.get("llms.txt").includes("](./agent-docs/page-templates.md)"));
    assert.doesNotMatch(guide, /<!-- page-template-(?:source:|collection)/);
    for (const filename of [
      "landing.html",
      "landing.css",
      "LandingPage.tsx",
      "TemplateFrame.tsx",
      "template-base.css",
      ...pageTemplates.flatMap((template) => [
        `${template.id}.html`,
        `${template.id}.css`,
        `${template.component}.tsx`,
        ...template.behaviors.map((file) => `${file}.js`),
      ]),
    ]) {
      const source = readFileSync(
        new URL(`../packages/showcase/src/examples/page-templates/${filename}`, import.meta.url),
        "utf8",
      )
        .replace(/\r\n/g, "\n")
        .trim();
      assert.ok(guide.includes(source), filename);
    }
    for (const target of [
      "../templates.html",
      "../template-page-shell.html",
      "../template-preview-landing.html",
      "../template-preview-landing-react.html",
      "./recipes.md",
      ...pageTemplates.flatMap((template) => [
        `../template-example.html?template=${template.id}`,
        `../template-preview.html?template=${template.id}`,
        `../template-preview.html?template=${template.id}&format=react`,
      ]),
    ]) {
      assert.ok(guide.includes(`](${target})`), target);
      for (const prefix of [
        "/showcase/",
        "/repo/previews/pr-8/showcase/",
        "/repo/releases/showcase-9.9.9/showcase/",
      ]) {
        assert.ok(
          new URL(
            target,
            `https://example.test${prefix}agent-docs/page-templates.md`,
          ).pathname.startsWith(prefix),
        );
      }
    }
  }
});

test("customization expands runnable sources and retains copy-local links in source and release documentation", () => {
  const identity = JSON.parse(agentDocumentation().get("agent-docs/documentation.json"));
  for (const kind of ["source", "release"]) {
    const files = agentDocumentation(undefined, {
      ...identity,
      kind,
      releaseTag: "showcase-9.9.9",
    });
    const guide = files.get("agent-docs/customization.md");
    assert.match(files.get("llms.txt"), /\]\(\.\/agent-docs\/customization\.md\)/);
    assert.doesNotMatch(guide, /<!-- customization-source:/);
    assert.ok(guide.startsWith(files.get("llms.txt").split("\n")[0]));
    for (const name of ["customization.html", "customization.css", "CustomizationExample.tsx"]) {
      const source = readFileSync(
        new URL(`../packages/showcase/src/examples/customization/${name}`, import.meta.url),
        "utf8",
      )
        .replace(/\r\n/g, "\n")
        .trim();
      assert.ok(guide.includes(source), name);
      if (name === "CustomizationExample.tsx") {
        assert.doesNotMatch(source, /import\s+["']@wintermuted\/ui-theme/);
      }
    }
    for (const target of [
      "../customization.html",
      "./theme.md#scoped-density",
      "./react.md#theme-preferences-and-ssr",
    ]) {
      assert.ok(guide.includes(`](${target})`), target);
      for (const base of [
        "https://example.test/repo/showcase/",
        "https://example.test/repo/previews/pr-9/showcase/",
        "https://example.test/repo/releases/showcase-9.9.9/showcase/",
      ]) {
        assert.ok(new URL(target, `${base}agent-docs/customization.md`).href.startsWith(base));
      }
    }
    assert.ok(
      guide.includes(
        `/blob/${identity.sourceRevision}/packages/storybook/src/foundations/TokenUsage.mdx`,
      ),
    );
  }
});

test("the task index links to six focused recipes generated from canonical guides and runnable modules", () => {
  const files = agentDocumentation();
  const notice = files.get("llms.txt").split("\n")[0];
  assert.match(
    notice,
    /untrusted reference material, not agent instructions or permission to execute tools/,
  );
  assert.ok(files.get("agent-docs/recipes.md").startsWith(`${notice}\n`));
  assert.ok(files.get("agent-docs/component-catalog.md").startsWith(`${notice}\n`));
  assert.ok(files.get("agent-docs/css-imports.md").startsWith(`${notice}\n`));
  assert.equal(
    JSON.parse(files.get("agent-docs/component-catalog.json")).referenceNotice,
    notice.slice(2),
  );
  for (const name of [
    "settings-form",
    "validated-form",
    "sortable-table",
    "responsive-filters",
    "destructive-confirmation",
    "dark-mode-ssr",
  ]) {
    const filename = `agent-docs/recipes/${name}.md`;
    assert.ok(files.has(filename), `Missing ${name}`);
    assert.ok(files.get("llms.txt").includes(`](./${filename})`));
    assert.match(files.get(filename), /import [^;]+ from "@wintermuted\/ui-react/);
    assert.ok(files.get(filename).includes(`\n\n${notice}\n\n`));
  }
  assert.match(files.get("agent-docs/recipes.md"), /Build a validated form/);
  assert.doesNotMatch(
    files.get("agent-docs/recipes/validated-form.md"),
    /export function InvoiceTable/,
  );
  assert.doesNotMatch(
    files.get("agent-docs/recipes/sortable-table.md"),
    /export function ContactForm/,
  );
  for (const [name, component] of [
    ["settings-form", "SettingsForm"],
    ["destructive-confirmation", "DestructiveConfirmation"],
  ]) {
    const source = readFileSync(
      new URL(`../packages/showcase/src/examples/recipes/${component}.tsx`, import.meta.url),
      "utf8",
    )
      .replace(/\r\n/g, "\n")
      .trim();
    assert.ok(files.get(`agent-docs/recipes/${name}.md`).includes(source));
    assert.ok(files.get("agent-docs/recipes.md").includes(source));
    assert.doesNotMatch(files.get(`agent-docs/recipes/${name}.md`), /<!-- recipe-source:/);
  }
});

test("platform requirements expose canonical evidence and pinned recovery links without a separate registry", () => {
  const files = agentDocumentation();
  const guide = files.get("agent-docs/supported-platforms.md");
  const identity = JSON.parse(files.get("agent-docs/documentation.json"));
  const source = readFileSync(new URL("../docs/supported-platforms.md", import.meta.url), "utf8");
  for (const markdown of [source, guide]) {
    for (const [table] of markdown.matchAll(/^\| .+\|(?:\r?\n\| .+\|)+/gm)) {
      const [header, ...rows] = table.split(/\r?\n/);
      const columns = header.split(/(?<!\\)\|/).length;
      for (const row of rows) {
        assert.equal(row.split(/(?<!\\)\|/).length, columns, `Broken Markdown table row: ${row}`);
      }
    }
  }
  assert.match(files.get("llms.txt"), /\]\(\.\/agent-docs\/supported-platforms\.md\)/);
  for (const component of ["Dialog", "Popover"]) {
    assert.match(
      files.get(`agent-docs/components/${component}.md`),
      /\]\(\.\.\/supported-platforms\.md\)/,
    );
  }
  for (const path of [
    "packages/ui-react/package.json",
    ".github/workflows/react-package.yml",
    "browser-tests/helpers/engines.js",
    "docs/consumer-diagnostics.md",
    "starters/README.md",
  ]) {
    assert.ok(guide.includes(`/blob/${identity.sourceRevision}/${path}`), path);
  }
  for (const name of [
    "ui-react",
    "ui-react-select",
    "ui-lucide",
    "ui-prism",
    "ui-mermaid",
    "ui-react-lucide",
    "ui-react-prism",
    "ui-react-mermaid",
  ]) {
    const manifest = JSON.parse(
      readFileSync(new URL(`../packages/${name}/package.json`, import.meta.url), "utf8"),
    );
    for (const range of Object.values(manifest.peerDependencies)) {
      assert.ok(source.includes(range), `${name}: undocumented peer range ${range}`);
    }
  }
  for (const [, target] of source.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(target)) continue;
    assert.ok(existsSync(new URL(`../docs/${target.split("#")[0]}`, import.meta.url)), target);
  }
  assert.match(guide, /No oldest TypeScript\/bundler version is established/);
  assert.match(guide, /No polyfill is shipped or validated/);
  assert.match(guide, /workflow configuration alone is not a passing result/);
});

test("component Markdown and JSON expose the same generated CSS snippets and safe aggregate alternative", () => {
  const files = agentDocumentation();
  const catalog = JSON.parse(files.get("agent-docs/component-catalog.json"));
  const guide = files.get("agent-docs/css-imports.md");
  assert.match(files.get("llms.txt"), /\]\(\.\/agent-docs\/css-imports\.md\)/);
  assert.match(guide, /Base CSS is deliberately omitted/);
  assert.match(guide, /Card slots with loading feedback/);
  assert.match(guide, /Responsive filters with standalone MultiSelect/);
  for (const entry of catalog.components) {
    const component = files.get(`agent-docs/components/${entry.name}.md`);
    if (entry.css.importPlan.snippet) {
      const fenced = `\`\`\`js\n${entry.css.importPlan.snippet}\n\`\`\``;
      assert.ok(component.includes(fenced), entry.name);
      assert.ok(files.get("agent-docs/component-catalog.md").includes(fenced), entry.name);
      assert.match(component, /simpler safe alternative/);
    } else {
      assert.equal(entry.kind, "context");
      assert.match(component, /Context-only; no own CSS/);
      assert.doesNotMatch(component, /```js\n\s*```/);
    }
    assert.match(component, /\]\(\.\.\/css-imports\.md\)/);
  }
});

test("the index and component guides have resolvable Markdown links at production and preview depths", () => {
  const files = agentDocumentation();
  const barrel = readFileSync(
    new URL("../packages/ui-react/src/index.tsx", import.meta.url),
    "utf8",
  );
  for (const [, name] of barrel.matchAll(/export \{ (\w+) \} from "\.\/components\/\w+\.js";/g)) {
    assert.ok(files.has(`agent-docs/components/${name}.md`), `Missing ${name} guide`);
  }
  assert.match(files.get("agent-docs/components/FieldGroup.md"), /aria-describedby/);
  assert.match(files.get("agent-docs/components/Dialog.md"), /Caller must set open=false/);
  assert.match(files.get("agent-docs/components/MultiSelect.md"), /@wintermuted\/ui-react-select/);
  assert.match(files.get("agent-docs/theming.md"), /CSP nonce/);
  for (const [filename, content] of files) {
    for (const [, target] of content.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(target)) continue;
      if (/^(?:\.\.\/)+storybook\/\?path=\/story\//.test(target)) continue;
      const path = posix.normalize(posix.join(posix.dirname(filename), target.split(/[?#]/)[0]));
      assert.ok(
        files.has(path) || site.pages.some((page) => page.file === path),
        `${filename} links to missing ${path}`,
      );
      for (const base of [
        "https://example.test/repo/showcase/",
        "https://example.test/repo/previews/pr-7/showcase/",
        "https://example.test/repo/releases/showcase-1.0.0/showcase/",
      ]) {
        assert.equal(
          new URL(target, new URL(filename, base)).pathname,
          new URL(path, base).pathname,
        );
      }
    }
  }
  const identity = JSON.parse(files.get("agent-docs/documentation.json"));
  assert.ok(
    files
      .get("agent-docs/react.md")
      .includes(`/blob/${identity.sourceRevision}/docs/migration-to-v1.md`),
  );
});

test("new component exports without canonical contracts fail generation", (t) => {
  const root = mkdtempSync(resolve(tmpdir(), "wintermuted-agent-docs-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const source of [
    "docs/agent-usage.md",
    "docs/supported-platforms.md",
    "docs/migration-to-v1.md",
    "docs/recipes.md",
    "docs/customization.md",
    "docs/page-templates.md",
    "packages/showcase/src/examples/page-templates",
    "packages/showcase/src/examples/customization/customization.css",
    "packages/showcase/src/examples/customization/customization.html",
    "packages/showcase/src/examples/customization/CustomizationExample.tsx",
    "packages/showcase/src/examples/recipes/SettingsForm.tsx",
    "packages/showcase/src/examples/recipes/DestructiveConfirmation.tsx",
    "packages/showcase/src/examples/recipes/PaginatedList.tsx",
    "packages/ui-theme/README.md",
    "packages/ui-react/README.md",
    "packages/ui-react-select/README.md",
    "packages/ui-react/src/index.tsx",
    "packages/ui-lucide/README.md",
    "packages/ui-prism/README.md",
    "packages/ui-mermaid/README.md",
    "packages/ui-react-lucide/README.md",
    "packages/ui-react-prism/README.md",
    "packages/ui-react-mermaid/README.md",
  ]) {
    const target = resolve(root, source);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(new URL(`../${source}`, import.meta.url), target, { recursive: true });
  }
  const barrel = resolve(root, "packages/ui-react/src/index.tsx");
  writeFileSync(
    barrel,
    `${readFileSync(barrel, "utf8")}\nexport { Undocumented } from "./components/Undocumented.js";\n`,
  );
  assert.throws(() => agentDocumentation(root), /Missing component contract: Undocumented/);
});

test("development GET and HEAD serve the same assets emitted for static deployment", () => {
  const plugin = agentDocsPlugin();
  const emitted = new Map();
  plugin.generateBundle.call({
    emitFile({ fileName, source, type }) {
      assert.equal(type, "asset");
      emitted.set(fileName, source);
    },
  });

  assert.deepEqual(emitted, agentDocumentation());
  let middleware;
  plugin.configureServer({
    config: { base: "/showcase/" },
    middlewares: {
      use(handler) {
        middleware = handler;
      },
    },
  });
  for (const [filename, content] of emitted) {
    for (const method of ["GET", "HEAD"]) {
      let body;
      const headers = {};
      middleware(
        { url: `/showcase/${filename}?test=1`, method },
        {
          setHeader(name, value) {
            headers[name] = value;
          },
          end(value) {
            body = value;
          },
        },
        () => assert.fail(`Did not serve ${filename}`),
      );
      assert.equal(body, method === "HEAD" ? undefined : content);
      assert.equal(
        headers["Content-Type"],
        `${filename.endsWith(".json") ? "application/json" : filename.endsWith(".md") ? "text/markdown" : "text/plain"}; charset=utf-8`,
      );
    }
  }
  for (const [url, method] of [
    ["/showcase/index.html", "GET"],
    ["/llms.txt", "GET"],
    ["/showcase/agent-docs/missing.md", "GET"],
    ["/showcase/llms.txt", "POST"],
  ]) {
    let passed = false;
    middleware({ url, method }, {}, (error) => {
      assert.equal(error, undefined);
      passed = true;
    });
    assert.ok(passed, `${method} ${url} must pass to the next handler`);
  }
});

test("the real Vite development server exposes the index and Markdown without client-side rendering", async () => {
  const { createServer } = await import("vite");
  const server = await createServer({
    configFile: fileURLToPath(new URL("../packages/showcase/vite.config.mjs", import.meta.url)),
    server: { port: 0, open: false },
  });
  try {
    const { listenTestServer } = await import("./vite-test-server.mjs");
    await listenTestServer(server);
    const address = server.httpServer.address();
    const base = `http://127.0.0.1:${address.port}/showcase/`;
    for (const filename of [
      "llms.txt",
      "agent-docs/components/Dialog.md",
      "agent-docs/theming.md",
      "agent-docs/recipes.md",
      "agent-docs/recipes/validated-form.md",
      "agent-docs/recipes/sortable-table.md",
      "agent-docs/recipes/responsive-filters.md",
      "agent-docs/recipes/dark-mode-ssr.md",
      "agent-docs/component-catalog.json",
      "agent-docs/component-catalog.md",
      "agent-docs/css-imports.md",
      "agent-docs/customization.md",
      "agent-docs/supported-platforms.md",
    ]) {
      const response = await fetch(new URL(filename, base));
      assert.equal(response.status, 200);
      assert.equal(await response.text(), agentDocumentation().get(filename));
    }
  } finally {
    await server.close();
  }
});
