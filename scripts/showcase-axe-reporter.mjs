import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

// A node:test reporter for browser-tests/every-page/axe.test.js. It records each page scan's result
// in test-results/showcase-axe.json, which scripts/showcase-axe-badge.mjs turns into the WCAG checks
// badge, and prints nothing: `npm run test:showcase-axe` prints the spec reporter's output beside it.
// The page scans are node:test subtests named "<page> (<theme>)" under one test, so they don't run in
// Playwright Test and corpo's badge script can't read them; the standard asks such a repository to
// write the same badge from its own runner.

export const reportPath = "test-results/showcase-axe.json";

const scanName = /^(.+) \((light|dark)\)$/;

/**
 * Records each page scan's result in test-results/showcase-axe.json, and yields no output. It rewrites
 * the file after every result because `--test-force-exit` can end the process before the stream ends,
 * and marks it complete at the top-level result, so a report cut short doesn't read as a finished run.
 */
export default async function* showcaseAxeReporter(events) {
  const file = resolve(reportPath);
  const scans = [];
  // Tests that failed outside a scan, such as the suite failing to load or its browser failing to close.
  const errors = [];
  let complete = false;
  const write = () =>
    writeFileSync(
      file,
      `${JSON.stringify({ schemaVersion: 1, complete, scans, errors }, null, 2)}\n`,
    );
  mkdirSync(dirname(file), { recursive: true });
  write();
  for await (const event of events) {
    if (event.type !== "test:pass" && event.type !== "test:fail") continue;
    const { name, nesting, skip, todo } = event.data;
    const scan = nesting === 1 ? scanName.exec(name) : null;
    if (scan) {
      if (skip || todo) continue;
      scans.push({ page: scan[1], theme: scan[2], passed: event.type === "test:pass" });
    } else if (nesting === 0) {
      complete = true;
      if (event.type === "test:fail") errors.push(name);
    } else if (event.type === "test:fail") {
      errors.push(name);
    } else {
      continue;
    }
    write();
  }
}
