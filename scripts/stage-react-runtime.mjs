import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { reactRuntimeProjects } from "./public-packages.mjs";
import { emitBundledNotices } from "./bundled-notices.mjs";

export function reactRuntimeManifest(source) {
  const manifest = structuredClone(source);
  delete manifest.nx;
  delete manifest.scripts;
  delete manifest.devDependencies;
  manifest.main = "./src/index.js";
  manifest.types = "./src/index.d.ts";
  manifest.exports = {
    ".": { types: "./src/index.d.ts", default: "./src/index.js" },
    "./bundled": { types: "./src/index.d.ts", default: "./bundled/index.js" },
  };
  if (source.exports["./styles/prism.css"])
    manifest.exports["./styles/prism.css"] = "./styles/prism.css";
  return manifest;
}

export const externalReact = (id) => /^(react|react-dom)(\/|$)/.test(id);

export async function stageReactRuntime(project) {
  if (!reactRuntimeProjects.includes(project))
    throw new Error(`Unknown React runtime package: ${project}`);
  const root = fileURLToPath(new URL("..", import.meta.url));
  const source = resolve(root, "packages", project);
  const output = resolve(root, "dist", "packages", project);
  rmSync(output, { recursive: true, force: true });
  mkdirSync(output, { recursive: true });
  const require = createRequire(import.meta.url);
  const typescriptManifest = require.resolve("typescript/package.json");
  execFileSync(
    process.execPath,
    [
      resolve(
        dirname(typescriptManifest),
        JSON.parse(readFileSync(typescriptManifest, "utf8")).bin.tsc,
      ),
      "--project",
      join(source, "tsconfig.json"),
    ],
    { stdio: "inherit" },
  );
  const { build } = await import("vite");
  await build({
    configFile: false,
    root: source,
    publicDir: false,
    build: {
      outDir: output,
      emptyOutDir: false,
      copyPublicDir: false,
      lib: {
        entry: join(source, "src", "index.ts"),
        formats: ["es"],
        fileName: () => "bundled/index.js",
      },
      rolldownOptions: {
        external: externalReact,
        output: {
          codeSplitting: false,
          banner: "/*! Bundled third-party licenses: bundled/licenses/NOTICES.txt */",
        },
      },
    },
    plugins: [
      {
        name: "wintermuted-react-bundled-notices",
        generateBundle() {
          emitBundledNotices(this, "bundled/licenses");
        },
      },
    ],
  });
  for (const file of ["README.md", "AGENTS.md"]) cpSync(join(source, file), join(output, file));
  if (project === "ui-react-prism") {
    mkdirSync(join(output, "styles"), { recursive: true });
    cpSync(
      join(root, "packages", "ui-prism", "styles", "prism.css"),
      join(output, "styles", "prism.css"),
    );
  }
  cpSync(join(root, "LICENSE"), join(output, "LICENSE"));
  const manifest = reactRuntimeManifest(
    JSON.parse(readFileSync(join(source, "package.json"), "utf8")),
  );
  writeFileSync(join(output, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3) throw new Error("Provide one React runtime package name.");
  await stageReactRuntime(process.argv[2]);
}
