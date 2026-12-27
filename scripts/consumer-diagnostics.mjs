import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { syntax, walk } from "./source-inspection.mjs";

const theme = "@wintermuted/ui-theme";
const core = "@wintermuted/ui-react";
const adapter = "@wintermuted/ui-react-select";
const references = [theme, core, adapter].map((name) =>
  JSON.parse(
    readFileSync(
      new URL(`../packages/${name.split("/")[1]}/package.json`, import.meta.url),
      "utf8",
    ),
  ),
);
const migrations = new Map([
  [`${theme}/react`, core],
  [`${theme}/react/select`, adapter],
  [`${theme}/theme`, `${core}/theme`],
  [`${core}/select`, adapter],
]);

function object(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateManifest(manifest, installed = false) {
  if (
    !object(manifest) ||
    (installed && (typeof manifest.name !== "string" || typeof manifest.version !== "string"))
  ) {
    throw new Error(
      "Manifests must be JSON objects; installed manifests need name and version strings.",
    );
  }
  for (const field of ["dependencies", "devDependencies", "peerDependencies"]) {
    if (
      manifest[field] !== undefined &&
      (!object(manifest[field]) ||
        Object.values(manifest[field]).some((value) => typeof value !== "string"))
    ) {
      throw new Error(`${field} must map package names to version strings.`);
    }
  }
  if (
    manifest.peerDependenciesMeta !== undefined &&
    (!object(manifest.peerDependenciesMeta) ||
      Object.values(manifest.peerDependenciesMeta).some(
        (value) =>
          !object(value) || (value.optional !== undefined && typeof value.optional !== "boolean"),
      ))
  ) {
    throw new Error("peerDependenciesMeta must contain objects with optional boolean values.");
  }
}

// Deliberately bounded: unfamiliar ranges and prereleases are unknown, not guessed.
function version(value) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value);
  if (
    !match ||
    match
      .slice(1)
      .some((part) => String(Number(part)) !== part || !Number.isSafeInteger(Number(part)))
  )
    return undefined;
  return match.slice(1).map(Number);
}

function compare(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return Math.sign(a[i] - b[i]);
  return 0;
}

export function satisfiesKnownRange(actual, range) {
  const installed = version(actual);
  if (!installed) return "unknown";
  const results = range.split("||").map((part) => {
    const value = part.trim();
    const minimum = version(value.replace(/^\^/, ""));
    if (!minimum) return "unknown";
    if (!value.startsWith("^")) return compare(installed, minimum) === 0;
    const upper =
      minimum[0] > 0
        ? [minimum[0] + 1, 0, 0]
        : minimum[1] > 0
          ? [0, minimum[1] + 1, 0]
          : [0, 0, minimum[2] + 1];
    return compare(installed, minimum) >= 0 && compare(installed, upper) < 0;
  });
  return results.includes(true)
    ? "compatible"
    : results.includes("unknown")
      ? "unknown"
      : "incompatible";
}

