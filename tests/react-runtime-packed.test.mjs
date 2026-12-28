import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { build, preview } from "vite";
import { reactRuntimeProjects, runtimeProjects } from "../scripts/public-packages.mjs";
import { transferSizes, formatSize } from "../scripts/package-sizes.mjs";

const require = createRequire(import.meta.url);
const reactVersion = require("react/package.json").version;
const typeVersions = Object.fromEntries(
  ["react", "react-dom"].map((name) => [
    `@types/${name}`,
    require(`@types/${name}/package.json`).version,
  ]),
);

for (const bundled of [false, true]) {
  test(
    `packed React runtimes ${bundled ? "bundle vendors without their installations" : "use external vendor peers"}`,
    { timeout: 240000 },
    async () => {
      // Compiled packages come from CI. Only this isolated consumer is built here.
      const work = mkdtempSync(join(tmpdir(), "wm-react-runtime-"));
      let browser, server;
      try {
        const dependencies = { react: reactVersion, "react-dom": reactVersion, ...typeVersions };
        for (const project of [
          ...reactRuntimeProjects,
          ...(!bundled ? ["ui-theme", ...runtimeProjects] : []),
        ]) {
          const source =
            project === "ui-theme" ? `packages/${project}` : `dist/packages/${project}`;
          assert.ok(existsSync(join(source, "package.json")), `Missing CI-built ${project}`);
          const [packed] = JSON.parse(
            execFileSync("npm", ["pack", `./${source}`, "--json", "--pack-destination", work], {
              encoding: "utf8",
            }),
          );
          assert.ok(
            !packed.files.some((file) => /\.tsx?$/.test(file.path) && !file.path.endsWith(".d.ts")),
          );
          dependencies[`@wintermuted/${project}`] = `file:${join(work, packed.filename)}`;
        }
        writeFileSync(
          join(work, "package.json"),
          JSON.stringify({ private: true, type: "module", dependencies }),
        );
        execFileSync("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund"], {
          cwd: work,
          stdio: "inherit",
        });
        if (bundled) {
          for (const name of [
            "lucide",
            "prismjs",
            "mermaid",
            ...runtimeProjects.map((project) => `@wintermuted/${project}`),
          ]) {
            assert.equal(
              existsSync(join(work, "node_modules", name)),
              false,
              `${name} leaked into bundled-only install`,
            );
          }
        }
        for (const project of reactRuntimeProjects) {
          const root = join(work, "node_modules/@wintermuted", project);
          const module = await import(
            pathToFileURL(join(root, bundled ? "bundled/index.js" : "src/index.js")).href
          );
          assert.ok(Object.keys(module).length > 0, `${project} must import without a browser`);
          assert.ok(readFileSync(join(root, "bundled/licenses/NOTICES.txt"), "utf8").length > 100);
          const sizes = transferSizes(readFileSync(join(root, "bundled/index.js")));
          console.log(
            `${project} vendor-inclusive ESM: ${formatSize(sizes.raw)} raw; ${formatSize(sizes.gzip)} gzip`,
          );
        }
        const suffix = bundled ? "/bundled" : "";
        const app = `
        import {createElement as h, useState} from "react";
        import {LucideIcon, icons} from "@wintermuted/ui-react-lucide${suffix}";
        import {PrismCodeBlock} from "@wintermuted/ui-react-prism${suffix}";
        import {MermaidDiagram} from "@wintermuted/ui-react-mermaid${suffix}";
        export function App() {
          const [changed, setChanged] = useState(false);
          return h("main", null,
            h("h1", null, "Optional React runtimes"),
            h("button", {onClick:()=>setChanged(!changed)}, "Update"),
            h(LucideIcon, {icon: changed ? icons.Moon : icons.Sun, "aria-label":"Appearance"}),
            h(PrismCodeBlock, {language:"javascript", source: changed ? "let next = 7;" : "const answer = 42;"}),
            h(MermaidDiagram, {label:"Pipeline", theme:changed ? "dark" : "light",
              source: changed ? "flowchart LR\\n Updated --> Ready" : "flowchart LR\\n Source --> Package"}));
        }
      `;
        writeFileSync(join(work, "app.mjs"), app);
        const { App } = await import(pathToFileURL(join(work, "app.mjs")).href);
        const consumerRequire = createRequire(join(work, "package.json"));
        const { createElement } = consumerRequire("react");
        const { renderToString } = consumerRequire("react-dom/server");
        const markup = renderToString(createElement(App));
        assert.match(markup, /const answer = 42/);
        assert.match(markup, /Source/);
        writeFileSync(
          join(work, "consumer.tsx"),
          `
        import {LucideIcon, icons} from "@wintermuted/ui-react-lucide${suffix}";
        import {PrismCodeBlock} from "@wintermuted/ui-react-prism${suffix}";
        import {MermaidDiagram} from "@wintermuted/ui-react-mermaid${suffix}";
        const icon = <LucideIcon icon={icons.Sun} aria-label="Day" />;
        const code = <PrismCodeBlock source="const n = 1;" language="javascript" />;
        const diagram = <MermaidDiagram label="Pipeline" source="flowchart LR\\n A-->B" theme="dark" />;
        // @ts-expect-error The diagram must have an accessible name.
        const missingName = <MermaidDiagram source="graph LR\\n A-->B" />;
        // @ts-expect-error Only the resolved light/dark theme contract is accepted.
        const wrongTheme = <MermaidDiagram source="graph LR\\n A-->B" label="Bad" theme="default" />;
      `,
        );
        const tsManifest = require.resolve("typescript/package.json");
        const compiler = resolve(
          dirname(tsManifest),
          JSON.parse(readFileSync(tsManifest, "utf8")).bin.tsc,
        );
        for (const resolution of ["NodeNext", "bundler"]) {
          execFileSync(
            process.execPath,
            [
              compiler,
              "--noEmit",
              "--strict",
              "--target",
              "ES2022",
              "--jsx",
              "react-jsx",
              "--module",
              resolution === "NodeNext" ? "NodeNext" : "ESNext",
              "--moduleResolution",
              resolution,
              join(work, "consumer.tsx"),
            ],
            { cwd: work, stdio: "inherit" },
          );
        }
        writeFileSync(
          join(work, "index.html"),
          `<!doctype html><html lang="en"><meta charset="utf-8"><title>React runtimes</title>
        <div id="root">${markup}</div><script type="module" src="./entry.mjs"></script></html>`,
        );
        writeFileSync(
          join(work, "entry.mjs"),
          `
        import "@wintermuted/ui-react-prism/styles/prism.css";
        import {createElement} from "react";
        import {hydrateRoot} from "react-dom/client";
        import {App} from "./app.mjs";
        hydrateRoot(document.getElementById("root"), createElement(App));
      `,
        );
        await build({ configFile: false, root: work, logLevel: "warn", build: { outDir: "site" } });
        server = await preview({
          configFile: false,
          root: work,
          build: { outDir: "site" },
          preview: { host: "127.0.0.1", port: 0 },
        });
        browser = await chromium.launch();
        const page = await browser.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("console", (message) => {
          if (message.type() === "error") errors.push(message.text());
        });
        await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
        await page.locator('figure[aria-busy="false"] svg').waitFor();
        await page.locator("code .token.keyword").waitFor();
        const initial = await page.getByRole("img", { name: "Appearance" }).innerHTML();
        await page.getByRole("button", { name: "Update" }).click();
        await page.locator('figure[aria-busy="false"]').filter({ hasText: "Updated" }).waitFor();
        assert.notEqual(await page.getByRole("img", { name: "Appearance" }).innerHTML(), initial);
        assert.equal(await page.locator("code").textContent(), "let next = 7;");
        assert.equal(await page.getByRole("alert").count(), 0);
        assert.deepEqual(errors, [], "SSR hydration and browser updates must not log errors");
      } finally {
        await browser?.close();
        if (server) await new Promise((resolve) => server.httpServer.close(resolve));
        rmSync(work, { recursive: true, force: true });
      }
    },
  );
}
