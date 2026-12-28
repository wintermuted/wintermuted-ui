import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "@babel/parser";
import { designTokenFiles } from "./export-design-tokens.mjs";
import { latestPublicReleaseTag } from "./release-baseline.mjs";
import { inspectPublication } from "./release-publication.mjs";
import { walk } from "./source-inspection.mjs";
import { publicProjects, optionalRuntimeProjects } from "./public-packages.mjs";

export const projects = publicProjects;
const json = (text) => JSON.parse(text);
const normalized = (node) =>
  JSON.stringify(node, (key, value) =>
    [
      "start",
      "end",
      "loc",
      "extra",
      "comments",
      "leadingComments",
      "trailingComments",
      "innerComments",
    ].includes(key)
      ? undefined
      : value,
  );
const parseDeclaration = (text) =>
  parse(text, {
    sourceType: "module",
    plugins: [["typescript", { dts: true }]],
  }).program;
const inside = (root, path) => {
  const rel = relative(root, path);
  assert.ok(
    rel && !isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`),
    `Contract path escapes package: ${path}`,
  );
  return path;
};

function exportMap(manifest) {
  assert.ok(
    manifest.exports && typeof manifest.exports === "object" && !Array.isArray(manifest.exports),
    "Expected an explicit package subpath export map",
  );
  assert.ok(
    Object.keys(manifest.exports).every((key) => key === "." || key.startsWith("./")),
    "Unsupported conditional root export map",
  );
  return manifest.exports;
}

export function readContract(root, project) {
  root = realpathSync(root);
  const read = (path) =>
    readFileSync(inside(root, realpathSync(inside(root, resolve(root, path)))), "utf8");
  const manifest = json(read("package.json"));
  assert.equal(manifest.name, `@wintermuted/${project}`, "Wrong package identity");
  const exports = exportMap(manifest);
  for (const [name, targets] of Object.entries(exports)) {
    assert.ok(!name.includes("*"), `Unsupported wildcard export: ${name}`);
    const check = (target) => {
      if (typeof target === "string") {
        assert.ok(target.startsWith("./"), `Invalid export target: ${target}`);
        const path = inside(root, resolve(root, target));
        assert.ok(existsSync(path), `Missing export target: ${target}`);
        inside(root, realpathSync(path));
      } else {
        assert.ok(
          target && typeof target === "object" && !Array.isArray(target),
          `Unsupported export: ${name}`,
        );
        Object.values(target).forEach(check);
      }
    };
    check(targets);
  }
  if (project === "ui-theme") {
    // Reuse the strict CSS-authoritative converter, not possibly stale checked-in JSON.
    const tokens = Object.fromEntries(
      [...designTokenFiles(read("styles/tokens.css"))].map(([file, text]) => {
        const document = json(text);
        return [
          file,
          {
            ...Object.fromEntries(
              Object.values(document.wm).map((token) => [
                token.$extensions["io.github.wintermuted"].cssProperty,
                token.$extensions["io.github.wintermuted"].cssValue,
              ]),
            ),
            ...document.$extensions["io.github.wintermuted"].cssResets,
          },
        ];
      }),
    );
    return { manifest, exports, tokens };
  }
  const declarations = {};
  const visit = (file) => {
    assert.ok(file.endsWith(".d.ts"), `Expected staged .d.ts, not source: ${file}`);
    if (Object.hasOwn(declarations, file)) return;
    const text = read(file);
    declarations[file] = text;
    walk(parseDeclaration(text), (node) => {
      const specifier = node.type === "TSImportType" ? node.argument.value : node.source?.value;
      if (typeof specifier === "string" && specifier.startsWith(".")) {
        assert.ok(/\.js$/.test(specifier), `Unsupported declaration module path: ${specifier}`);
        const path = inside(
          resolve(root),
          resolve(root, dirname(file), specifier.replace(/\.js$/, ".d.ts")),
        );
        visit(`./${relative(root, path).replaceAll("\\", "/")}`);
      }
    });
  };
  const entries = {};
  for (const [name, targets] of Object.entries(exports)) {
    if (typeof targets === "string" && /\.(?:css|js)$/.test(targets)) continue;
    assert.ok(typeof targets?.types === "string", `Missing direct declaration export: ${name}`);
    entries[name] = targets.types;
    visit(targets.types);
  }
  return { manifest, exports, entries, declarations };
}

function declarationIndex(contract) {
  const modules = new Map();
  const gaps = [];
  for (const [file, text] of Object.entries(contract.declarations)) {
    const body = parseDeclaration(text).body;
    const locals = new Map();
    const exported = new Map();
    const stars = [];
    const target = (specifier) =>
      `./${relative(".", resolve(dirname(file), specifier.replace(/\.js$/, ".d.ts"))).replaceAll(
        "\\",
        "/",
      )}`;
    for (const statement of body) {
      const node = statement.declaration ?? statement;
      if (node.id?.name) locals.set(node.id.name, { node, file });
      for (const declaration of node.declarations ?? []) {
        if (declaration.id.type === "Identifier")
          locals.set(declaration.id.name, { node: declaration, file });
        else gaps.push(`${file}: destructured declaration is not analyzed`);
      }
      if (statement.type === "ImportDeclaration") {
        for (const specifier of statement.specifiers) {
          if (statement.source.value.startsWith(".") && specifier.type === "ImportSpecifier") {
            locals.set(specifier.local.name, {
              from: target(statement.source.value),
              name: specifier.imported.name ?? specifier.imported.value,
            });
          }
        }
      } else if (statement.type === "ExportNamedDeclaration") {
        if (statement.declaration) {
          for (const name of node.id
            ? [node.id.name]
            : (node.declarations ?? []).map((item) => item.id.name)) {
            if (name) exported.set(name, { name });
          }
        }
        for (const specifier of statement.specifiers) {
          const name = specifier.exported.name ?? specifier.exported.value;
          if (specifier.type !== "ExportSpecifier") {
            gaps.push(`${file}: namespace re-export ${name} is not analyzed`);
          } else if (!statement.source) {
            exported.set(name, { name: specifier.local.name ?? specifier.local.value });
          } else if (statement.source.value.startsWith(".")) {
            exported.set(name, {
              from: target(statement.source.value),
              name: specifier.local.name ?? specifier.local.value,
            });
          } else gaps.push(`${file}: external re-export ${name} is not analyzed`);
        }
      } else if (statement.type === "ExportAllDeclaration") {
        if (statement.source.value.startsWith(".")) stars.push(target(statement.source.value));
        else gaps.push(`${file}: external export-star is not analyzed`);
      } else if (statement.type === "ExportDefaultDeclaration") {
        exported.set("default", { node, file });
      } else if (
        ["TSExportAssignment", "TSNamespaceExportDeclaration", "TSModuleDeclaration"].includes(
          statement.type,
        )
      ) {
        gaps.push(`${file}: ${statement.type} is not analyzed`);
      }
    }
    modules.set(file, { locals, exported, stars });
  }
  const resolveName = (file, name, seen = new Set(), local = false) => {
    const key = `${file}:${name}:${local}`;
    if (seen.has(key)) return undefined;
    seen = new Set([...seen, key]);
    const module = modules.get(file);
    if (!module) return undefined;
    const item = (local ? module.locals : module.exported).get(name);
    if (item?.node) return item;
    if (item?.from) return resolveName(item.from, item.name, seen);
    if (item) return resolveName(file, item.name, seen, true);
    const candidates = [
      ...new Set(module.stars.map((from) => resolveName(from, name, seen)).filter(Boolean)),
    ];
    if (candidates.length > 1) gaps.push(`${file}: ambiguous export-star ${name}`);
    return candidates.length === 1 ? candidates[0] : undefined;
  };
  const names = (file, seen = new Set()) => {
    if (seen.has(file)) return [];
    seen = new Set([...seen, file]);
    const module = modules.get(file);
    if (!module) return [];
    return [
      ...new Set([
        ...module.exported.keys(),
        ...module.stars.flatMap((from) => names(from, seen).filter((name) => name !== "default")),
      ]),
    ].sort();
  };
  const entries = {};
  for (const [entry, file] of Object.entries(contract.entries)) {
    entries[entry] = Object.fromEntries(
      names(file).map((name) => {
        const value = resolveName(file, name);
        if (!value) gaps.push(`${entry}: unresolved exported symbol ${name}`);
        return [name, value];
      }),
    );
  }
  return { modules, entries, gaps };
}

function atoms(node) {
  if (!node) return undefined;
  if (node.type === "TSParenthesizedType") return atoms(node.typeAnnotation);
  if (node.type === "TSUnionType") {
    const parts = node.types.map(atoms);
    return parts.every(Boolean) ? parts.flat() : undefined;
  }
  if (node.type === "TSBooleanKeyword") return ["boolean:true", "boolean:false"];
  const primitive = { TSStringKeyword: "string", TSNumberKeyword: "number" }[node.type];
  if (primitive) return [primitive];
  if (node.type === "TSLiteralType") {
    const literal = node.literal;
    if (["StringLiteral", "NumericLiteral", "BooleanLiteral"].includes(literal.type)) {
      return [`${typeof literal.value}:${JSON.stringify(literal.value)}`];
    }
  }
  return undefined;
}

function narrowed(before, after) {
  const old = atoms(before);
  const next = atoms(after);
  const covers = (set, atom) =>
    set.includes(atom) || (set.includes(atom.split(":")[0]) && atom.includes(":"));
  return (
    old &&
    next &&
    next.every((atom) => covers(old, atom)) &&
    old.some((atom) => !covers(next, atom))
  );
}

export function compareContracts(before, after, project) {
  const findings = [];
  const gaps = [];
  const add = (kind, subject, old, next) =>
    findings.push({ kind, subject, before: old, after: next });
  const diff = (old, next, label) => {
    for (const name of Object.keys(old).sort()) {
      if (!Object.hasOwn(next, name)) add(`${label}-removed`, name, old[name], null);
      else if (JSON.stringify(old[name]) !== JSON.stringify(next[name]))
        add(`${label}-changed`, name, old[name], next[name]);
    }
    for (const name of Object.keys(next).sort()) {
      if (!Object.hasOwn(old, name)) add(`${label}-added`, name, null, next[name]);
    }
  };
  diff(before.exports, after.exports, "package-export");
  if (project === "ui-theme") {
    for (const mode of new Set([...Object.keys(before.tokens), ...Object.keys(after.tokens)])) {
      const start = findings.length;
      diff(before.tokens[mode] ?? {}, after.tokens[mode] ?? {}, "token");
      for (const finding of findings.slice(start)) finding.subject = `${mode}: ${finding.subject}`;
    }
    return { findings, gaps, declarationChanges: [] };
  }
  const old = declarationIndex(before);
  const next = declarationIndex(after);
  gaps.push(
    ...old.gaps.map((gap) => `Baseline: ${gap}`),
    ...next.gaps.map((gap) => `Candidate: ${gap}`),
  );
  for (const [entry, symbols] of Object.entries(old.entries)) {
    if (!after.entries[entry]) continue; // Already reported as a removed package export.
    for (const name of Object.keys(symbols)) {
      if (!Object.hasOwn(next.entries[entry], name)) {
        if (!next.gaps.length) add("symbol-removed", `${entry}: ${name}`, "exported", null);
      }
    }
    for (const name of Object.keys(next.entries[entry])) {
      if (!Object.hasOwn(symbols, name) && !old.gaps.length)
        add("symbol-added", `${entry}: ${name}`, null, "exported");
    }
  }
  const declarationChanges = [];
  for (const file of [
    ...new Set([...Object.keys(before.declarations), ...Object.keys(after.declarations)]),
  ].sort()) {
    const previous = before.declarations[file];
    const current = after.declarations[file];
    if (
      previous !== undefined &&
      current !== undefined &&
      normalized(parseDeclaration(previous)) === normalized(parseDeclaration(current))
    )
      continue;
    declarationChanges.push({ file, before: previous ?? null, after: current ?? null });
    add(
      "declaration-review",
      file,
      previous === undefined ? "absent" : "present",
      current === undefined ? "absent" : "present",
    );
    const previousModule = old.modules.get(file);
    const currentModule = next.modules.get(file);
    if (!previousModule || !currentModule) continue;
    for (const [name, value] of previousModule.locals) {
      const a = value.node;
      const b = currentModule.locals.get(name)?.node;
      if (!a || !b) continue;
      if (
        a.type === "TSTypeAliasDeclaration" &&
        b.type === a.type &&
        narrowed(a.typeAnnotation, b.typeAnnotation)
      ) {
        add(
          "literal-type-narrowed",
          `${file}: ${name}`,
          previous.slice(a.start, a.end),
          current.slice(b.start, b.end),
        );
      }
      const members = (node) =>
        node.type === "TSInterfaceDeclaration"
          ? node.body.body
          : node.type === "TSTypeAliasDeclaration" && node.typeAnnotation.type === "TSTypeLiteral"
            ? node.typeAnnotation.members
            : [];
      const directMembers = (node) =>
        new Map(
          members(node)
            .filter(
              (member) =>
                ["TSPropertySignature", "TSMethodSignature"].includes(member.type) &&
                !member.computed,
            )
            .map((member) => [member.key.name ?? member.key.value, member]),
        );
      const oldMembers = directMembers(a);
      for (const [property, member] of directMembers(b)) {
        const prior = oldMembers.get(property);
        const subject = `${file}: ${name}.${property}`;
        if (!member.optional && (!prior || prior.optional)) {
          add(
            "direct-member-required",
            subject,
            prior ? previous.slice(prior.start, prior.end) : null,
            current.slice(member.start, member.end),
          );
        }
        if (
          prior?.type === "TSPropertySignature" &&
          member.type === "TSPropertySignature" &&
          narrowed(prior.typeAnnotation?.typeAnnotation, member.typeAnnotation?.typeAnnotation)
        ) {
          add(
            "literal-type-narrowed",
            subject,
            previous.slice(prior.start, prior.end),
            current.slice(member.start, member.end),
          );
        }
      }
    }
  }
  return { findings, gaps: [...new Set(gaps)], declarationChanges };
}

export async function publishedContract(project, version, inspect = inspectPublication) {
  const publication = await inspect(`@wintermuted/${project}`, version, fetch, {
    includeTarball: true,
  });
  if (!publication) return undefined;
  const temp = mkdtempSync(join(tmpdir(), "wm-api-baseline-"));
  try {
    const archive = join(temp, "baseline.tgz");
    writeFileSync(archive, publication.bytes);
    const runTar = (args) =>
      execFileSync("tar", args, { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
    const entries = runTar(["-tzf", archive]).trim().split(/\r?\n/);
    assert.equal(new Set(entries).size, entries.length, "Duplicate archive paths");
    for (const entry of entries) {
      assert.ok(
        entry.startsWith("package/") && !entry.includes("\\") && !entry.split("/").includes(".."),
        `Unsafe baseline archive path: ${entry}`,
      );
    }
    const listing = runTar(["-tvzf", archive]).trim().split(/\r?\n/);
    assert.ok(
      listing.every((line) => /^[-d]/.test(line)),
      "Baseline archive contains links or special files",
    );
    const extracted = join(temp, "content");
    mkdirSync(extracted);
    execFileSync("tar", ["-xzf", archive, "-C", extracted], { stdio: "pipe" });
    const contract = readContract(join(extracted, "package"), project);
    assert.equal(
      contract.manifest.version,
      version,
      "Published manifest version differs from release tag",
    );
    return {
      contract,
      evidence: {
        version,
        integrity: publication.integrity,
        shasum: publication.shasum,
        tarball: publication.tarball,
      },
    };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

const cell = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("|", "&#124;")
    .replaceAll("`", "&#96;")
    .replace(/\r?\n/g, "<br>");

export function markdown(report) {
  const lines = [
    "# Public API change report",
    "",
    `Revision: \`${report.revision}\``,
    "",
    "**Review evidence only; not a TypeScript compatibility proof or semver decision.**",
    "Removed exports/tokens, required direct members and syntactically narrowed literal types need review.",
    "Other declaration changes need manual analysis (inheritance, generics, overloads, imports and variance).",
    "Unchanged declarations do not prove compatibility. See report.json for exact before/after evidence.",
    "",
  ];
  for (const result of report.packages) {
    lines.push(
      `## ${result.project}`,
      "",
      `Status: **${result.status}**`,
      `Baseline: ${cell(result.baseline?.tag ?? "missing")} (${cell(result.baseline?.revision ?? "unavailable")})`,
      "",
    );
    for (const gap of result.gaps) lines.push(`- **Evidence gap:** ${cell(gap)}`);
    if (result.findings.length) {
      lines.push("", "| Detected change | Subject |", "| --- | --- |");
      for (const finding of result.findings)
        lines.push(`| ${cell(finding.kind)} | ${cell(finding.subject)} |`);
    } else
      lines.push(
        result.status === "reported"
          ? "No structural changes detected in supported surfaces; this is not a compatibility proof."
          : "Comparison incomplete; no no-change conclusion is available.",
      );
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}

export async function generateReport({ root = process.cwd(), baseline = publishedContract } = {}) {
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const report = {
    schemaVersion: 1,
    revision: git("rev-parse", "HEAD"),
    sourceDirty: Boolean(git("status", "--porcelain", "--untracked-files=no")),
    packages: [],
  };
  for (const project of projects) {
    if (
      optionalRuntimeProjects.includes(project) &&
      !existsSync(join(root, "packages", project, "package.json"))
    )
      continue;
    const result = {
      project,
      status: "inconclusive",
      baseline: null,
      findings: [],
      gaps: [],
      declarationChanges: [],
    };
    report.packages.push(result);
    // A package-level failure remains explicit evidence and does not erase the other package reports.
    try {
      const tag = latestPublicReleaseTag(project, root);
      if (!tag) {
        if (optionalRuntimeProjects.includes(project)) {
          const candidate = readContract(join(root, "dist/packages", project), project);
          result.status = "reported";
          result.candidateVersion = candidate.manifest.version;
          result.findings.push({
            kind: "new-package",
            subject:
              "Initial public package; no prior published API exists. Review the staged exports and declarations.",
          });
          continue;
        }
        result.status = "baseline-missing";
        result.gaps.push(
          "No reachable stable package release tag. Fetch full history/tags; no synthetic first-release baseline is used.",
        );
        continue;
      }
      const version = tag.slice(project.length + 1);
      result.baseline = { tag, revision: git("rev-list", "-n", "1", tag) };
      const released = await baseline(project, version);
      if (!released) {
        result.status = "baseline-missing";
        result.gaps.push(
          `Tagged release ${tag} is not downloadable from npm; source is not a declaration baseline.`,
        );
        continue;
      }
      Object.assign(result.baseline, released.evidence);
      const candidateRoot = join(
        root,
        project === "ui-theme" ? "packages" : "dist/packages",
        project,
      );
      const candidate = readContract(candidateRoot, project);
      result.candidateVersion = candidate.manifest.version;
      Object.assign(result, compareContracts(released.contract, candidate, project));
      result.status = result.gaps.length ? "inconclusive" : "reported";
    } catch (error) {
      result.status = "inconclusive";
      result.gaps.push(`${error.message}${error.cause?.message ? `: ${error.cause.message}` : ""}`);
    }
  }
  return report;
}

export function writeReport(report, output, summary = process.env.GITHUB_STEP_SUMMARY) {
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  const text = markdown(report);
  writeFileSync(join(output, "report.md"), text);
  if (summary) appendFileSync(summary, text);
  return report.packages.some((result) => result.status !== "reported") ? 2 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv.length, 2, "Usage: node scripts/api-report.mjs");
  const report = await generateReport();
  process.exitCode = writeReport(report, resolve("test-results/api-report"));
  console.log(
    `${process.exitCode === 0 ? "API changes reported (review only)" : "API report incomplete"}: test-results/api-report/report.md (JSON includes declaration diffs).`,
  );
}
