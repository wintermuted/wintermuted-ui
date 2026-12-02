import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runtimeProjects } from "./public-packages.mjs";

export function runtimeManifest(source) {
  const manifest = structuredClone(source);
  const compiled = value => value.replace(/\.ts$/, ".js");
  delete manifest.nx;
  delete manifest.devDependencies;
  delete manifest.scripts;
  manifest.main = compiled(manifest.main);
  manifest.types = manifest.types.replace(/\.ts$/, ".d.ts");
  manifest.exports = Object.fromEntries(Object.entries(manifest.exports).map(([key, target]) =>
    [key, typeof target === "string" ? target : { ...target,
      types: target.types.replace(/\.ts$/, ".d.ts"), default: compiled(target.default) }]));
  return manifest;
}

export function runtimeDocuments(source) {
  const notice = ["THIRD_PARTY_NOTICES.md", "THIRD_PARTY_NOTICES"]
    .find(filename => existsSync(join(source, filename)));
  if (!notice) throw new Error(`Missing third-party license notice in ${source}`);
  return ["README.md", "AGENTS.md", notice];
}

export function lazyStandalone(project, code) {
  const name = { "ui-lucide": "WintermutedLucide", "ui-prism": "WintermutedPrism", "ui-mermaid": "WintermutedMermaid" }[project];
  if (!name) throw new Error(`Unknown runtime package: ${project}`);
  const facade = project === "ui-lucide"
    ? "{ enhanceIcons: (...args) => load().enhanceIcons(...args) }"
    : project === "ui-prism"
      ? "{ initPrism: (...args) => load().initPrism(...args) }"
      : `{ createMermaidRenderer: options => {
          let renderer, destroyed = false;
          const get = () => {
            if (destroyed) throw new Error("Wintermuted Mermaid: renderer is destroyed.");
            return renderer ??= load().createMermaidRenderer(options);
          };
          return {
            initialize: async (...args) => get().initialize(...args),
            render: async (...args) => get().render(...args),
            cleanup: (...args) => renderer?.cleanup(...args),
            destroy: () => { destroyed = true; renderer?.destroy(); }
          };
        } }`;
  // Inlining dynamic imports otherwise evaluates vendor modules at script load.
  return `/*! Bundled third-party licenses: standalone/licenses/NOTICES.txt */
(function (global) {
  let implementation;
  function load() {
    if (!implementation) {
      ${project === "ui-prism" ? "global.Prism = Object.assign(global.Prism ?? {}, { manual: true, disableWorkerMessageHandler: true });" : ""}
      implementation = (function () {
        ${code}
        return ${name};
      })();
    }
    return implementation;
  }
  global.${name} = ${facade};
})(globalThis);
`;
}

export async function stageRuntime(project) {
  if (!runtimeProjects.includes(project)) throw new Error(`Unknown runtime package: ${project}`);
  const root = fileURLToPath(new URL("..", import.meta.url));
  const source = resolve(root, "packages", project);
  const output = resolve(root, "dist", "packages", project);
  const require = createRequire(join(source, "package.json"));
  const { build } = await import("vite");
  const globals = { "ui-lucide": "WintermutedLucide", "ui-prism": "WintermutedPrism", "ui-mermaid": "WintermutedMermaid" };
  // Vite clears only this named package's output before declarations are emitted.
  await build({
    configFile: false,
    root: source,
    publicDir: false,
    build: {
      outDir: output, emptyOutDir: true, copyPublicDir: false,
      lib: { entry: join(source, "src", "standalone.ts"), name: globals[project],
        formats: ["iife"], fileName: () => "standalone/global.js" },
      rolldownOptions: { output: { codeSplitting: false,
        banner: "/*! Bundled third-party licenses: see standalone/licenses/NOTICES.txt */" } },
    },
    plugins: [{
      name: "wintermuted-bundled-notices",
      generateBundle(_options, bundle) {
        const entry = bundle["standalone/global.js"];
        if (!entry || entry.type !== "chunk") throw new Error(`Missing standalone entry for ${project}`);
        entry.code = lazyStandalone(project, entry.code);
        const packages = new Map();
        for (const id of this.getModuleIds()) {
          if (!id.includes("node_modules") || id.startsWith("\0")) continue;
          let directory = dirname(id.split("?")[0]);
          while (directory !== dirname(directory)) {
            const path = join(directory, "package.json");
            if (existsSync(path)) {
              const metadata = JSON.parse(readFileSync(path, "utf8"));
              if (metadata.name) {
                packages.set(directory, metadata);
                break;
              }
            }
            directory = dirname(directory);
          }
        }
        const notices = [];
        for (const [directory, metadata] of [...packages].sort(([a], [b]) => a.localeCompare(b))) {
          notices.push(`${metadata.name}@${metadata.version}\nLicense: ${metadata.license ?? "see upstream notices"}`);
          for (const filename of readdirSync(directory).filter(name => /^(license|licence|notice|copying)(\.|$)/i.test(name))) {
            const text = readFileSync(join(directory, filename), "utf8");
            notices.push(`${filename}\n${text}`);
            this.emitFile({ type: "asset", fileName: `standalone/licenses/${metadata.name.replaceAll("/", "-")}-${filename}.txt`, source: text });
          }
        }
        if (!notices.length) throw new Error(`No bundled vendor license evidence for ${project}`);
        this.emitFile({ type: "asset", fileName: "standalone/licenses/NOTICES.txt", source: notices.join("\n\n") });
      },
    }],
  });
  const typescriptManifest = require.resolve("typescript/package.json");
  const typescript = resolve(dirname(typescriptManifest),
    JSON.parse(readFileSync(typescriptManifest, "utf8")).bin.tsc);
  execFileSync(process.execPath, [typescript, "--project", join(source, "tsconfig.json")], { stdio: "inherit" });
  for (const filename of runtimeDocuments(source)) {
    cpSync(join(source, filename), join(output, filename));
  }
  cpSync(resolve(root, "LICENSE"), join(output, "LICENSE"));
  if (existsSync(join(source, "styles"))) cpSync(join(source, "styles"), join(output, "styles"), { recursive: true });
  const manifest = runtimeManifest(JSON.parse(readFileSync(join(source, "package.json"), "utf8")));
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3) throw new Error("Provide one runtime package name.");
  await stageRuntime(process.argv[2]);
}
