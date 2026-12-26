import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

// Writes the WCAG 2.2 AA checks badge, a Shields.io endpoint file, from the showcase page scans, as
// corpo's accessibility standard defines it ("Endpoint badge"). wintermuted-ui's scans run under
// node:test, not Playwright Test, so this reads scripts/showcase-axe-reporter.mjs's reports instead
// of copying corpo's tools/a11y-badge.mjs, with the same messages, colors and rules:
//
//   node scripts/showcase-axe-badge.mjs --report <file> [--report <file>] --out <file> [--exit-code]
//   node scripts/showcase-axe-badge.mjs --stage <badge file> --out <file>
//
// --report reads one lane's scans; every report must exist and hold scans, and a scan that ran in
// several reports counts once and fails if it failed in any. --exit-code exits 1 after writing a
// failing badge. --stage copies a badge that CI wrote into the Pages site after checking its shape,
// and writes "failing · no scans ran" when it's missing or malformed.

export const label = "WCAG 2.2 AA checks";
export const colors = { passing: "1a7f37", failing: "cf222e" };

const count = (n, noun) => `${n} ${noun}${n === 1 ? "" : "s"}`;
const failing = (message) => ({
  schemaVersion: 1,
  label,
  message: `failing · ${message}`,
  color: colors.failing,
});

/** Reads a report, or returns undefined when it's missing or unreadable. */
export function readReport(file) {
  try {
    const report = JSON.parse(readFileSync(file, "utf8"));
    const valid =
      report?.schemaVersion === 1 &&
      typeof report.complete === "boolean" &&
      Array.isArray(report.scans) &&
      Array.isArray(report.errors);
    return valid ? report : undefined;
  } catch {
    return undefined;
  }
}

/** Returns the badge for the reports, which are undefined where a report couldn't be read. */
export function badgeFor(reports) {
  if (reports.length === 0 || reports.some((report) => !report?.scans.length))
    return failing("no scans ran");
  const scans = new Map();
  for (const { page, theme, passed } of reports.flatMap((report) => report.scans)) {
    const key = JSON.stringify([page, theme]);
    scans.set(key, { page, theme, passed: passed === true && (scans.get(key)?.passed ?? true) });
  }
  const failed = [...scans.values()].filter((scan) => !scan.passed).length;
  if (failed) return failing(`${failed} of ${count(scans.size, "test")}`);
  if (reports.some((report) => report.errors.length || !report.complete))
    return failing("run error");
  const pages = new Set([...scans.values()].map((scan) => scan.page));
  const themes = new Set([...scans.values()].map((scan) => scan.theme));
  const scope =
    pages.size * themes.size === scans.size
      ? `${count(pages.size, "page")} · ${count(themes.size, "theme")}`
      : count(scans.size, "test");
  return { schemaVersion: 1, label, message: `passing · ${scope}`, color: colors.passing };
}

/** Returns whether a badge has exactly the four fields, label, messages and colors this script writes. */
export function isBadge(badge) {
  if (!badge || typeof badge !== "object" || Array.isArray(badge)) return false;
  if (Object.keys(badge).sort().join() !== "color,label,message,schemaVersion") return false;
  if (badge.schemaVersion !== 1 || badge.label !== label || typeof badge.message !== "string")
    return false;
  if (badge.color === colors.passing)
    return /^passing · (?:\d+ pages? · \d+ themes?|\d+ tests?)$/.test(badge.message);
  if (badge.color === colors.failing) {
    return /^failing · (?:\d+ of \d+ tests?|no scans ran|run error)$/.test(badge.message);
  }
  return false;
}

/** Returns the badge in a file CI wrote, or "failing · no scans ran" when it's missing or malformed. */
export function stagedBadge(file) {
  try {
    const badge = JSON.parse(readFileSync(file, "utf8"));
    if (isBadge(badge)) return badge;
  } catch {}
  return failing("no scans ran");
}

function write(file, badge) {
  assert.ok(isBadge(badge), `Invalid badge ${JSON.stringify(badge)}`);
  mkdirSync(dirname(resolve(file)), { recursive: true });
  writeFileSync(file, `${JSON.stringify(badge, null, 2)}\n`);
  console.log(`${label}: ${badge.message}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      report: { type: "string", multiple: true, default: [] },
      stage: { type: "string" },
      out: { type: "string" },
      "exit-code": { type: "boolean", default: false },
    },
  });
  assert.ok(values.out, "--out is required");
  assert.ok(
    Boolean(values.stage) !== values.report.length > 0,
    "Give either --stage or at least one --report",
  );
  const badge = values.stage ? stagedBadge(values.stage) : badgeFor(values.report.map(readReport));
  write(values.out, badge);
  if (values["exit-code"] && badge.color === colors.failing) process.exitCode = 1;
}
