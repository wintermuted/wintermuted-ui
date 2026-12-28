import { after, test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import { createServer } from "vite";

const root = new URL("../", import.meta.url);
const directory = "packages/storybook/src/css-only/";
const server = await createServer({
  root: fileURLToPath(root),
  configFile: false,
  server: { middlewareMode: true, watch: null },
  oxc: { jsx: { runtime: "automatic" } },
});
after(() => server.close());
const stories = await Promise.all(
  ["Tags", "EmptyState", "CodeBlock"].map(async (name) => ({
    name,
    module: await server.ssrLoadModule(`/${directory}${name}.stories.tsx`),
    source: await readFile(new URL(`${directory}${name}.stories.tsx`, root), "utf8"),
  })),
);

test("CSS catalog stays separate from public React stories and uses canonical selectors", async () => {
  const main = await readFile(new URL("packages/storybook/.storybook/main.ts", root), "utf8");
  const preview = await readFile(
    new URL("packages/storybook/.storybook/preview.tsx", root),
    "utf8",
  );
  assert.ok(main.includes("../src/css-only/**/*.stories.tsx"));
  assert.ok(main.includes("../src/stories/**/*.stories.tsx"));
  assert.ok(preview.includes('import "@wintermuted/ui-theme/index.css"'));
  const manifest = JSON.parse(
    await readFile(new URL("packages/ui-theme/package.json", root), "utf8"),
  );
  const publicStories = await readdir(new URL("packages/storybook/src/stories/", root));
  for (const { name, source, module } of stories) {
    assert.ok(!publicStories.includes(`${name}.stories.tsx`));
    assert.match(module.default.id, /^css-/);
    assert.match(module.default.title, /^CSS-only\//);
    assert.doesNotMatch(
      source,
      /from ["']@wintermuted\/ui-react|<style|import\s+["'][^"']*showcase\.js|dangerouslySetInnerHTML/,
    );
    const stylesheet = { Tags: "tag", EmptyState: "empty-state", CodeBlock: "code-block" }[name];
    assert.ok(manifest.exports[`./styles/components/${stylesheet}.css`]);
    const css = await readFile(
      new URL(`packages/ui-theme/styles/components/${stylesheet}.css`, root),
      "utf8",
    );
    const classes = [...source.matchAll(/className="([^"]+)"/g)].flatMap(([, value]) =>
      value.split(" "),
    );
    for (const selector of classes.filter((value) => !value.startsWith("wm-btn"))) {
      assert.ok(css.includes(`.${selector}`), `${name}: ${selector} is owned by canonical CSS`);
    }
  }
});

test("CSS stories render native semantic HTML, safe code text and real recovery controls", () => {
  for (const { module } of stories) {
    for (const [name, story] of Object.entries(module).filter(([name]) => name !== "default")) {
      const render = story.render ?? module.default.render;
      const dom = new JSDOM(
        renderToStaticMarkup(
          createElement(render, {
            ...module.default.args,
            ...story.args,
          }),
        ),
      );
      try {
        const document = dom.window.document;
        for (const link of document.querySelectorAll("a")) {
          assert.ok(link.textContent.trim());
          assert.match(link.getAttribute("href"), /^\.\.\/showcase\/(tags|feedback)\.html$/);
          const href = link.getAttribute("href");
          assert.equal(
            new URL(href, "https://example.test/previews/pr-7/storybook/iframe.html").pathname,
            `/previews/pr-7/showcase/${href.split("/").at(-1)}`,
          );
        }
        for (const section of document.querySelectorAll(".wm-empty-state")) {
          assert.ok(document.getElementById(section.getAttribute("aria-labelledby")));
          assert.ok(section.querySelector("p").textContent.trim());
        }
        if (name === "NoResults") {
          assert.equal(
            document.querySelector('label[for="empty-state-query"]').textContent,
            "Document search",
          );
          assert.equal(document.querySelector("button").type, "reset");
          assert.equal(document.querySelector('[role="status"]').textContent, "0 documents found");
        }
        if (module.default.id === "css-code-block") {
          assert.equal(
            document.querySelector("pre code").textContent,
            story.args?.source ?? module.default.args.source,
          );
          assert.equal(
            document.querySelector("pre code").children.length,
            0,
            "Code must be escaped text, not executable HTML",
          );
          assert.equal(document.querySelector("button").getAttribute("aria-label"), "Copy code");
          assert.ok(document.querySelector('[role="status"]'));
        }
      } finally {
        dom.window.close();
      }
    }
  }
});
