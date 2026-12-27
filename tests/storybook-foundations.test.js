import { after, test } from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import mdxLoader from "@storybook/addon-docs/mdx-loader";

const root = new URL("../", import.meta.url);
const foundations = new URL("packages/storybook/src/foundations/", root);
const pages = [
  ["SemanticColors.mdx", "semantic-colors"],
  ["Typography.mdx", "typography"],
  ["Spacing.mdx", "spacing"],
  ["Density.mdx", "density"],
  ["TokenUsage.mdx", "token-usage"],
];
const server = await createServer({
  root: fileURLToPath(root),
  configFile: false,
  server: { middlewareMode: true, watch: null },
  oxc: { jsx: { runtime: "automatic" } },
});
after(() => server.close());
const catalog = await server.ssrLoadModule("/packages/storybook/src/foundations/TokenCatalog.tsx");

test("foundation pages compile with the native Docs loader and preserve local links", async () => {
  const ids = new Set(pages.map(([, slug]) => `foundations-${slug}--docs`));
  for (const [file, slug] of pages) {
    const source = await readFile(new URL(file, foundations), "utf8");
    const compiled = await new Promise((resolve, reject) => {
      mdxLoader.call(
        {
          resourcePath: fileURLToPath(new URL(file, foundations)),
          getOptions: () => ({}),
          async: () => (error, code) => (error ? reject(error) : resolve(code)),
        },
        source,
      );
    });
    assert.match(compiled, /export default/);
    const title = /<Meta title="([^"]+)"/.exec(source)?.[1];
    assert.equal(
      title.toLowerCase().replaceAll("/", "-").replaceAll(" ", "-"),
      `foundations-${slug}`,
    );
    for (const [, id] of source.matchAll(/\?path=\/docs\/([\w-]+)/g)) assert.ok(ids.has(id), id);
    for (const [, href] of source.matchAll(/href="(\.\/\?path=\/docs\/[^"]+)" target="_parent"/g)) {
      assert.equal(
        new URL(href, "https://example.test/storybook/iframe.html").pathname,
        "/storybook/",
      );
    }
    for (const [, link] of source.matchAll(/href="(\.\.\/showcase\/[^"]+)"/g)) {
      const production = new URL(link, "https://example.test/wintermuted-ui/storybook/");
      const preview = new URL(link, "https://example.test/wintermuted-ui/previews/pr-1/storybook/");
      assert.equal(
        preview.pathname,
        production.pathname.replace("/wintermuted-ui/", "/wintermuted-ui/previews/pr-1/"),
      );
      const config = await readFile(new URL("packages/showcase/src/site.config.mjs", root), "utf8");
      assert.ok(config.includes(`file: "${link.split("/").at(-1)}"`), link);
    }
    for (const [, dependency] of source.matchAll(/from "(\.[^"]+)"/g)) {
      await access(new URL(`${dependency}.tsx`, foundations));
    }
  }
  const main = await readFile(new URL("packages/storybook/.storybook/main.ts", root), "utf8");
  assert.ok(main.includes("../src/foundations/**/*.mdx"));
  assert.ok(main.includes("../src/foundations/**/*.stories.tsx"));
});

test("token declarations track canonical CSS and dark inheritance without a value copy", async () => {
  const css = await readFile(new URL("packages/ui-theme/styles/tokens.css", root), "utf8");
  assert.equal(catalog.tokenCss, css);
  assert.equal(
    catalog.baseCss,
    await readFile(new URL("packages/ui-theme/styles/base.css", root), "utf8"),
  );
  assert.deepEqual(catalog.darkTokens, {
    ...catalog.lightTokens,
    ...catalog.readTokenRule(css, '[data-theme="dark"]'),
  });
  assert.equal(catalog.darkTokens["--wm-space-4"], catalog.lightTokens["--wm-space-4"]);
  const changed = css.replace(/(--wm-space-4:\s*)[^;]+;/, "$19rem;");
  assert.equal(catalog.readTokenRule(changed, ":root")["--wm-space-4"], "9rem");
  assert.throws(() => catalog.readTokenRule(css, '[data-density="missing"]'), /Missing canonical/);
  assert.throws(
    () => catalog.readTokenRule(":root {}", ":root"),
    /Missing canonical|Empty canonical/,
  );
});

test("catalogs display real values, density resets and accessible token row headers", () => {
  for (const kind of ["colors", "typography", "spacing", "density"]) {
    const dom = new JSDOM(renderToStaticMarkup(createElement(catalog.TokenCatalog, { kind })));
    try {
      const rows = [...dom.window.document.querySelectorAll("tbody tr")];
      assert.ok(rows.length > 0);
      for (const row of rows) {
        const name = row.querySelector('th[scope="row"] code').textContent;
        const cells = [...row.querySelectorAll("td")];
        const expected =
          kind === "density"
            ? ["default", "compact", "comfortable"].map(
                (preset) => catalog.densityTokens[preset][name],
              )
            : kind === "colors"
              ? [catalog.lightTokens[name], catalog.darkTokens[name]]
              : [catalog.lightTokens[name]];
        assert.deepEqual(
          cells.map((cell) => cell.querySelector("code").textContent),
          expected.map((value) => value.replaceAll("\r\n", "\n")),
        );
        if (kind === "density" && expected[0] === "initial")
          assert.match(cells[0].textContent, /component fallback/);
      }
      if (kind === "colors")
        assert.ok(rows.some((row) => row.textContent.includes("--wm-color-warning-text")));
      if (kind === "spacing")
        assert.equal(
          rows.length,
          Object.keys(catalog.lightTokens).filter((name) => name.startsWith("--wm-space-")).length,
        );
    } finally {
      dom.window.close();
    }
  }
});

test("density Docs reuse existing scoped stories and typography uses an isolated native Canvas", async () => {
  const density = await readFile(new URL("Density.mdx", foundations), "utf8");
  const typography = (await readFile(new URL("Typography.mdx", foundations), "utf8")).replace(
    /\s+/g,
    " ",
  );
  const stories = await readFile(
    new URL("packages/storybook/src/stories/Table.stories.tsx", root),
    "utf8",
  );
  for (const name of ["DefaultDensity", "CompactDensity", "ComfortableDensity"]) {
    assert.ok(density.includes(`<Canvas of={TableStories.${name}}`));
    assert.ok(stories.includes(`export const ${name}`));
  }
  assert.equal((density.match(/meta=\{TableStories\}/g) ?? []).length, 3);
  assert.ok(typography.includes("<Canvas of={Examples.Typography}"));
  assert.ok(typography.includes("meta={Examples} story={{ inline: false"));
  assert.ok(typography.includes("<Canvas of={Examples.DarkTypography}"));
  const examples = await readFile(new URL("FoundationExamples.stories.tsx", foundations), "utf8");
  assert.ok(examples.includes('"!autodocs", "!dev"'));
  assert.ok(examples.includes('globals: { theme: "light" }'));
  assert.ok(examples.includes('globals: { theme: "dark" }'));
});