export function diagnoseConsumer(input) {
  if (
    !object(input) ||
    !Array.isArray(input.sources) ||
    !Array.isArray(input.installedManifests ?? [])
  ) {
    throw new Error(
      "Submission needs manifest, sources [{path, code}], and optional installedManifests.",
    );
  }
  validateManifest(input.manifest);
  const installed = new Map();
  for (const manifest of input.installedManifests ?? []) {
    validateManifest(manifest, true);
    if (installed.has(manifest.name))
      throw new Error(`Duplicate installed manifest: ${manifest.name}`);
    installed.set(manifest.name, manifest);
  }
  const declared = {
    ...input.manifest.devDependencies,
    ...input.manifest.peerDependencies,
    ...input.manifest.dependencies,
  };
  const findings = [];
  const add = (code, severity, message, path, line) =>
    findings.push({ code, severity, message, ...(path ? { path, line } : {}) });
  const used = new Set();
  let components = false;
  let aggregateCss = false;
  let modularCss = false;
  const paths = new Set();
  for (const source of input.sources) {
    if (
      !object(source) ||
      typeof source.path !== "string" ||
      !source.path.trim() ||
      typeof source.code !== "string" ||
      paths.has(source.path)
    ) {
      throw new Error("Sources need unique nonempty path labels and code strings.");
    }
    paths.add(source.path);
    let program;
    try {
      program = syntax(source.code);
    } catch (error) {
      if (error.code !== "BABEL_PARSER_SYNTAX_ERROR") throw error;
      add("syntax", "review", error.message, source.path, error.loc?.line);
      continue;
    }
    walk(program, (node) => {
      let specifier;
      let names = [];
      let typeOnly = false;
      let sideEffect = false;
      if (
        ["ImportDeclaration", "ExportNamedDeclaration", "ExportAllDeclaration"].includes(
          node.type,
        ) &&
        node.source
      ) {
        specifier = node.source.value;
        typeOnly = node.importKind === "type" || node.exportKind === "type";
        names = (node.specifiers ?? [])
          .filter(
            (item) =>
              ["ImportSpecifier", "ExportSpecifier"].includes(item.type) &&
              item.importKind !== "type" &&
              item.exportKind !== "type",
          )
          .map((item) => item.imported?.name ?? item.imported?.value ?? item.local?.name);
        if (
          (node.specifiers?.length ?? 0) > 0 &&
          node.specifiers.every((item) => item.importKind === "type" || item.exportKind === "type")
        )
          typeOnly = true;
        sideEffect = node.type === "ImportDeclaration" && node.specifiers.length === 0;
      } else if (node.type === "TSImportType") {
        specifier = node.argument.value;
        typeOnly = true;
      } else if (
        node.type === "ImportExpression" ||
        (node.type === "CallExpression" &&
          (node.callee.type === "Import" || node.callee.name === "require"))
      ) {
        const argument = node.source ?? node.arguments[0];
        if (argument?.type !== "StringLiteral") {
          add(
            "computed-import",
            "review",
            "Computed import/require needs manual review; no module is resolved or executed.",
            source.path,
            node.loc?.start.line,
          );
          return;
        }
        specifier = argument.value;
        sideEffect = true;
      }
      if (typeof specifier !== "string") return;
      const manifest = references.find(
        (item) => specifier === item.name || specifier.startsWith(`${item.name}/`),
      );
      if (!manifest) return;
      used.add(manifest.name);
      const destination = migrations.get(specifier);
      if (destination) {
        add(
          "removed-import",
          "error",
          `Removed in the current source contract: ${specifier}. Use ${destination}; declare ${destination.startsWith(adapter) ? `${adapter} with its React, React DOM and react-select peers` : core}. MultiSelect belongs to ${adapter}, not core. Keep CSS imports on ${theme}.`,
          source.path,
          node.loc?.start.line,
        );
      } else {
        const subpath =
          specifier === manifest.name ? "." : `.${specifier.slice(manifest.name.length)}`;
        if (!Object.hasOwn(manifest.exports, subpath)) {
          add(
            "unsupported-subpath",
            "error",
            `No current public export ${specifier}. Use documented package entry points, not internal source paths.`,
            source.path,
            node.loc?.start.line,
          );
        }
      }
      if (!typeOnly && names.includes("MultiSelect") && specifier !== adapter) {
        add(
          "select-package",
          "error",
          `Import MultiSelect from ${adapter} and declare react-select. Native Select remains in ${core}.`,
          source.path,
          node.loc?.start.line,
        );
      }
      if (!typeOnly && names.includes("Select") && specifier === adapter) {
        add(
          "select-package",
          "error",
          `Native Select belongs to ${core}; ${adapter} exports MultiSelect with react-select props, not native event props.`,
          source.path,
          node.loc?.start.line,
        );
      }
      if (
        !typeOnly &&
        [core, adapter, `${theme}/react`, `${theme}/react/select`, `${core}/select`].includes(
          specifier,
        )
      )
        components = true;
      if (!typeOnly && sideEffect && [theme, `${theme}/index.css`].includes(specifier))
        aggregateCss = true;
      if (!typeOnly && specifier.startsWith(`${theme}/styles/`)) modularCss = true;
    });
  }
  if (components && !aggregateCss)
    add(
      "explicit-css",
      "review",
      modularCss
        ? "Modular CSS was found; manually verify tokens, base, and every component stylesheet. React packages never inject CSS."
        : `No aggregate CSS load found in submitted sources. Add import "${theme}/index.css" in your application entry, or verify external/modular CSS loading.`,
    );
  const compatibility = [];
  for (const reference of references) {
    const name = reference.name;
    if (!used.has(name) && !declared[name] && !installed.has(name)) continue;
    if (used.has(name) && !declared[name])
      add(
        "direct-dependency",
        "error",
        `Declare ${name} in the importing consumer's manifest; do not rely on transitive installation.`,
      );
    const actual = installed.get(name);
    if (!actual)
      add(
        "installed-contract-unknown",
        "review",
        `No installed manifest supplied for ${name}. Source ${reference.version} is a reference, not proof of installed behavior or npm availability.`,
      );
    if (actual && declared[name]) {
      const status = satisfiesKnownRange(actual.version, declared[name]);
      compatibility.push({
        package: "consumer",
        contract: "submitted-consumer",
        dependency: name,
        required: declared[name],
        actual: actual.version,
        status,
      });
      if (status !== "compatible")
        add(
          status === "unknown" ? "compatibility-unknown" : "incompatible-version",
          status === "unknown" ? "review" : "error",
          `Consumer declares ${name} ${declared[name]}; submitted installed version is ${actual.version} (${status}). Review the manifest/lockfile together; no automatic fix was applied.`,
        );
    }
    const contract = actual ?? reference;
    for (const [dependency, range] of Object.entries({
      ...contract.dependencies,
      ...contract.peerDependencies,
    })) {
      if (
        contract.peerDependencies?.[dependency] &&
        !contract.peerDependenciesMeta?.[dependency]?.optional &&
        !declared[dependency]
      ) {
        add(
          "required-peer",
          "error",
          `${name} requires peer ${dependency} ${range} (${actual ? "submitted installed" : "source reference"} contract). Declare it in the consumer manifest.`,
        );
      }
      const target = installed.get(dependency);
      if (!target && contract.peerDependenciesMeta?.[dependency]?.optional) continue;
      const status = target ? satisfiesKnownRange(target.version, range) : "unknown";
      compatibility.push({
        package: name,
        contract: actual ? "submitted-installed" : "source-reference",
        dependency,
        required: range,
        actual: target?.version ?? null,
        status,
      });
      if (status === "incompatible")
        add(
          "incompatible-version",
          "error",
          `${name} requires ${dependency} ${range}, but submitted installed ${dependency} is ${target.version}. Choose a release satisfying that manifest; no npm availability was checked.`,
        );
      else if (status === "unknown")
        add(
          "compatibility-unknown",
          "review",
          `Cannot establish ${name} / ${dependency} compatibility for ${range}. Supply its installed manifest; non-exact/caret ranges and prereleases need package-manager review.`,
        );
    }
  }
  return {
    diagnosticVersion: 1,
    sourceReferences: references.map(({ name, version }) => ({ name, version })),
    limitations:
      "Submitted data only; no consumer code execution, module resolution, filesystem traversal, npm lookup, lockfile analysis, or full export/prop/type validation. Installed manifests are caller-supplied, not independently verified. Import migration rules describe current source, not historical installed releases. Source labels and messages are untrusted; review before sharing.",
    compatibility,
    findings,
    exitCode: findings.length ? 1 : 0,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 1 || args[0].startsWith("--"))
      throw new Error("Usage: node scripts/consumer-diagnostics.mjs <submission.json>");
    const report = diagnoseConsumer(JSON.parse(readFileSync(args[0], "utf8")));
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.exitCode;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
