import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright";
import { build } from "vite";
import { runtimeProjects } from "../scripts/public-packages.mjs";
import { transferSizes, formatSize } from "../scripts/package-sizes.mjs";

test(
  "packed runtime adapters expose SSR-safe ESM, declarations and self-contained classic scripts",
  { timeout: 180000 },
  async () => {
    // CI builds only the isolated consumer here, never the source packages.
    const work = mkdtempSync(join(tmpdir(), "wm-runtime-consumer-"));
    const npm = (args) =>
      execFileSync("npm", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
    let browser, server;
    try {
      const dependencies = {};
      for (const project of ["ui-theme", ...runtimeProjects]) {
        const source = project === "ui-theme" ? `packages/${project}` : `dist/packages/${project}`;
        assert.ok(existsSync(join(source, "package.json")), `Missing CI-built ${project}`);
        const [packed] = JSON.parse(
          npm(["pack", `./${source}`, "--json", "--pack-destination", work]),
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
      for (const project of runtimeProjects) {
        const root = join(work, "node_modules/@wintermuted", project);
        await import(pathToFileURL(join(root, "src/index.js")).href);
        assert.ok(readFileSync(join(root, "standalone/licenses/NOTICES.txt"), "utf8").length > 100);
        const size = transferSizes(readFileSync(join(root, "standalone/global.js")));
        console.log(
          `${project} standalone: ${formatSize(size.raw)} raw; ${formatSize(size.gzip)} gzip; ${formatSize(size.brotli)} brotli`,
        );
        const adapter = transferSizes(readFileSync(join(root, "src/index.js")));
        console.log(
          `${project} ESM adapter (vendor external): ${formatSize(adapter.raw)} raw; ${formatSize(adapter.gzip)} gzip`,
        );
      }
      for (const peer of ["react", "react-dom", "react-select"]) {
        assert.equal(
          existsSync(join(work, "node_modules", peer)),
          false,
          `${peer} leaked into framework-neutral consumer`,
        );
      }
      const pageRoot = join(work, "preview/pr-123");
      mkdirSync(pageRoot, { recursive: true });
      writeFileSync(
        join(work, "consumer.mts"),
        `
      import { Sun } from "lucide";
      import { enhanceIcons, type IconRegistry } from "@wintermuted/ui-lucide";
      import { initPrism, type Grammar, type PrismHighlighter } from "@wintermuted/ui-prism";
      import { createMermaidRenderer } from "@wintermuted/ui-mermaid";
      const registry: IconRegistry = { Sun };
      enhanceIcons(document, registry);
      const grammar: Grammar = { number: /TASK-\\d+/ };
      const highlighter: PrismHighlighter = await initPrism();
      highlighter.registerLanguage("ticket", grammar);
      highlighter.highlight("TASK-1", "ticket");
      const renderer = createMermaidRenderer({ theme: "dark" });
      await renderer.render(document.body, { source: "flowchart LR\\nA-->B", theme: "light" });
      // @ts-expect-error Only the documented light/dark theme contract is accepted.
      createMermaidRenderer({ theme: "default" });
    `,
      );
      const typescriptManifest = createRequire(import.meta.url).resolve("typescript/package.json");
      execFileSync(
        process.execPath,
        [
          resolve(
            typescriptManifest,
            "..",
            JSON.parse(readFileSync(typescriptManifest, "utf8")).bin.tsc,
          ),
          "--noEmit",
          "--strict",
          "--target",
          "ES2022",
          "--module",
          "NodeNext",
          "--moduleResolution",
          "NodeNext",
          join(work, "consumer.mts"),
        ],
        { cwd: work, stdio: "inherit" },
      );
      writeFileSync(
        join(work, "consumer.mjs"),
        `
      import { Sun } from "lucide";
      import { enhanceIcons } from "@wintermuted/ui-lucide";
      import { initPrism } from "@wintermuted/ui-prism";
      import { createMermaidRenderer } from "@wintermuted/ui-mermaid";
      globalThis.runNpmImplementation = async () => {
        enhanceIcons(document, { Sun });
        (await initPrism()).highlightAll(document);
        await createMermaidRenderer().render(document.querySelector(".mermaid"));
      };
    `,
      );
      await build({
        configFile: false,
        root: work,
        publicDir: false,
        logLevel: "warn",
        build: {
          outDir: join(pageRoot, "npm"),
          emptyOutDir: true,
          rolldownOptions: {
            input: join(work, "consumer.mjs"),
            output: { entryFileNames: "entry.js" },
          },
        },
        plugins: [
          {
            name: "check-tree-shaken-icons",
            generateBundle(_options, bundle) {
              const rendered = Object.values(bundle)
                .filter((entry) => entry.type === "chunk")
                .flatMap((entry) =>
                  Object.entries(entry.modules)
                    .filter(([, info]) => info.renderedLength > 0)
                    .map(([id]) => id.split(sep).join("/")),
                );
              assert.ok(rendered.some((id) => id.endsWith("/lucide/dist/esm/icons/sun.js")));
              assert.ok(
                !rendered.some((id) => id.endsWith("/lucide/dist/esm/icons/moon.js")),
                "Unused Lucide icon was bundled",
              );
            },
          },
        ],
      });
      writeFileSync(
        join(pageRoot, "index.html"),
        `<!doctype html><html lang="en"><meta charset="utf-8"><title>Runtime adapters</title>
      <i data-lucide="sun" aria-label="Day"></i>
      <pre><code class="language-javascript">const answer = 42;</code></pre>
      <pre class="mermaid">flowchart LR\n A[Start] --> B[Done]</pre>
      ${runtimeProjects.map((project) => `<script src="../../node_modules/@wintermuted/${project}/standalone/global.js"></script>`).join("\n")}
      <script>window.adapterGlobals = [WintermutedLucide, WintermutedPrism, WintermutedMermaid];</script></html>`,
      );
      server = createServer((request, response) => {
        const path = resolve(work, `.${new URL(request.url, "http://localhost").pathname}`);
        if (!path.startsWith(`${work}${sep}`) || !existsSync(path)) {
          response.writeHead(404).end();
          return;
        }
        response.setHeader(
          "Content-Type",
          `${path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : "text/html"}; charset=utf-8`,
        );
        response.end(readFileSync(path));
      });
      await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
      browser = await chromium.launch();
      const page = await browser.newPage();
      const errors = [],
        external = [];
      await page.addInitScript(() => {
        globalThis.runtimeListeners = [];
        const original = EventTarget.prototype.addEventListener;
        EventTarget.prototype.addEventListener = function (...args) {
          if (new Error().stack?.includes("/standalone/global.js"))
            globalThis.runtimeListeners.push(args[0]);
          return original.apply(this, args);
        };
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route("**/*", (route) => {
        if (new URL(route.request().url()).hostname !== "127.0.0.1") {
          external.push(route.request().url());
          return route.abort();
        }
        return route.continue();
      });
      await page.goto(`http://127.0.0.1:${server.address().port}/preview/pr-123/index.html`);
      assert.deepEqual(
        errors,
        [],
        "Standalone scripts must load without syntax or initialization errors",
      );
      assert.deepEqual(
        await page.evaluate(() => [
          typeof globalThis.WintermutedLucide?.enhanceIcons,
          typeof globalThis.WintermutedPrism?.initPrism,
          typeof globalThis.WintermutedMermaid?.createMermaidRenderer,
        ]),
        ["function", "function", "function"],
        "Each classic script must expose its documented global",
      );
      assert.equal(
        await page.locator("svg, .token").count(),
        0,
        "Loading a standalone script must not render",
      );
      assert.deepEqual(
        await page.evaluate(() => globalThis.runtimeListeners),
        [],
        "Loading scripts must not register vendor listeners",
      );
      await page.evaluate(() => {
        globalThis.lazyRenderer = WintermutedMermaid.createMermaidRenderer();
      });
      assert.deepEqual(
        await page.evaluate(() => globalThis.runtimeListeners),
        [],
        "Creating a renderer must remain lazy",
      );
      // Transport contracts are exercised through the same public APIs as npm.
      await page.evaluate(async () => {
        WintermutedLucide.enhanceIcons(document);
        (await WintermutedPrism.initPrism()).highlightAll(document);
        await globalThis.lazyRenderer.render(document.querySelector(".mermaid"));
      });
      await page.waitForSelector("svg.lucide");
      await page.waitForSelector("code .token.keyword");
      await page.waitForSelector(".mermaid svg");
      await page.goto(`http://127.0.0.1:${server.address().port}/preview/pr-123/index.html`);
      await page.addScriptTag({ type: "module", url: "./npm/entry.js" });
      await page.waitForFunction(() => typeof globalThis.runNpmImplementation === "function");
      await page.evaluate(() => globalThis.runNpmImplementation());
      await page.waitForSelector("svg.lucide");
      await page.waitForSelector("code .token.keyword");
      await page.waitForSelector(".mermaid svg");
      assert.deepEqual(external, []);
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      if (server) await new Promise((resolve) => server.close(resolve));
      rmSync(work, { recursive: true, force: true });
    }
  },
);
