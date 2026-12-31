import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runtimeManifest } from "./stage-runtime.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = join(root, "packages/ui-app-switcher");
const output = join(root, "dist/packages/ui-app-switcher");
const typescript = createRequire(import.meta.url).resolve("typescript/package.json");
const { bin } = JSON.parse(readFileSync(typescript, "utf8"));

rmSync(output, { recursive: true, force: true });
execFileSync(
  process.execPath,
  [resolve(dirname(typescript), bin.tsc), "--project", join(source, "tsconfig.json")],
  { stdio: "inherit" },
);
mkdirSync(output, { recursive: true });
for (const file of ["README.md", "AGENTS.md"]) cpSync(join(source, file), join(output, file));
cpSync(join(root, "LICENSE"), join(output, "LICENSE"));
const manifest = runtimeManifest(JSON.parse(readFileSync(join(source, "package.json"), "utf8")));
writeFileSync(join(output, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
